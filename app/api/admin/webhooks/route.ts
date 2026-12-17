import { randomBytes } from "crypto";
import { ok, parseJson, withApi } from "@/lib/api";
import { AppError } from "@/lib/errors";
import prisma from "@/lib/prisma";
import { validateWebhookUrl } from "@/modules/webhooks/service";
import { webhookCreateSchema } from "@/modules/webhooks/schema";

export const runtime = "nodejs";

export const GET = withApi(
  async () => {
    const configs = await prisma.webhookConfig.findMany({
      include: {
        createdBy: { select: { id: true, name: true } },
        _count: { select: { eventsLog: true } },
        eventsLog: { orderBy: { createdAt: "desc" }, take: 5 },
      },
      orderBy: { createdAt: "desc" },
    });
    return ok({ configs });
  },
  { permission: "webhook.manage" }
);

export const POST = withApi(
  async ({ req, user }) => {
    const input = webhookCreateSchema.parse(await parseJson(req));
    const urlError = validateWebhookUrl(input.url);
    if (urlError) throw new AppError(urlError, 422, "INVALID_URL");

    const config = await prisma.webhookConfig.create({
      data: {
        name: input.name,
        url: input.url,
        secret: input.secret ?? randomBytes(24).toString("hex"),
        events: input.events,
        isActive: input.isActive,
        createdById: user!.id,
      },
    });
    return ok({ ...config, secret: config.secret });
  },
  { permission: "webhook.manage" }
);
