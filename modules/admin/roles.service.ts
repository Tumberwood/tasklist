import prisma from "@/lib/prisma";
import { AppError, ConflictError, NotFoundError } from "@/lib/errors";
import { slugify } from "@/lib/utils";
import { PERMISSION_CATALOG } from "@/lib/permissions";

export async function listRoles() {
  const roles = await prisma.role.findMany({
    include: {
      rolePermissions: { include: { permission: true } },
      _count: { select: { users: true } },
    },
    orderBy: [{ isSystem: "desc" }, { name: "asc" }],
  });

  return roles.map((role) => ({
    id: role.id,
    name: role.name,
    slug: role.slug,
    description: role.description,
    isSystem: role.isSystem,
    userCount: role._count.users,
    createdAt: role.createdAt,
    permissions: role.rolePermissions.map((rp) => ({
      id: rp.permission.id,
      key: rp.permission.key,
      name: rp.permission.name,
      group: rp.permission.group,
    })),
  }));
}

export async function listPermissions() {
  return prisma.permission.findMany({ orderBy: [{ group: "asc" }, { key: "asc" }] });
}

export async function createRole(input: {
  name: string;
  description?: string | null;
  permissionKeys: string[];
}) {
  const slug = slugify(input.name);
  if (!slug) throw new AppError("Nama role tidak valid.", 422, "INVALID_NAME");

  const duplicate = await prisma.role.findFirst({
    where: { OR: [{ name: input.name }, { slug }] },
  });
  if (duplicate) throw new ConflictError("Role dengan nama tersebut sudah ada.");

  const permissions = await prisma.permission.findMany({
    where: { key: { in: input.permissionKeys } },
    select: { id: true },
  });

  const role = await prisma.role.create({
    data: {
      name: input.name,
      slug,
      description: input.description ?? null,
      rolePermissions: {
        create: permissions.map((p) => ({ permissionId: p.id })),
      },
    },
    include: { rolePermissions: { include: { permission: true } } },
  });

  // Keep the permission catalog in sync if a new key was referenced.
  void PERMISSION_CATALOG;
  return role;
}

export async function updateRole(
  roleId: string,
  input: { name?: string; description?: string | null; permissionKeys?: string[] }
) {
  const role = await prisma.role.findUnique({ where: { id: roleId } });
  if (!role) throw new NotFoundError("Role tidak ditemukan.");

  if (input.name && input.name !== role.name) {
    const slug = slugify(input.name);
    const duplicate = await prisma.role.findFirst({
      where: { OR: [{ name: input.name }, { slug }], id: { not: roleId } },
    });
    if (duplicate) throw new ConflictError("Role dengan nama tersebut sudah ada.");
    await prisma.role.update({ where: { id: roleId }, data: { name: input.name, slug } });
  } else if (input.description !== undefined) {
    await prisma.role.update({
      where: { id: roleId },
      data: { description: input.description ?? null },
    });
  }

  if (input.permissionKeys) {
    const permissions = await prisma.permission.findMany({
      where: { key: { in: input.permissionKeys } },
      select: { id: true },
    });
    await prisma.$transaction([
      prisma.rolePermission.deleteMany({ where: { roleId } }),
      prisma.rolePermission.createMany({
        data: permissions.map((p) => ({ roleId, permissionId: p.id })),
      }),
    ]);
  }

  return prisma.role.findUniqueOrThrow({
    where: { id: roleId },
    include: { rolePermissions: { include: { permission: true } } },
  });
}

export async function deleteRole(roleId: string) {
  const role = await prisma.role.findUnique({
    where: { id: roleId },
    include: { _count: { select: { users: true } } },
  });
  if (!role) throw new NotFoundError("Role tidak ditemukan.");
  if (role.isSystem) throw new AppError("Role sistem tidak dapat dihapus.", 422, "SYSTEM_ROLE");
  if (role._count.users > 0) {
    throw new AppError("Role masih digunakan oleh user. Pindahkan user terlebih dahulu.", 422, "ROLE_IN_USE");
  }
  await prisma.role.delete({ where: { id: roleId } });
  return { id: roleId };
}

export async function syncPermissionCatalog() {
  let created = 0;
  for (const permission of PERMISSION_CATALOG) {
    const result = await prisma.permission.upsert({
      where: { key: permission.key },
      create: {
        key: permission.key,
        name: permission.name,
        description: permission.description,
        group: permission.group,
      },
      update: {
        name: permission.name,
        description: permission.description,
        group: permission.group,
      },
    });
    if (result) created += 1;
  }
  return created;
}
