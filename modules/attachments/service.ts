import type { AttachmentKind, Prisma } from "@prisma/client";
import prisma from "@/lib/prisma";
import { assertPermission } from "@/lib/auth/guard";
import { MAX_TASK_ATTACHMENT_BYTES } from "@/lib/constants";
import { AppError, ForbiddenError, NotFoundError } from "@/lib/errors";
import { saveUpload } from "@/lib/storage";
import { assertTaskAccess } from "@/modules/tasks/access";
import type { SessionUser } from "@/types/auth";

export const attachmentSelect = {
  id: true,
  originalName: true,
  mimeType: true,
  extension: true,
  size: true,
  kind: true,
  storagePath: true,
  createdAt: true,
} satisfies Prisma.TaskMessageAttachmentSelect;

type AttachmentRecord = Prisma.TaskMessageAttachmentGetPayload<{ select: typeof attachmentSelect }>;

export function serializeAttachment(attachment: AttachmentRecord) {
  return {
    id: attachment.id,
    originalName: attachment.originalName,
    mimeType: attachment.mimeType,
    extension: attachment.extension,
    size: attachment.size,
    kind: attachment.kind,
    url: `/api/attachments/${attachment.id}`,
    inlineUrl: `/api/attachments/${attachment.id}?mode=inline`,
    createdAt: attachment.createdAt,
  };
}

export async function uploadTaskAttachments(user: SessionUser, taskId: string, files: File[]) {
  await assertTaskAccess(user, taskId);
  assertPermission(user, "attachment.upload");

  if (!files.length) throw new AppError("Tidak ada file yang diunggah.", 422, "NO_FILES");
  if (files.length > 10) throw new AppError("Maksimal 10 file per pesan.", 422, "TOO_MANY_FILES");

  const created: AttachmentRecord[] = [];
  for (const file of files) {
    const saved = await saveUpload(file, {
      category: "uploads",
      allowed: "any",
      maxBytes: MAX_TASK_ATTACHMENT_BYTES,
    });
    const record = await prisma.taskMessageAttachment.create({
      data: {
        taskId,
        uploaderId: user.id,
        originalName: saved.originalName,
        storedName: saved.storedName,
        storagePath: saved.storagePath,
        mimeType: saved.mimeType,
        extension: saved.extension,
        size: saved.size,
        kind: saved.isImage ? "IMAGE" : "DOCUMENT",
      },
      select: attachmentSelect,
    });
    created.push(record);
  }

  return created.map(serializeAttachment);
}

export async function uploadWallpaper(user: SessionUser, file: File) {
  const saved = await saveUpload(file, {
    category: "wallpapers",
    allowed: "image",
    maxBytes: 8 * 1024 * 1024,
  });

  const record = await prisma.taskMessageAttachment.create({
    data: {
      uploaderId: user.id,
      originalName: saved.originalName,
      storedName: saved.storedName,
      storagePath: saved.storagePath,
      mimeType: saved.mimeType,
      extension: saved.extension,
      size: saved.size,
      kind: "WALLPAPER",
    },
    select: attachmentSelect,
  });

  return serializeAttachment(record);
}

/** Loads an attachment and enforces task-level access control. */
export async function getAttachmentForUser(user: SessionUser, attachmentId: string) {
  const attachment = await prisma.taskMessageAttachment.findUnique({
    where: { id: attachmentId },
    select: {
      ...attachmentSelect,
      uploaderId: true,
      taskId: true,
      message: { select: { taskId: true, isDeleted: true } },
    },
  });

  if (!attachment) throw new NotFoundError("Attachment tidak ditemukan.");

  const kind = attachment.kind as AttachmentKind;

  if (kind === "WALLPAPER") {
    if (attachment.uploaderId !== user.id) {
      throw new ForbiddenError("Wallpaper ini bukan milik Anda.");
    }
    return attachment;
  }

  if (kind === "AVATAR") {
    return attachment;
  }

  const taskId = attachment.taskId ?? attachment.message?.taskId;
  if (!taskId) throw new ForbiddenError("Attachment tidak memiliki konteks task.");
  await assertTaskAccess(user, taskId);
  return attachment;
}
