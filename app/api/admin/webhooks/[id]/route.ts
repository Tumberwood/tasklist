import { ok, parseJson, withApi } from "@/lib/api";
import { AppError } from "@/lib/errors";
import prisma from "@/lib/prisma";
import { validateWebhookUrl } from "@/modules/webhooks/service";
import { webhookUpdateSchema } from "@/modules/webhooks/schema";

export const runtime = "nodejs";

export const GET = withApi<{ id: string }>(
  async ({ params }) => {
    const config = await prisma.webhookConfig.findUnique({
      where: { id: params.id },
      include: {
        eventsLog: {
          orderBy: { createdAt: "desc" },
          take: 30,
          include: {
            deliveries: { orderBy: { createdAt: "desc" } },
          },
        },
      },
    });
    if (!config) throw new AppError("Webhook tidak ditemukan.", 404, "NOT_FOUND");
    return ok(config);
  },
  { permission: "webhook.manage" }
);

export const PATCH = withApi<{ id: string }>(
  async ({ req, params }) => {
    const input = webhookUpdateSchema.parse(await parseJson(req));
    if (input.url) {
      const urlError = validateWebhookUrl(input.url);
      if (urlError) throw new AppError(urlError, 422, "INVALID_URL");
    }
    const config = await prisma.webhookConfig.update({
      where: { id: params.id },
      data: {
        ...(input.name !== undefined ? { name: input.name } : {}),
        ...(input.url !== undefined ? { url: input.url } : {}),
        ...(input.secret !== undefined ? { secret: input.secret } : {}),
        ...(input.events !== undefined ? { events: input.events } : {}),
        ...(input.isActive !== undefined ? { isActive: input.isActive } : {}),
      },
    });
    return ok(config);
  },
  { permission: "webhook.manage" }
);

export const DELETE = withApi<{ id: string }>(
  async ({ params }) => {
    const count = await prisma.webhookEvent.count({ where: { configId: params.id } });
    if (count > 0) {
      throw new AppError(
        "Webhook memiliki riwayat pengiriman. Nonaktifkan saja agar histori tetap tersimpan.",
        422,
        "WEBHOOK_HAS_HISTORY"
      );
    }
    await prisma.webhookConfig.delete({ where: { id: params.id } });
    return ok({ deleted: true });
  },
  { permission: "webhook.manage" }
);
