import { ensureAuth, ok, withApi } from "@/lib/api";
import { AppError } from "@/lib/errors";
import { uploadTaskAttachments } from "@/modules/attachments/service";

export const runtime = "nodejs";

export const POST = withApi<{ id: string }>(async ({ req, user, params }) => {
  const actor = ensureAuth(user);
  const formData = await req.formData();
  const files = formData.getAll("files").filter((file): file is File => file instanceof File);
  if (files.length === 0) {
    throw new AppError("Tidak ada file yang diunggah.", 422, "NO_FILES");
  }
  const attachments = await uploadTaskAttachments(actor, params.id, files);
  return ok({ attachments });
});
