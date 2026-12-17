import prisma from "@/lib/prisma";
import { AppError, NotFoundError } from "@/lib/errors";
import { slugify } from "@/lib/utils";

export async function listDepartments() {
  return prisma.department.findMany({
    include: {
      _count: { select: { users: true, tasks: true, positions: true } },
    },
    orderBy: { name: "asc" },
  });
}

export async function createDepartment(input: {
  name: string;
  code: string;
  description?: string | null;
  isActive?: boolean;
}) {
  const exists = await prisma.department.findFirst({
    where: { OR: [{ name: input.name }, { code: input.code.toUpperCase() }] },
  });
  if (exists) throw new AppError("Nama atau kode departemen sudah digunakan.", 409, "DUPLICATE");
  return prisma.department.create({
    data: {
      name: input.name,
      code: input.code.toUpperCase(),
      description: input.description ?? null,
      isActive: input.isActive ?? true,
    },
  });
}

export async function updateDepartment(
  id: string,
  input: { name?: string; code?: string; description?: string | null; isActive?: boolean }
) {
  const department = await prisma.department.findUnique({ where: { id } });
  if (!department) throw new NotFoundError("Departemen tidak ditemukan.");
  return prisma.department.update({
    where: { id },
    data: {
      ...(input.name !== undefined ? { name: input.name } : {}),
      ...(input.code !== undefined ? { code: input.code.toUpperCase() } : {}),
      ...(input.description !== undefined ? { description: input.description ?? null } : {}),
      ...(input.isActive !== undefined ? { isActive: input.isActive } : {}),
    },
  });
}

export async function deleteDepartment(id: string) {
  const counts = await prisma.department.findUnique({
    where: { id },
    include: { _count: { select: { users: true, tasks: true, positions: true } } },
  });
  if (!counts) throw new NotFoundError("Departemen tidak ditemukan.");
  if (counts._count.users || counts._count.tasks || counts._count.positions) {
    throw new AppError(
      "Departemen masih digunakan oleh user, task, atau jabatan.",
      422,
      "DEPARTMENT_IN_USE"
    );
  }
  await prisma.department.delete({ where: { id } });
  return { id };
}

export async function listPositions() {
  return prisma.position.findMany({
    include: {
      department: { select: { id: true, name: true } },
      _count: { select: { users: true } },
    },
    orderBy: [{ level: "asc" }, { name: "asc" }],
  });
}

export async function createPosition(input: {
  name: string;
  level: number;
  departmentId?: string | null;
  description?: string | null;
}) {
  const exists = await prisma.position.findFirst({
    where: { name: input.name, departmentId: input.departmentId ?? null },
  });
  if (exists) throw new AppError("Jabatan sudah ada di departemen tersebut.", 409, "DUPLICATE");
  return prisma.position.create({
    data: {
      name: input.name,
      level: input.level,
      departmentId: input.departmentId ?? null,
      description: input.description ?? null,
    },
  });
}

export async function updatePosition(
  id: string,
  input: { name?: string; level?: number; departmentId?: string | null; description?: string | null }
) {
  const position = await prisma.position.findUnique({ where: { id } });
  if (!position) throw new NotFoundError("Jabatan tidak ditemukan.");
  return prisma.position.update({
    where: { id },
    data: {
      ...(input.name !== undefined ? { name: input.name } : {}),
      ...(input.level !== undefined ? { level: input.level } : {}),
      ...(input.departmentId !== undefined ? { departmentId: input.departmentId } : {}),
      ...(input.description !== undefined ? { description: input.description ?? null } : {}),
    },
  });
}

export async function deletePosition(id: string) {
  const position = await prisma.position.findUnique({
    where: { id },
    include: { _count: { select: { users: true } } },
  });
  if (!position) throw new NotFoundError("Jabatan tidak ditemukan.");
  if (position._count.users > 0) {
    throw new AppError("Jabatan masih digunakan oleh user.", 422, "POSITION_IN_USE");
  }
  await prisma.position.delete({ where: { id } });
  return { id };
}

export async function listCategories() {
  return prisma.taskCategory.findMany({
    include: {
      department: { select: { id: true, name: true } },
      _count: { select: { tasks: true } },
    },
    orderBy: { name: "asc" },
  });
}

export async function createCategory(input: {
  name: string;
  description?: string | null;
  color: string;
  departmentId?: string | null;
  isActive?: boolean;
}) {
  const slug = slugify(input.name);
  const exists = await prisma.taskCategory.findFirst({
    where: { OR: [{ name: input.name }, { slug }] },
  });
  if (exists) throw new AppError("Kategori sudah ada.", 409, "DUPLICATE");
  return prisma.taskCategory.create({
    data: {
      name: input.name,
      slug,
      description: input.description ?? null,
      color: input.color,
      departmentId: input.departmentId ?? null,
      isActive: input.isActive ?? true,
    },
  });
}

export async function updateCategory(
  id: string,
  input: {
    name?: string;
    description?: string | null;
    color?: string;
    departmentId?: string | null;
    isActive?: boolean;
  }
) {
  const category = await prisma.taskCategory.findUnique({ where: { id } });
  if (!category) throw new NotFoundError("Kategori tidak ditemukan.");
  return prisma.taskCategory.update({
    where: { id },
    data: {
      ...(input.name !== undefined ? { name: input.name, slug: slugify(input.name) } : {}),
      ...(input.description !== undefined ? { description: input.description ?? null } : {}),
      ...(input.color !== undefined ? { color: input.color } : {}),
      ...(input.departmentId !== undefined ? { departmentId: input.departmentId } : {}),
      ...(input.isActive !== undefined ? { isActive: input.isActive } : {}),
    },
  });
}

export async function deleteCategory(id: string) {
  const category = await prisma.taskCategory.findUnique({
    where: { id },
    include: { _count: { select: { tasks: true } } },
  });
  if (!category) throw new NotFoundError("Kategori tidak ditemukan.");
  if (category._count.tasks > 0) {
    throw new AppError("Kategori masih digunakan oleh task.", 422, "CATEGORY_IN_USE");
  }
  await prisma.taskCategory.delete({ where: { id } });
  return { id };
}

export async function getOrgOptions() {
  const [departments, positions, categories, roles] = await Promise.all([
    prisma.department.findMany({
      where: { isActive: true },
      select: { id: true, name: true, code: true },
      orderBy: { name: "asc" },
    }),
    prisma.position.findMany({
      select: { id: true, name: true, departmentId: true, level: true },
      orderBy: { level: "asc" },
    }),
    prisma.taskCategory.findMany({
      where: { isActive: true },
      select: { id: true, name: true, color: true, departmentId: true },
      orderBy: { name: "asc" },
    }),
    prisma.role.findMany({
      select: { id: true, name: true, slug: true },
      orderBy: { name: "asc" },
    }),
  ]);
  return { departments, positions, categories, roles };
}
