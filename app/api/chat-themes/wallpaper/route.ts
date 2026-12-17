import { ensureAuth, ok, withApi } from "@/lib/api";
import { AppError } from "@/lib/errors";
import { uploadWallpaper } from "@/modules/attachments/service";

export const runtime = "nodejs";

export const POST = withApi(async ({ req, user }) => {
  const actor = ensureAuth(user);
  const formData = await req.formData();
  const file = formData.get("wallpaper");
  if (!(file instanceof File)) {
    throw new AppError("File wallpaper wajib diunggah.", 422, "FILE_REQUIRED");
  }
  const attachment = await uploadWallpaper(actor, file);
  return ok({ attachment });
});
