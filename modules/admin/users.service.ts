import { Prisma } from "@prisma/client";
import prisma from "@/lib/prisma";
import { hashPassword } from "@/lib/auth/password";
import { AppError, NotFoundError } from "@/lib/errors";
import type { SessionUser } from "@/types/auth";

const userListSelect = {
  id: true,
  name: true,
  username: true,
  email: true,
  avatarPath: true,
  jobTitle: true,
  phone: true,
  status: true,
  lastLoginAt: true,
  createdAt: true,
  role: { select: { id: true, name: true, slug: true } },
  department: { select: { id: true, name: true } },
  position: { select: { id: true, name: true } },
} satisfies Prisma.UserSelect;

export async function listUsers(query: {
  q?: string;
  status?: "ACTIVE" | "INACTIVE" | "SUSPENDED";
  roleId?: string;
  departmentId?: string;
  page: number;
  pageSize: number;
}) {
  const where: Prisma.UserWhereInput = { deletedAt: null };
  if (query.q) {
    where.OR = [
      { name: { contains: query.q } },
      { username: { contains: query.q } },
      { email: { contains: query.q } },
      { jobTitle: { contains: query.q } },
    ];
  }
  if (query.status) where.status = query.status;
  if (query.roleId) where.roleId = query.roleId;
  if (query.departmentId) where.departmentId = query.departmentId;

  const [items, total] = await Promise.all([
    prisma.user.findMany({
      where,
      select: userListSelect,
      orderBy: { createdAt: "desc" },
      skip: (query.page - 1) * query.pageSize,
      take: query.pageSize,
    }),
    prisma.user.count({ where }),
  ]);

  return {
    items,
    total,
    page: query.page,
    pageSize: query.pageSize,
    totalPages: Math.max(1, Math.ceil(total / query.pageSize)),
  };
}

export async function getUserById(id: string) {
  const user = await prisma.user.findFirst({
    where: { id, deletedAt: null },
    select: { ...userListSelect, bio: true },
  });
  if (!user) throw new NotFoundError("User tidak ditemukan.");
  return user;
}

export async function createUser(input: {
  name: string;
  username: string;
  email: string;
  password: string;
  roleId: string;
  departmentId?: string | null;
  positionId?: string | null;
  jobTitle?: string | null;
  phone?: string | null;
  status?: "ACTIVE" | "INACTIVE" | "SUSPENDED";
}) {
  const role = await prisma.role.findUnique({ where: { id: input.roleId } });
  if (!role) throw new AppError("Role tidak ditemukan.", 422, "INVALID_ROLE");

  const duplicate = await prisma.user.findFirst({
    where: { OR: [{ email: input.email }, { username: input.username }] },
    select: { email: true },
  });
  if (duplicate) {
    throw new AppError(
      duplicate.email === input.email ? "Email sudah terdaftar." : "Username sudah digunakan.",
      409,
      "USER_EXISTS"
    );
  }

  return prisma.user.create({
    data: {
      name: input.name,
      username: input.username,
      email: input.email,
      passwordHash: await hashPassword(input.password),
      roleId: input.roleId,
      departmentId: input.departmentId ?? null,
      positionId: input.positionId ?? null,
      jobTitle: input.jobTitle ?? null,
      phone: input.phone ?? null,
      status: input.status ?? "ACTIVE",
    },
    select: userListSelect,
  });
}

export async function updateUser(
  actor: SessionUser,
  id: string,
  input: {
    name?: string;
    username?: string;
    email?: string;
    roleId?: string;
    departmentId?: string | null;
    positionId?: string | null;
    jobTitle?: string | null;
    phone?: string | null;
    status?: "ACTIVE" | "INACTIVE" | "SUSPENDED";
  }
) {
  const existing = await prisma.user.findFirst({
    where: { id, deletedAt: null },
    include: { role: true },
  });
  if (!existing) throw new NotFoundError("User tidak ditemukan.");

  if (input.username || input.email) {
    const duplicate = await prisma.user.findFirst({
      where: {
        id: { not: id },
        OR: [
          ...(input.username ? [{ username: input.username }] : []),
          ...(input.email ? [{ email: input.email }] : []),
        ],
      },
      select: { id: true },
    });
    if (duplicate) throw new AppError("Username atau email sudah digunakan.", 409, "USER_EXISTS");
  }

  if (actor.id === id && input.status && input.status !== "ACTIVE") {
    throw new AppError("Anda tidak dapat menonaktifkan akun sendiri.", 422, "SELF_DEACTIVATE");
  }
  if (actor.id === id && input.roleId && input.roleId !== existing.roleId) {
    throw new AppError("Anda tidak dapat mengubah role sendiri.", 422, "SELF_ROLE_CHANGE");
  }

  if (input.roleId && input.roleId !== existing.roleId) {
    const role = await prisma.role.findUnique({ where: { id: input.roleId } });
    if (!role) throw new AppError("Role tidak ditemukan.", 422, "INVALID_ROLE");
  }

  return prisma.user.update({
    where: { id },
    data: {
      ...(input.name !== undefined ? { name: input.name } : {}),
      ...(input.username !== undefined ? { username: input.username } : {}),
      ...(input.email !== undefined ? { email: input.email } : {}),
      ...(input.roleId !== undefined ? { roleId: input.roleId } : {}),
      ...(input.departmentId !== undefined ? { departmentId: input.departmentId } : {}),
      ...(input.positionId !== undefined ? { positionId: input.positionId } : {}),
      ...(input.jobTitle !== undefined ? { jobTitle: input.jobTitle } : {}),
      ...(input.phone !== undefined ? { phone: input.phone } : {}),
      ...(input.status !== undefined ? { status: input.status } : {}),
    },
    select: userListSelect,
  });
}

export async function setUserPassword(actor: SessionUser, id: string, newPassword: string) {
  if (actor.id === id) {
    throw new AppError("Gunakan halaman keamanan untuk mengubah password sendiri.", 422, "SELF_PASSWORD");
  }
  const user = await prisma.user.findFirst({ where: { id, deletedAt: null }, select: { id: true } });
  if (!user) throw new NotFoundError("User tidak ditemukan.");
  await prisma.$transaction([
    prisma.user.update({ where: { id }, data: { passwordHash: await hashPassword(newPassword) } }),
    prisma.userSession.updateMany({
      where: { userId: id, revokedAt: null },
      data: { revokedAt: new Date() },
    }),
  ]);
  return { id };
}

export async function deactivateUser(actor: SessionUser, id: string) {
  if (actor.id === id) throw new AppError("Anda tidak dapat menghapus akun sendiri.", 422, "SELF_DELETE");

  const user = await prisma.user.findFirst({
    where: { id, deletedAt: null },
    include: { role: { select: { slug: true } } },
  });
  if (!user) throw new NotFoundError("User tidak ditemukan.");

  const superAdmins = await prisma.user.count({
    where: {
      deletedAt: null,
      status: "ACTIVE",
      role: { slug: "super-administrator" },
      id: { not: id },
    },
  });
  if (user.role.slug === "super-administrator" && superAdmins === 0) {
    throw new AppError("Tidak dapat menghapus Super Administrator terakhir.", 422, "LAST_SUPER_ADMIN");
  }

  await prisma.$transaction([
    prisma.user.update({
      where: { id },
      data: { deletedAt: new Date(), status: "INACTIVE" },
    }),
    prisma.userSession.updateMany({
      where: { userId: id, revokedAt: null },
      data: { revokedAt: new Date() },
    }),
  ]);
  return { id };
}

export async function updateOwnProfile(
  userId: string,
  input: { name: string; jobTitle?: string | null; phone?: string | null; bio?: string | null }
) {
  return prisma.user.update({
    where: { id: userId },
    data: {
      name: input.name,
      jobTitle: input.jobTitle ?? null,
      phone: input.phone ?? null,
      bio: input.bio ?? null,
    },
    select: userListSelect,
  });
}

export async function setAvatar(userId: string, avatarPath: string) {
  return prisma.user.update({
    where: { id: userId },
    data: { avatarPath },
    select: { id: true, avatarPath: true },
  });
}

export async function getUserOptions() {
  return prisma.user.findMany({
    where: { deletedAt: null, status: "ACTIVE" },
    select: {
      id: true,
      name: true,
      username: true,
      avatarPath: true,
      jobTitle: true,
      department: { select: { id: true, name: true } },
      role: { select: { id: true, name: true } },
    },
    orderBy: { name: "asc" },
  });
}

export async function findUserByUsername(username: string) {
  return prisma.user.findFirst({
    where: { username, deletedAt: null, status: "ACTIVE" },
    select: { id: true, name: true, username: true, avatarPath: true },
  });
}

export { userListSelect };
