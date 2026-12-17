import type { Prisma, TaskHeader } from "@prisma/client";
import prisma from "@/lib/prisma";
import { canViewAllTasks } from "@/lib/auth/guard";
import { ForbiddenError, NotFoundError } from "@/lib/errors";
import type { SessionUser } from "@/types/auth";

export const taskInclude = {
  category: true,
  department: true,
  reporter: {
    select: {
      id: true,
      name: true,
      username: true,
      avatarPath: true,
      jobTitle: true,
    },
  },
  assignee: {
    select: {
      id: true,
      name: true,
      username: true,
      avatarPath: true,
      jobTitle: true,
    },
  },
  collaborators: {
    include: {
      user: {
        select: { id: true, name: true, username: true, avatarPath: true, jobTitle: true },
      },
    },
  },
  tagRelations: { include: { tag: true } },
  assignees: {
    where: { isActive: true },
    include: { user: { select: { id: true, name: true, username: true, avatarPath: true } } },
  },
  _count: { select: { messages: true } },
} satisfies Prisma.TaskHeaderInclude;

export type TaskWithRelations = Prisma.TaskHeaderGetPayload<{ include: typeof taskInclude }>;

export function taskVisibilityWhere(user: SessionUser): Prisma.TaskHeaderWhereInput {
  if (canViewAllTasks(user)) return { deletedAt: null };
  return {
    deletedAt: null,
    OR: [
      { reporterId: user.id },
      { assigneeId: user.id },
      { collaborators: { some: { userId: user.id } } },
    ],
  };
}

export function isTaskParticipant(
  user: SessionUser,
  task: { reporterId: string; assigneeId: string | null; collaborators?: { userId: string }[] }
) {
  if (canViewAllTasks(user)) return true;
  if (task.reporterId === user.id) return true;
  if (task.assigneeId === user.id) return true;
  return task.collaborators?.some((c) => c.userId === user.id) ?? false;
}

export async function getTaskOrThrow(taskId: string): Promise<TaskWithRelations> {
  const task = await prisma.taskHeader.findFirst({
    where: { id: taskId, deletedAt: null },
    include: taskInclude,
  });
  if (!task) throw new NotFoundError("Task tidak ditemukan.");
  return task;
}

export async function assertTaskAccess(user: SessionUser, taskId: string) {
  const task = await getTaskOrThrow(taskId);
  if (!isTaskParticipant(user, task)) {
    throw new ForbiddenError("Anda tidak memiliki akses ke task ini.");
  }
  return task;
}

export function participantIds(task: {
  reporterId: string;
  assigneeId: string | null;
  collaborators?: { userId: string }[];
  assignees?: { userId: string; isActive?: boolean }[];
}) {
  const ids = new Set<string>([task.reporterId]);
  if (task.assigneeId) ids.add(task.assigneeId);
  task.collaborators?.forEach((c) => ids.add(c.userId));
  task.assignees?.forEach((a) => ids.add(a.userId));
  return [...ids];
}

export async function getParticipantIds(taskId: string) {
  const task = await prisma.taskHeader.findUnique({
    where: { id: taskId },
    select: {
      reporterId: true,
      assigneeId: true,
      collaborators: { select: { userId: true } },
      assignees: { where: { isActive: true }, select: { userId: true } },
    },
  });
  if (!task) return [];
  return participantIds(task);
}

export async function canJoinTaskRoom(userId: string, taskId: string) {
  const task = await prisma.taskHeader.findFirst({
    where: { id: taskId, deletedAt: null },
    select: {
      reporterId: true,
      assigneeId: true,
      collaborators: { where: { userId }, select: { userId: true } },
    },
  });
  if (!task) return false;
  if (task.reporterId === userId || task.assigneeId === userId) return true;
  if (task.collaborators.length > 0) return true;

  // Global task readers (admins / managers) may join any room.
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      role: {
        select: {
          rolePermissions: {
            where: { permission: { key: "task.read.all" } },
            select: { permissionId: true },
          },
        },
      },
    },
  });
  return (user?.role.rolePermissions.length ?? 0) > 0;
}

export type TaskForAccess = Pick<TaskHeader, "id" | "reporterId" | "assigneeId"> & {
  collaborators?: { userId: string }[];
};
