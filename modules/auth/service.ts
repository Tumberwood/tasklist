import { cookies } from "next/headers";
import prisma from "@/lib/prisma";
import { hashPassword, verifyPassword } from "@/lib/auth/password";
import {
  clearSessionCookie,
  createSession,
  hashToken,
  revokeAllUserSessions,
  revokeSession,
  setSessionCookie,
} from "@/lib/auth/session";
import { AppError, UnauthorizedError } from "@/lib/errors";
import type { SessionUser } from "@/types/auth";
import { logger } from "@/lib/logger";

export async function authenticate(identifier: string, password: string) {
  const user = await prisma.user.findFirst({
    where: {
      deletedAt: null,
      OR: [{ email: identifier.toLowerCase() }, { username: identifier }],
    },
    include: { role: true },
  });

  if (!user || !(await verifyPassword(password, user.passwordHash))) {
    throw new UnauthorizedError("Email/username atau password salah.");
  }
  if (user.status === "SUSPENDED") {
    throw new AppError("Akun Anda ditangguhkan. Hubungi administrator.", 403, "ACCOUNT_SUSPENDED");
  }
  if (user.status === "INACTIVE") {
    throw new AppError("Akun Anda tidak aktif. Hubungi administrator.", 403, "ACCOUNT_INACTIVE");
  }

  await prisma.user.update({
    where: { id: user.id },
    data: { lastLoginAt: new Date() },
  });

  return user;
}

export async function login(
  identifier: string,
  password: string,
  meta: { ip?: string | null; userAgent?: string | null }
) {
  const user = await authenticate(identifier, password);
  const { token, session } = await createSession(user.id, meta);
  await setSessionCookie(token);
  return { user, session };
}

export async function logout() {
  const store = await cookies();
  const token = store.get("taskhub_session")?.value;
  if (token) {
    const session = await prisma.userSession.findUnique({
      where: { tokenHash: hashToken(token) },
      select: { id: true },
    });
    if (session) await revokeSession(session.id);
  }
  await clearSessionCookie();
}

const DEFAULT_ROLE_SLUGS = ["staff", "staff-default"];
const DEFAULT_ROLE_PERMISSION_KEYS = [
  "dashboard.view",
  "task.create",
  "task.read",
  "task.update",
  "task.complete",
  "task.reopen",
  "chat.send",
  "attachment.upload",
  "attachment.download",
];

async function ensureDefaultRole() {
  const existing = await prisma.role.findFirst({
    where: {
      OR: [
        { slug: { in: DEFAULT_ROLE_SLUGS } },
        { name: { in: ["Staff", "Staff Default"] } },
      ],
    },
    orderBy: { createdAt: "asc" },
  });
  if (existing) return existing;

  const role = await prisma.role.upsert({
    where: { slug: DEFAULT_ROLE_SLUGS[0] },
    create: {
      name: "Staff",
      slug: DEFAULT_ROLE_SLUGS[0],
      description: "Staff umum",
      isSystem: true,
    },
    update: {},
  });

  const permissions = await prisma.permission.findMany({
    where: { key: { in: DEFAULT_ROLE_PERMISSION_KEYS } },
    select: { id: true },
  });
  if (permissions.length > 0) {
    await prisma.rolePermission.createMany({
      data: permissions.map((permission) => ({ roleId: role.id, permissionId: permission.id })),
      skipDuplicates: true,
    });
  }

  return role;
}

export async function register(input: {
  name: string;
  username: string;
  email: string;
  password: string;
  departmentId?: string | null;
  positionId?: string | null;
  jobTitle?: string | null;
}) {
  const existing = await prisma.user.findFirst({
    where: {
      OR: [{ email: input.email }, { username: input.username }],
    },
    select: { email: true, username: true },
  });
  if (existing) {
    throw new AppError(
      existing.email === input.email
        ? "Email sudah terdaftar."
        : "Username sudah digunakan.",
      409,
      "USER_EXISTS"
    );
  }

  const defaultRole = await ensureDefaultRole();

  const passwordHash = await hashPassword(input.password);
  const user = await prisma.user.create({
    data: {
      name: input.name,
      username: input.username,
      email: input.email,
      passwordHash,
      departmentId: input.departmentId ?? null,
      positionId: input.positionId ?? null,
      jobTitle: input.jobTitle ?? null,
      roleId: defaultRole.id,
      status: "ACTIVE",
    },
    include: { role: true },
  });

  logger.info("auth", `New account registered: ${user.username}`);
  return user;
}

export async function requestPasswordReset(email: string) {
  const user = await prisma.user.findFirst({
    where: { email: email.toLowerCase(), deletedAt: null },
    select: { id: true, name: true, email: true },
  });

  // Always behave the same to avoid account enumeration.
  if (!user) return { token: null, user: null };

  const token = (await import("@/lib/auth/session")).generateToken();
  await prisma.passwordResetToken.create({
    data: {
      userId: user.id,
      tokenHash: hashToken(token),
      expiresAt: new Date(Date.now() + 60 * 60 * 1000),
    },
  });

  return { token, user };
}

export async function resetPassword(token: string, newPassword: string) {
  const record = await prisma.passwordResetToken.findUnique({
    where: { tokenHash: hashToken(token) },
    include: { user: { select: { id: true } } },
  });
  if (!record || record.usedAt || record.expiresAt < new Date()) {
    throw new AppError("Token reset tidak valid atau sudah kedaluwarsa.", 400, "INVALID_TOKEN");
  }

  const passwordHash = await hashPassword(newPassword);
  await prisma.$transaction([
    prisma.user.update({ where: { id: record.userId }, data: { passwordHash } }),
    prisma.passwordResetToken.update({ where: { id: record.id }, data: { usedAt: new Date() } }),
    prisma.userSession.updateMany({
      where: { userId: record.userId, revokedAt: null },
      data: { revokedAt: new Date() },
    }),
  ]);

  return { userId: record.userId };
}

export async function changePassword(
  user: SessionUser,
  currentPassword: string,
  newPassword: string
) {
  const record = await prisma.user.findUniqueOrThrow({
    where: { id: user.id },
    select: { passwordHash: true },
  });
  const valid = await verifyPassword(currentPassword, record.passwordHash);
  if (!valid) throw new AppError("Password saat ini tidak sesuai.", 422, "INVALID_PASSWORD");

  const passwordHash = await hashPassword(newPassword);
  await prisma.user.update({ where: { id: user.id }, data: { passwordHash } });
  await revokeAllUserSessions(user.id, user.sessionId);
  return { changed: true };
}

export async function listSessions(userId: string, currentSessionId: string) {
  const sessions = await prisma.userSession.findMany({
    where: { userId, revokedAt: null, expiresAt: { gt: new Date() } },
    orderBy: { lastSeenAt: "desc" },
  });
  return sessions.map((s) => ({
    id: s.id,
    ipAddress: s.ipAddress,
    userAgent: s.userAgent,
    createdAt: s.createdAt,
    lastSeenAt: s.lastSeenAt,
    expiresAt: s.expiresAt,
    current: s.id === currentSessionId,
  }));
}
