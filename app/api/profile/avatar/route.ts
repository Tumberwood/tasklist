import { withApi, ok } from "@/lib/api";
import { requireUser } from "@/lib/auth/guard";
import { AppError } from "@/lib/errors";
import prisma from "@/lib/prisma";
import { deleteStoredFile, saveUpload } from "@/lib/storage";
import { setAvatar } from "@/modules/admin/users.service";

export const runtime = "nodejs";

export const POST = withApi(async ({ req }) => {
  const user = await requireUser();
  const formData = await req.formData();
  const file = formData.get("avatar");
  if (!(file instanceof File)) throw new AppError("File avatar wajib diunggah.", 422, "FILE_REQUIRED");

  const saved = await saveUpload(file, {
    category: "avatars",
    allowed: "image",
    maxBytes: 4 * 1024 * 1024,
  });

  const previous = await prisma.user.findUnique({
    where: { id: user.id },
    select: { avatarPath: true },
  });

  const updated = await setAvatar(user.id, saved.storagePath);
  if (previous?.avatarPath) await deleteStoredFile(previous.avatarPath);

  return ok({ avatarPath: updated.avatarPath });
});
