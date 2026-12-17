import { createHmac } from "crypto";
import prisma from "@/lib/prisma";
import { logger } from "@/lib/logger";
import { WEBHOOK_EVENTS } from "@/lib/constants";

export type WebhookPayload = Record<string, unknown>;

export function isPrivateUrl(url: string) {
  try {
    const parsed = new URL(url);
    if (!["http:", "https:"].includes(parsed.protocol)) return true;
    const host = parsed.hostname.toLowerCase();
    if (["localhost", "127.0.0.1", "::1", "0.0.0.0"].includes(host)) return true;
    if (host.endsWith(".local")) return true;
    if (/^10\./.test(host) || /^192\.168\./.test(host)) return true;
    if (/^172\.(1[6-9]|2\d|3[01])\./.test(host)) return true;
    if (/^169\.254\./.test(host)) return true;
    return false;
  } catch {
    return true;
  }
}

export function validateWebhookUrl(url: string) {
  try {
    const parsed = new URL(url);
    if (!["http:", "https:"].includes(parsed.protocol)) return "URL harus menggunakan http atau https.";
    if (isPrivateUrl(url) && process.env.ALLOW_PRIVATE_WEBHOOKS !== "true") {
      return "URL internal/private tidak diizinkan.";
    }
    return null;
  } catch {
    return "URL webhook tidak valid.";
  }
}

/**
 * Queues a webhook event for every active config subscribed to it.
 * Delivery happens asynchronously in the worker, never from the browser.
 */
export async function enqueueWebhookEvent(event: string, data: WebhookPayload) {
  if (!WEBHOOK_EVENTS.includes(event as (typeof WEBHOOK_EVENTS)[number])) return;

  const configs = await prisma.webhookConfig.findMany({ where: { isActive: true } });
  const subscribed = configs.filter((config) => {
    const events = Array.isArray(config.events) ? (config.events as string[]) : [];
    return events.includes(event);
  });
  if (subscribed.length === 0) return;

  const payload = {
    event,
    occurredAt: new Date().toISOString(),
    data,
  };

  await prisma.webhookEvent.createMany({
    data: subscribed.map((config) => ({
      configId: config.id,
      event,
      payload: payload as object,
      status: "PENDING" as const,
    })),
  });

  void import("@/lib/webhook-worker").then((m) => m.wakeWebhookWorker()).catch(() => undefined);
}

export async function deliverWebhookEvent(eventId: string) {
  const event = await prisma.webhookEvent.findUnique({
    where: { id: eventId },
    include: { config: true },
  });
  if (!event || !event.config.isActive) return;

  const claimed = await prisma.webhookEvent.updateMany({
    where: { id: event.id, status: "PENDING" },
    data: { status: "PROCESSING", attempts: { increment: 1 } },
  });
  if (claimed.count === 0) return;

  const attempt = event.attempts + 1;
  const body = JSON.stringify({
    id: event.id,
    event: event.event,
    payload: event.payload,
    attempt,
    sentAt: new Date().toISOString(),
  });
  const timestamp = Math.floor(Date.now() / 1000).toString();
  const signature = createHmac("sha256", event.config.secret)
    .update(`${timestamp}.${body}`)
    .digest("hex");

  const started = Date.now();
  let success = false;
  let statusCode: number | null = null;
  let responseBody: string | null = null;
  let error: string | null = null;

  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 15_000);
    const response = await fetch(event.config.url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "User-Agent": "TaskHub-Webhook/1.0",
        "X-TaskHub-Event": event.event,
        "X-TaskHub-Delivery": event.id,
        "X-TaskHub-Timestamp": timestamp,
        "X-TaskHub-Signature": `sha256=${signature}`,
      },
      body,
      signal: controller.signal,
    });
    clearTimeout(timeout);
    statusCode = response.status;
    success = response.ok;
    responseBody = (await response.text().catch(() => "")).slice(0, 4000) || null;
    if (!success) error = `HTTP ${response.status}`;
  } catch (err) {
    error = err instanceof Error ? err.message : "Request gagal";
  }

  const durationMs = Date.now() - started;

  await prisma.$transaction([
    prisma.webhookDeliveryLog.create({
      data: {
        eventId: event.id,
        configId: event.configId,
        attempt,
        statusCode,
        success,
        durationMs,
        responseBody,
        error,
      },
    }),
    prisma.webhookEvent.update({
      where: { id: event.id },
      data: success
        ? { status: "SUCCESS", lastError: null, nextAttemptAt: new Date() }
        : {
            status: attempt >= event.maxAttempts ? "FAILED" : "PENDING",
            lastError: error?.slice(0, 1000) ?? null,
            nextAttemptAt: new Date(Date.now() + backoffMs(attempt)),
          },
    }),
    prisma.webhookConfig.update({
      where: { id: event.configId },
      data: success
        ? { lastDeliveryAt: new Date(), failureCount: 0 }
        : { lastDeliveryAt: new Date(), failureCount: { increment: 1 } },
    }),
  ]);

  if (!success) {
    logger.warn("webhook", `Delivery ${event.id} attempt ${attempt} failed: ${error}`);
  }
}

function backoffMs(attempt: number) {
  const schedule = [15_000, 60_000, 5 * 60_000, 15 * 60_000, 60 * 60_000];
  return schedule[Math.min(attempt - 1, schedule.length - 1)];
}

export async function processWebhookQueue(limit = 10) {
  const due = await prisma.webhookEvent.findMany({
    where: { status: "PENDING", nextAttemptAt: { lte: new Date() } },
    orderBy: { nextAttemptAt: "asc" },
    take: limit,
    select: { id: true },
  });

  for (const item of due) {
    await deliverWebhookEvent(item.id).catch((error) =>
      logger.error("webhook", "Delivery crashed", error)
    );
  }
  return due.length;
}

/** Release events stuck in PROCESSING (e.g. process restart). */
export async function recoverStuckEvents() {
  const cutoff = new Date(Date.now() - 5 * 60_000);
  await prisma.webhookEvent.updateMany({
    where: { status: "PROCESSING", updatedAt: { lt: cutoff } },
    data: { status: "PENDING" },
  });
}
