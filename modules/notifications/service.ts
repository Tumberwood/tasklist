import type { NotificationType, Prisma, UserNotification } from "@prisma/client";
import prisma from "@/lib/prisma";
import { emitToUsers } from "@/lib/realtime";

type Tx = Prisma.TransactionClient | typeof prisma;

export type NotifyInput = {
  userIds: string[];
  actorId?: string | null;
  type: NotificationType;
  title: string;
  body?: string | null;
  taskId?: string | null;
  messageId?: string | null;
  link?: string | null;
};

/**
 * Creates notification rows inside the caller's transaction.
 * Important: notifications are pushed only after the transaction commits,
 * via pushNotifications().
 */
export async function notifyUsers(tx: Tx, input: NotifyInput): Promise<UserNotification[]> {
  const targets = [...new Set(input.userIds)].filter((id) => id && id !== input.actorId);
  if (targets.length === 0) return [];

  const created: UserNotification[] = [];
  for (const userId of targets) {
    created.push(
      await tx.userNotification.create({
        data: {
          userId,
          actorId: input.actorId ?? null,
          type: input.type,
          title: input.title.slice(0, 160),
          body: input.body?.slice(0, 500) ?? null,
          taskId: input.taskId ?? null,
          messageId: input.messageId ?? null,
          link: input.link ?? null,
        },
      })
    );
  }
  return created;
}

export function pushNotifications(notifications: UserNotification[]) {
  if (notifications.length === 0) return;
  const byUser = new Map<string, UserNotification[]>();
  for (const n of notifications) {
    const list = byUser.get(n.userId) ?? [];
    list.push(n);
    byUser.set(n.userId, list);
  }
  for (const [userId, items] of byUser) {
    emitToUsers([userId], "notification:new", {
      count: items.length,
      items: items.map((n) => ({
        id: n.id,
        type: n.type,
        title: n.title,
        body: n.body,
        taskId: n.taskId,
        messageId: n.messageId,
        link: n.link,
        isRead: n.isRead,
        createdAt: n.createdAt,
      })),
    });
  }
}

export async function unreadNotificationCount(userId: string) {
  return prisma.userNotification.count({ where: { userId, isRead: false } });
}
