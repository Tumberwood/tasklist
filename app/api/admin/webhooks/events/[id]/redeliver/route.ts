import { ok, withApi } from "@/lib/api";
import { AppError } from "@/lib/errors";
import prisma from "@/lib/prisma";
import { wakeWebhookWorker } from "@/lib/webhook-worker";

export const runtime = "nodejs";

export const POST = withApi<{ id: string }>(
  async ({ params }) => {
    const event = await prisma.webhookEvent.findUnique({ where: { id: params.id } });
    if (!event) throw new AppError("Event tidak ditemukan.", 404, "NOT_FOUND");
    if (event.status === "PROCESSING") {
      throw new AppError("Event sedang diproses.", 409, "IN_PROGRESS");
    }

    await prisma.webhookEvent.update({
      where: { id: params.id },
      data: { status: "PENDING", nextAttemptAt: new Date(), lastError: null },
    });
    wakeWebhookWorker();
    return ok({ redelivered: true });
  },
  { permission: "webhook.manage" }
);
