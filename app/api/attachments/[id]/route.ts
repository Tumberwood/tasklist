import { Readable } from "stream";
import { createReadStream, promises as fs } from "fs";
import path from "path";
import { ensureAuth, ok, withApi } from "@/lib/api";
import { assertPermission } from "@/lib/auth/guard";
import { AppError, ForbiddenError } from "@/lib/errors";
import { getAttachmentForUser } from "@/modules/attachments/service";
import { resolveStoragePath } from "@/lib/storage";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function contentDisposition(filename: string, inline: boolean) {
  const ascii = filename.replace(/[^\x20-\x7E]/g, "_").replace(/["\\]/g, "_");
  const encoded = encodeURIComponent(filename);
  return `${inline ? "inline" : "attachment"}; filename="${ascii}"; filename*=UTF-8''${encoded}`;
}

export const GET = withApi<{ id: string }>(async ({ req, user, params }) => {
  const actor = ensureAuth(user);
  const attachment = await getAttachmentForUser(actor, params.id);
  const mode = req.nextUrl.searchParams.get("mode");
  const inline = mode === "inline";

  if (!inline) assertPermission(actor, "attachment.download");

  const absolutePath = resolveStoragePath(attachment.storagePath);
  try {
    await fs.access(absolutePath);
  } catch {
    throw new AppError("File tidak ditemukan di storage.", 404, "FILE_MISSING");
  }

  const stat = await fs.stat(absolutePath);
  const canInline =
    inline &&
    (attachment.mimeType.startsWith("image/") ||
      attachment.mimeType === "application/pdf" ||
      attachment.mimeType.startsWith("text/"));

  if (!canInline && inline) {
    // Non-previewable documents are forced to download.
  }

  const stream = createReadStream(absolutePath);
  const webStream = Readable.toWeb(stream) as ReadableStream;

  return new Response(webStream, {
    headers: {
      "Content-Type": attachment.mimeType,
      "Content-Length": String(stat.size),
      "Content-Disposition": contentDisposition(
        attachment.originalName,
        canInline || (!inline && false)
      ),
      "Cache-Control": "private, max-age=300",
      "X-Content-Type-Options": "nosniff",
      "Content-Security-Policy": "default-src 'none'; sandbox",
    },
  });
});
