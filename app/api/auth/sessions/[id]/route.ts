import { withApi, ok } from "@/lib/api";
import { requireUser } from "@/lib/auth/guard";
import { revokeSession } from "@/lib/auth/session";
import { ForbiddenError, NotFoundError } from "@/lib/errors";
import prisma from "@/lib/prisma";

export const runtime = "nodejs";

export const DELETE = withApi<{ id: string }>(async ({ user, params }) => {
  const current = await requireUser();
  const session = await prisma.userSession.findFirst({
    where: { id: params.id, userId: current.id },
  });
  if (!session) throw new NotFoundError("Session tidak ditemukan.");
  if (session.id === current.sessionId) {
    throw new ForbiddenError("Gunakan logout untuk mengakhiri session ini.");
  }
  await revokeSession(session.id);
  void user;
  return ok({ revoked: true });
});
