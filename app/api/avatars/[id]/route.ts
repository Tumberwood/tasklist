import { Readable } from "stream";
import { createReadStream, promises as fs } from "fs";
import { withApi, ok } from "@/lib/api";
import { ensureAuth } from "@/lib/api";
import { NotFoundError } from "@/lib/errors";
import prisma from "@/lib/prisma";
import { resolveStoragePath } from "@/lib/storage";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export const GET = withApi<{ id: string }>(async ({ user, params }) => {
  ensureAuth(user);
  const record = await prisma.user.findFirst({
    where: { id: params.id, deletedAt: null },
    select: { avatarPath: true },
  });
  if (!record?.avatarPath) throw new NotFoundError("Avatar tidak ditemukan.");
  const absolute = resolveStoragePath(record.avatarPath);
  const stat = await fs.stat(absolute).catch(() => null);
  if (!stat) throw new NotFoundError("Avatar tidak ditemukan.");

  const stream = createReadStream(absolute);
  return new Response(Readable.toWeb(stream) as ReadableStream, {
    headers: {
      "Content-Type": record.avatarPath.endsWith(".png")
        ? "image/png"
        : record.avatarPath.endsWith(".webp")
          ? "image/webp"
          : record.avatarPath.endsWith(".gif")
            ? "image/gif"
            : "image/jpeg",
      "Content-Length": String(stat.size),
      "Cache-Control": "private, max-age=3600",
      "X-Content-Type-Options": "nosniff",
    },
  });
});
