import { createHash, randomBytes } from "crypto";
import { cookies } from "next/headers";
import { cache } from "react";
import prisma from "@/lib/prisma";
import type { SessionUser } from "@/types/auth";

export const SESSION_COOKIE = "taskhub_session";
export const CSRF_COOKIE = "taskhub_csrf";
export const CSRF_HEADER = "x-csrf-token";

const SESSION_TTL_DAYS = Number(process.env.SESSION_TTL_DAYS || 7);

export function hashToken(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

export function generateToken() {
  return randomBytes(32).toString("base64url");
}

export function sessionExpiry() {
  return new Date(Date.now() + SESSION_TTL_DAYS * 24 * 60 * 60 * 1000);
}

type SessionRecord = {
  id: string;
  userId: string;
  expiresAt: Date;
  revokedAt: Date | null;
};

export async function createSession(
  userId: string,
  meta: { ip?: string | null; userAgent?: string | null } = {}
) {
  const token = generateToken();
  const session = await prisma.userSession.create({
    data: {
      userId,
      tokenHash: hashToken(token),
      ipAddress: meta.ip?.slice(0, 64) ?? null,
      userAgent: meta.userAgent?.slice(0, 255) ?? null,
      expiresAt: sessionExpiry(),
    },
  });
  return { token, session };
}

export function sessionCookieOptions() {
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax" as const,
    path: "/",
    maxAge: SESSION_TTL_DAYS * 24 * 60 * 60,
  };
}

export async function setSessionCookie(token: string) {
  const store = await cookies();
  store.set(SESSION_COOKIE, token, sessionCookieOptions());
}

export async function clearSessionCookie() {
  const store = await cookies();
  store.set(SESSION_COOKIE, "", { ...sessionCookieOptions(), maxAge: 0 });
}

export async function revokeSession(sessionId: string) {
  await prisma.userSession.updateMany({
    where: { id: sessionId, revokedAt: null },
    data: { revokedAt: new Date() },
  });
}

export async function revokeAllUserSessions(userId: string, exceptSessionId?: string) {
  await prisma.userSession.updateMany({
    where: {
      userId,
      revokedAt: null,
      ...(exceptSessionId ? { id: { not: exceptSessionId } } : {}),
    },
    data: { revokedAt: new Date() },
  });
}

async function loadUserBySessionToken(token: string): Promise<SessionUser | null> {
  if (!token) return null;
  const session = await prisma.userSession.findUnique({
    where: { tokenHash: hashToken(token) },
    include: {
      user: {
        include: {
          role: { include: { rolePermissions: { include: { permission: true } } } },
          department: true,
          position: true,
        },
      },
    },
  });

  if (!session) return null;
  if (session.revokedAt) return null;
  if (session.expiresAt.getTime() < Date.now()) return null;
  if (session.user.deletedAt) return null;
  if (session.user.status !== "ACTIVE") return null;

  return {
    id: session.user.id,
    name: session.user.name,
    username: session.user.username,
    email: session.user.email,
    avatarPath: session.user.avatarPath,
    jobTitle: session.user.jobTitle,
    status: session.user.status,
    role: { id: session.user.role.id, name: session.user.role.name, slug: session.user.role.slug },
    department: session.user.department
      ? { id: session.user.department.id, name: session.user.department.name }
      : null,
    position: session.user.position
      ? { id: session.user.position.id, name: session.user.position.name }
      : null,
    permissions: session.user.role.rolePermissions.map((rp) => rp.permission.key),
    sessionId: session.id,
  };
}

/** Cached per request: reads the HTTP-only session cookie. */
export const getCurrentUser = cache(async (): Promise<SessionUser | null> => {
  const store = await cookies();
  const token = store.get(SESSION_COOKIE)?.value;
  if (!token) return null;
  return loadUserBySessionToken(token);
});

/** Used by Socket.IO where there is no Next.js request context. */
export async function getUserFromToken(token: string) {
  return loadUserBySessionToken(token);
}

export async function touchSession(sessionId: string) {
  const now = new Date();
  await prisma.userSession.updateMany({
    where: {
      id: sessionId,
      lastSeenAt: { lt: new Date(now.getTime() - 10 * 60 * 1000) },
    },
    data: { lastSeenAt: now },
  });
}

export type { SessionRecord };
