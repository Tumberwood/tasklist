import { ensureAuth, ok, withApi } from "@/lib/api";
import prisma from "@/lib/prisma";
import { unreadNotificationCount } from "@/modules/notifications/service";

export const runtime = "nodejs";

export const GET = withApi(async ({ req, user }) => {
  const actor = ensureAuth(user);
  const page = Math.max(1, Number(req.nextUrl.searchParams.get("page") || 1));
  const pageSize = Math.min(50, Math.max(1, Number(req.nextUrl.searchParams.get("pageSize") || 20)));
  const unreadOnly = req.nextUrl.searchParams.get("unread") === "true";

  const where = { userId: actor.id, ...(unreadOnly ? { isRead: false } : {}) };
  const [items, total, unread] = await Promise.all([
    prisma.userNotification.findMany({
      where,
      include: {
        actor: { select: { id: true, name: true, avatarPath: true } },
        task: { select: { id: true, title: true, transactionNumber: true } },
      },
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * pageSize,
      take: pageSize,
    }),
    prisma.userNotification.count({ where }),
    unreadNotificationCount(actor.id),
  ]);

  return ok({
    items,
    total,
    unread,
    page,
    pageSize,
    totalPages: Math.max(1, Math.ceil(total / pageSize)),
  });
});
