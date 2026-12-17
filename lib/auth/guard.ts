import { getCurrentUser, touchSession } from "@/lib/auth/session";
import { ForbiddenError, UnauthorizedError } from "@/lib/errors";
import { hasPermission } from "@/lib/permissions";
import type { SessionUser } from "@/types/auth";

export async function requireUser(): Promise<SessionUser> {
  const user = await getCurrentUser();
  if (!user) throw new UnauthorizedError();
  void touchSession(user.sessionId).catch(() => undefined);
  return user;
}

export function assertPermission(user: SessionUser, permission: string) {
  if (!hasPermission(user.permissions, permission)) {
    throw new ForbiddenError(`Izin "${permission}" diperlukan.`);
  }
}

export function assertAnyPermission(user: SessionUser, permissions: string[]) {
  if (!permissions.some((p) => hasPermission(user.permissions, p))) {
    throw new ForbiddenError("Anda tidak memiliki izin untuk tindakan ini.");
  }
}

export async function requirePermission(permission: string): Promise<SessionUser> {
  const user = await requireUser();
  assertPermission(user, permission);
  return user;
}

export function isAdmin(user: SessionUser) {
  return (
    hasPermission(user.permissions, "user.manage") ||
    hasPermission(user.permissions, "role.manage")
  );
}

/** Staff can only see tasks they participate in unless they hold task.read.all. */
export function canViewAllTasks(user: SessionUser) {
  return hasPermission(user.permissions, "task.read.all");
}
