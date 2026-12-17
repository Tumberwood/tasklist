import { ok, withApi } from "@/lib/api";
import { AppError } from "@/lib/errors";
import prisma from "@/lib/prisma";
import { wakeWebhookWorker } from "@/lib/webhook-worker";

export const runtime = "nodejs";

export const POST = withApi<{ id: string }>(
  async ({ params }) => {
    const config = await prisma.webhookConfig.findUnique({ where: { id: params.id } });
    if (!config) throw new AppError("Webhook tidak ditemukan.", 404, "NOT_FOUND");

    const event = await prisma.webhookEvent.create({
      data: {
        configId: config.id,
        event: "task.created",
        payload: {
          test: true,
          message: "Ini adalah payload percobaan dari TaskHub.",
          sentAt: new Date().toISOString(),
        },
        status: "PENDING",
      },
    });

    wakeWebhookWorker();
    return ok({ eventId: event.id });
  },
  { permission: "webhook.manage" }
);
