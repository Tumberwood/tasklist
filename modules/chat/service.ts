import type { Prisma } from "@prisma/client";
import prisma from "@/lib/prisma";
import { assertPermission } from "@/lib/auth/guard";
import { AppError, ForbiddenError, NotFoundError } from "@/lib/errors";
import { emitToTask, emitToUsers } from "@/lib/realtime";
import { logTaskActivity } from "@/modules/activity/service";
import { notifyUsers, pushNotifications } from "@/modules/notifications/service";
import { enqueueWebhookEvent } from "@/modules/webhooks/service";
import type { SessionUser } from "@/types/auth";
import { assertTaskAccess, getParticipantIds } from "@/modules/tasks/access";
import { messageSchema } from "./schema";

export const messageInclude = {
  sender: {
    select: { id: true, name: true, username: true, avatarPath: true, jobTitle: true },
  },
  attachments: {
    select: {
      id: true,
      originalName: true,
      mimeType: true,
      extension: true,
      size: true,
      kind: true,
      createdAt: true,
    },
  },
  reactions: {
    include: { user: { select: { id: true, name: true } } },
    orderBy: { createdAt: "asc" },
  },
  reads: { select: { userId: true, readAt: true, deliveredAt: true } },
  replyTo: {
    select: {
      id: true,
      body: true,
      type: true,
      isDeleted: true,
      sender: { select: { id: true, name: true, username: true } },
    },
  },
} satisfies Prisma.TaskMessageInclude;

type MessageWithRelations = Prisma.TaskMessageGetPayload<{ include: typeof messageInclude }>;

export type SerializedMessage = ReturnType<typeof serializeMessage>;

export function serializeMessage(
  message: MessageWithRelations,
  viewerId: string,
  otherParticipantCount: number
) {
  const readerIds = new Set(message.reads.filter((r) => r.readAt).map((r) => r.userId));
  const deliveredIds = new Set(
    message.reads.filter((r) => r.deliveredAt || r.readAt).map((r) => r.userId)
  );
  const allRead = readerIds.size >= otherParticipantCount && otherParticipantCount > 0;
  const allDelivered = deliveredIds.size >= otherParticipantCount && otherParticipantCount > 0;

  const reactionMap = new Map<string, { emoji: string; count: number; users: string[]; reacted: boolean }>();
  for (const reaction of message.reactions) {
    const entry = reactionMap.get(reaction.emoji) ?? {
      emoji: reaction.emoji,
      count: 0,
      users: [],
      reacted: false,
    };
    entry.count += 1;
    entry.users.push(reaction.user.name);
    if (reaction.userId === viewerId) entry.reacted = true;
    reactionMap.set(reaction.emoji, entry);
  }

  return {
    id: message.id,
    taskId: message.taskId,
    type: message.type,
    body: message.isDeleted ? null : message.body,
    clientId: message.clientId,
    isPinned: message.isPinned,
    pinnedAt: message.pinnedAt,
    isEdited: message.isEdited,
    editedAt: message.editedAt,
    isDeleted: message.isDeleted,
    createdAt: message.createdAt,
    updatedAt: message.updatedAt,
    sender: message.sender,
    replyTo: message.replyTo
      ? {
          id: message.replyTo.id,
          body: message.replyTo.isDeleted
            ? "Pesan telah dihapus"
            : message.replyTo.type === "TEXT"
              ? message.replyTo.body?.slice(0, 180) ?? ""
              : "Attachment",
          type: message.replyTo.type,
          isDeleted: message.replyTo.isDeleted,
          senderName: message.replyTo.sender?.name ?? "Sistem",
        }
      : null,
    attachments: message.isDeleted ? [] : message.attachments,
    reactions: [...reactionMap.values()],
    reads: message.reads,
    status:
      message.sender?.id === viewerId
        ? allRead
          ? "read"
          : allDelivered
            ? "delivered"
            : "sent"
        : undefined,
    readCount: readerIds.size,
    deliveredCount: deliveredIds.size,
    otherParticipantCount,
  };
}

async function checkMentions(taskId: string, body: string | null, actorId: string) {
  if (!body) return [] as string[];
  const usernames = [...new Set([...body.matchAll(/@([a-zA-Z0-9._-]{3,60})/g)].map((m) => m[1]))];
  if (usernames.length === 0) return [];
  const participants = await getParticipantIds(taskId);
  const users = await prisma.user.findMany({
    where: { username: { in: usernames }, id: { in: participants }, deletedAt: null },
    select: { id: true, username: true },
  });
  return users.map((u) => u.id).filter((id) => id !== actorId);
}

export async function listMessages(
  user: SessionUser,
  taskId: string,
  options: { before?: string; limit?: number; q?: string; pinned?: boolean } = {}
) {
  await assertTaskAccess(user, taskId);
  const participants = await getParticipantIds(taskId);
  const otherCount = Math.max(0, participants.length - 1);
  const limit = Math.min(100, Math.max(10, options.limit ?? 40));

  const where: Prisma.TaskMessageWhereInput = { taskId };
  if (options.q) {
    where.body = { contains: options.q };
    where.isDeleted = false;
  }
  if (options.pinned) where.isPinned = true;

  let cursorDate: Date | undefined;
  if (options.before) {
    const cursor = await prisma.taskMessage.findFirst({
      where: { id: options.before, taskId },
      select: { createdAt: true },
    });
    if (cursor) cursorDate = cursor.createdAt;
  }
  if (cursorDate) where.createdAt = { lt: cursorDate };

  const rows = await prisma.taskMessage.findMany({
    where,
    include: messageInclude,
    orderBy: { createdAt: "desc" },
    take: limit + 1,
  });

  const hasMore = rows.length > limit;
  const page = hasMore ? rows.slice(0, limit) : rows;

  return {
    messages: page.reverse().map((m) => serializeMessage(m, user.id, otherCount)),
    hasMore,
    participantIds: participants,
    otherParticipantCount: otherCount,
  };
}

export async function sendMessage(
  user: SessionUser,
  taskId: string,
  rawInput: unknown
) {
  const input = messageSchema.parse(rawInput);
  const task = await assertTaskAccess(user, taskId);
  assertPermission(user, "chat.send");

  if (!input.body?.trim() && (!input.attachmentIds || input.attachmentIds.length === 0)) {
    throw new AppError("Pesan tidak boleh kosong.", 422, "EMPTY_MESSAGE");
  }

  if (input.clientId) {
    const existing = await prisma.taskMessage.findUnique({
      where: { taskId_clientId: { taskId, clientId: input.clientId } },
      include: messageInclude,
    });
    if (existing) {
      const participants = await getParticipantIds(taskId);
      return serializeMessage(existing, user.id, Math.max(0, participants.length - 1));
    }
  }

  if (input.replyToId) {
    const reply = await prisma.taskMessage.findFirst({
      where: { id: input.replyToId, taskId },
      select: { id: true },
    });
    if (!reply) throw new AppError("Pesan yang dibalas tidak ditemukan.", 422, "INVALID_REPLY");
  }

  let attachments: { id: string; mimeType: string }[] = [];
  if (input.attachmentIds?.length) {
    const found = await prisma.taskMessageAttachment.findMany({
      where: {
        id: { in: input.attachmentIds },
        taskId,
        uploaderId: user.id,
        messageId: null,
      },
      select: { id: true, mimeType: true },
    });
    if (found.length !== input.attachmentIds.length) {
      throw new AppError("Attachment tidak valid atau sudah digunakan.", 422, "INVALID_ATTACHMENT");
    }
    attachments = found;
  }

  const hasAttachment = attachments.length > 0;
  const allImages = hasAttachment && attachments.every((a) => a.mimeType.startsWith("image/"));
  const type = hasAttachment ? (allImages ? "IMAGE" : "FILE") : "TEXT";

  const mentionIds = await checkMentions(taskId, input.body ?? null, user.id);

  const result = await prisma.$transaction(async (tx) => {
    const message = await tx.taskMessage.create({
      data: {
        taskId,
        senderId: user.id,
        type,
        body: input.body?.trim() || null,
        clientId: input.clientId ?? null,
        replyToId: input.replyToId ?? null,
      },
      include: messageInclude,
    });

    if (attachments.length) {
      await tx.taskMessageAttachment.updateMany({
        where: { id: { in: attachments.map((a) => a.id) } },
        data: { messageId: message.id },
      });
    }

    await tx.taskHeader.update({
      where: { id: taskId },
      data: { lastActivityAt: new Date() },
    });

    await logTaskActivity(tx, {
      taskId,
      actorId: user.id,
      action: hasAttachment ? "message.attachment" : "message.created",
      newValue: input.body?.slice(0, 500) ?? null,
      meta: hasAttachment ? { attachments: attachments.length } : undefined,
    });

    const participantIds = await getParticipantIds(taskId);
    const targets = participantIds.filter((id) => id !== user.id);
    const notifications = await notifyUsers(tx, {
      userIds: targets,
      actorId: user.id,
      type: "MESSAGE",
      title: `Pesan baru dari ${user.name}`,
      body: input.body?.slice(0, 200) || (hasAttachment ? "Mengirim attachment" : null),
      taskId,
      messageId: message.id,
      link: `/tasks/${taskId}`,
    });

    if (mentionIds.length) {
      const mentionNotifications = await notifyUsers(tx, {
        userIds: mentionIds,
        actorId: user.id,
        type: "MENTION",
        title: `${user.name} menyebut Anda`,
        body: input.body?.slice(0, 200) ?? null,
        taskId,
        messageId: message.id,
        link: `/tasks/${taskId}`,
      });
      notifications.push(...mentionNotifications);
    }

    const fresh = attachments.length
      ? await tx.taskMessage.findUnique({ where: { id: message.id }, include: messageInclude })
      : message;

    return { message: fresh ?? message, notifications, participantIds };
  });

  const otherCount = Math.max(0, result.participantIds.length - 1);
  const serialized = serializeMessage(result.message, user.id, otherCount);
  pushNotifications(result.notifications);
  emitToTask(taskId, "message:new", { message: serialized, taskId });
  emitToUsers(result.participantIds, "task:updated", {
    task: { id: taskId, lastActivityAt: new Date() },
  });

  void enqueueWebhookEvent("message.created", {
    taskId,
    taskNumber: task.transactionNumber,
    message: serialized,
  });
  if (hasAttachment) {
    void enqueueWebhookEvent("attachment.uploaded", {
      taskId,
      messageId: result.message.id,
      attachments: result.message.attachments,
    });
  }

  return serialized;
}

export async function getMessageForUser(user: SessionUser, taskId: string, messageId: string) {
  await assertTaskAccess(user, taskId);
  const message = await prisma.taskMessage.findFirst({
    where: { id: messageId, taskId },
    include: messageInclude,
  });
  if (!message) throw new NotFoundError("Pesan tidak ditemukan.");
  const participants = await getParticipantIds(taskId);
  return serializeMessage(message, user.id, Math.max(0, participants.length - 1));
}

export async function editMessage(
  user: SessionUser,
  taskId: string,
  messageId: string,
  body: string
) {
  const message = await prisma.taskMessage.findFirst({
    where: { id: messageId, taskId, isDeleted: false },
    include: { task: { select: { id: true } } },
  });
  if (!message) throw new NotFoundError("Pesan tidak ditemukan.");
  await assertTaskAccess(user, taskId);
  if (message.senderId !== user.id) {
    throw new ForbiddenError("Anda hanya dapat mengubah pesan sendiri.");
  }
  if (!body.trim()) throw new AppError("Isi pesan tidak boleh kosong.", 422, "EMPTY_MESSAGE");

  const updated = await prisma.taskMessage.update({
    where: { id: messageId },
    data: { body: body.trim(), isEdited: true, editedAt: new Date() },
    include: messageInclude,
  });

  const { getParticipantIds: getParticipants } = await import("@/modules/tasks/access");
  const participants = await getParticipants(taskId);
  const otherCount = Math.max(0, participants.length - 1);
  const serialized = serializeMessage(updated, user.id, otherCount);
  emitToTask(taskId, "message:updated", { message: serialized, taskId });
  return serialized;
}

export async function deleteMessage(user: SessionUser, taskId: string, messageId: string) {
  const message = await prisma.taskMessage.findFirst({
    where: { id: messageId, taskId, isDeleted: false },
  });
  if (!message) throw new NotFoundError("Pesan tidak ditemukan.");
  const task = await assertTaskAccess(user, taskId);

  const isOwner = message.senderId === user.id;
  if (!isOwner) assertPermission(user, "chat.delete");

  const updated = await prisma.$transaction(async (tx) => {
    const result = await tx.taskMessage.update({
      where: { id: messageId },
      data: {
        isDeleted: true,
        body: null,
        deletedAt: new Date(),
        deletedById: user.id,
        isPinned: false,
        pinnedAt: null,
        pinnedById: null,
      },
      include: messageInclude,
    });
    await logTaskActivity(tx, {
      taskId,
      actorId: user.id,
      action: "message.deleted",
      oldValue: message.body?.slice(0, 200) ?? null,
    });
    return result;
  });

  const participants = await getParticipantIds(taskId);
  const serialized = serializeMessage(updated, user.id, Math.max(0, participants.length - 1));
  emitToTask(taskId, "message:updated", { message: serialized, taskId });
  void task;
  return serialized;
}

export async function togglePinMessage(user: SessionUser, taskId: string, messageId: string) {
  const message = await prisma.taskMessage.findFirst({
    where: { id: messageId, taskId, isDeleted: false },
  });
  if (!message) throw new NotFoundError("Pesan tidak ditemukan.");
  await assertTaskAccess(user, taskId);

  const pinned = !message.isPinned;
  const updated = await prisma.$transaction(async (tx) => {
    const result = await tx.taskMessage.update({
      where: { id: messageId },
      data: {
        isPinned: pinned,
        pinnedAt: pinned ? new Date() : null,
        pinnedById: pinned ? user.id : null,
      },
      include: messageInclude,
    });
    await logTaskActivity(tx, {
      taskId,
      actorId: user.id,
      action: pinned ? "message.pinned" : "message.unpinned",
      newValue: message.body?.slice(0, 120) ?? null,
    });
    return result;
  });

  const participants = await getParticipantIds(taskId);
  const serialized = serializeMessage(updated, user.id, Math.max(0, participants.length - 1));
  emitToTask(taskId, "message:pinned", { message: serialized, taskId });
  emitToTask(taskId, "message:updated", { message: serialized, taskId });
  return serialized;
}

export async function toggleReaction(
  user: SessionUser,
  taskId: string,
  messageId: string,
  emoji: string
) {
  if (!emoji || emoji.length > 8) throw new AppError("Emoji tidak valid.", 422, "INVALID_EMOJI");
  await assertTaskAccess(user, taskId);
  const message = await prisma.taskMessage.findFirst({
    where: { id: messageId, taskId, isDeleted: false },
    select: { id: true },
  });
  if (!message) throw new NotFoundError("Pesan tidak ditemukan.");

  const existing = await prisma.taskMessageReaction.findUnique({
    where: { messageId_userId_emoji: { messageId, userId: user.id, emoji } },
  });
  if (existing) {
    await prisma.taskMessageReaction.delete({ where: { id: existing.id } });
  } else {
    await prisma.taskMessageReaction.create({
      data: { messageId, userId: user.id, emoji },
    });
  }

  const updated = await prisma.taskMessage.findUniqueOrThrow({
    where: { id: messageId },
    include: messageInclude,
  });
  const participants = await getParticipantIds(taskId);
  const serialized = serializeMessage(updated, user.id, Math.max(0, participants.length - 1));
  emitToTask(taskId, "message:reaction", { message: serialized, taskId });
  return serialized;
}

export async function markMessagesRead(
  user: SessionUser,
  taskId: string,
  lastMessageId?: string
) {
  await assertTaskAccess(user, taskId);
  return markReadForUser(user.id, taskId, lastMessageId);
}

export async function markReadForUser(userId: string, taskId: string, lastMessageId?: string) {
  const participants = await getParticipantIds(taskId);
  if (!participants.includes(userId)) return { count: 0, messageIds: [] as string[] };

  let createdAtFilter: Prisma.DateTimeFilter | undefined;
  if (lastMessageId) {
    const last = await prisma.taskMessage.findFirst({
      where: { id: lastMessageId, taskId },
      select: { createdAt: true },
    });
    if (last) createdAtFilter = { lte: last.createdAt };
  }

  const unread = await prisma.taskMessage.findMany({
    where: {
      taskId,
      isDeleted: false,
      OR: [{ senderId: { not: userId } }, { senderId: null }],
      reads: { none: { userId, readAt: { not: null } } },
      ...(createdAtFilter ? { createdAt: createdAtFilter } : {}),
    },
    select: { id: true },
    take: 500,
  });

  if (unread.length === 0) return { count: 0, messageIds: [] as string[] };

  const now = new Date();
  await prisma.$transaction(
    unread.map((item) =>
      prisma.taskMessageRead.upsert({
        where: { messageId_userId: { messageId: item.id, userId } },
        create: {
          messageId: item.id,
          userId,
          deliveredAt: now,
          readAt: now,
        },
        update: { readAt: now, deliveredAt: now },
      })
    )
  );

  const messageIds = unread.map((u) => u.id);
  emitToTask(taskId, "messages:read", {
    taskId,
    userId,
    messageIds,
    readAt: now.toISOString(),
  });

  return { count: messageIds.length, messageIds };
}

export async function markDeliveredForUser(userId: string, taskId: string) {
  const participants = await getParticipantIds(taskId);
  if (!participants.includes(userId)) return;

  const undelivered = await prisma.taskMessage.findMany({
    where: {
      taskId,
      isDeleted: false,
      OR: [{ senderId: { not: userId } }, { senderId: null }],
      reads: { none: { userId, deliveredAt: { not: null } } },
    },
    select: { id: true },
    take: 500,
  });
  if (undelivered.length === 0) return;

  const now = new Date();
  await prisma.$transaction(
    undelivered.map((item) =>
      prisma.taskMessageRead.upsert({
        where: { messageId_userId: { messageId: item.id, userId } },
        create: { messageId: item.id, userId, deliveredAt: now },
        update: { deliveredAt: now },
      })
    )
  );

  emitToTask(taskId, "messages:delivered", {
    taskId,
    userId,
    messageIds: undelivered.map((u) => u.id),
    deliveredAt: now.toISOString(),
  });
}

/** Inserts a system message (no sender) directly into the room. */
export async function postSystemMessage(taskId: string, body: string) {
  const message = await prisma.taskMessage.create({
    data: { taskId, senderId: null, type: "SYSTEM", body },
    include: messageInclude,
  });
  const participants = await getParticipantIds(taskId);
  const serialized = serializeMessage(message, "", Math.max(0, participants.length - 1));
  emitToTask(taskId, "message:new", { message: serialized, taskId });
  return serialized;
}

export async function searchMessages(user: SessionUser, taskId: string, q: string) {
  await assertTaskAccess(user, taskId);
  const messages = await prisma.taskMessage.findMany({
    where: { taskId, body: { contains: q }, isDeleted: false },
    include: messageInclude,
    orderBy: { createdAt: "desc" },
    take: 50,
  });
  const participants = await getParticipantIds(taskId);
  return messages.map((m) => serializeMessage(m, user.id, Math.max(0, participants.length - 1)));
}
