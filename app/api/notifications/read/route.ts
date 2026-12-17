import { z } from "zod";
import { ensureAuth, ok, parseJson, withApi } from "@/lib/api";
import prisma from "@/lib/prisma";
import { unreadNotificationCount } from "@/modules/notifications/service";

export const runtime = "nodejs";

const markSchema = z.object({
  ids: z.array(z.string().max(40)).optional(),
  all: z.boolean().optional(),
  read: z.boolean().default(true),
});

export const POST = withApi(async ({ req, user }) => {
  const actor = ensureAuth(user);
  const input = markSchema.parse(await parseJson(req).catch(() => ({})));

  if (input.all) {
    await prisma.userNotification.updateMany({
      where: { userId: actor.id, isRead: false },
      data: { isRead: true, readAt: new Date() },
    });
  } else if (input.ids?.length) {
    await prisma.userNotification.updateMany({
      where: { userId: actor.id, id: { in: input.ids } },
      data: input.read
        ? { isRead: true, readAt: new Date() }
        : { isRead: false, readAt: null },
    });
  }

  return ok({ unread: await unreadNotificationCount(actor.id) });
});
