import type { Prisma } from "@prisma/client";
import prisma from "@/lib/prisma";
import { NotFoundError } from "@/lib/errors";
import { TASK_STATUSES } from "@/lib/constants";
import { taskVisibilityWhere } from "@/modules/tasks/access";
import type { SessionUser } from "@/types/auth";
import type { UserPerformanceQuery } from "./schema";

function monthRange(month: string) {
  const [year, monthNumber] = month.split("-").map(Number);
  const start = new Date(year, monthNumber - 1, 1);
  const end = new Date(year, monthNumber, 1);
  const label = new Intl.DateTimeFormat("id-ID", {
    month: "long",
    year: "numeric",
  }).format(start);
  return { start, end, label };
}

export async function getUserPerformance(user: SessionUser, query: UserPerformanceQuery) {
  const target = await prisma.user.findFirst({
    where: { id: query.userId, deletedAt: null },
    select: {
      id: true,
      name: true,
      username: true,
      avatarPath: true,
      jobTitle: true,
      role: { select: { id: true, name: true } },
      department: { select: { id: true, name: true } },
    },
  });
  if (!target) throw new NotFoundError("User tidak ditemukan.");

  const { start, end, label } = monthRange(query.month);
  const scope: Prisma.TaskHeaderWhereInput = {
    AND: [
      taskVisibilityWhere(user),
      {
        assigneeId: query.userId,
        createdAt: { gte: start, lt: end },
      },
    ],
  };

  const [statusGroups, tasks, overdueOpen] = await Promise.all([
    prisma.taskHeader.groupBy({
      by: ["status"],
      where: scope,
      _count: { _all: true },
    }),
    prisma.taskHeader.findMany({
      where: scope,
      select: {
        id: true,
        transactionNumber: true,
        title: true,
        status: true,
        priority: true,
        createdAt: true,
        completedAt: true,
        deadline: true,
        category: { select: { id: true, name: true, color: true } },
        department: { select: { id: true, name: true } },
      },
      orderBy: { createdAt: "desc" },
    }),
    prisma.taskHeader.count({
      where: {
        ...scope,
        deadline: { lt: new Date() },
        status: { notIn: ["COMPLETED", "CANCELLED"] },
      },
    }),
  ]);

  const statusCounts: Record<string, number> = {};
  for (const group of statusGroups) statusCounts[group.status] = group._count._all;

  const assigned = tasks.length;
  const completed = statusCounts.COMPLETED ?? 0;
  const cancelled = statusCounts.CANCELLED ?? 0;
  const active = Math.max(0, assigned - cancelled);
  const notCompleted = Math.max(0, active - completed);
  const completionRate = active > 0 ? Math.round((completed / active) * 1000) / 10 : 0;

  return {
    target,
    period: {
      month: query.month,
      label,
      from: start.toISOString(),
      to: end.toISOString(),
    },
    summary: {
      assigned,
      completed,
      notCompleted,
      cancelled,
      active,
      completionRate,
      overdueOpen,
    },
    breakdown: TASK_STATUSES.map((status) => ({
      status,
      count: statusCounts[status] ?? 0,
      percentage: assigned > 0 ? Math.round(((statusCounts[status] ?? 0) / assigned) * 1000) / 10 : 0,
    })),
    tasks: tasks.map((task) => ({
      id: task.id,
      transactionNumber: task.transactionNumber,
      title: task.title,
      status: task.status,
      priority: task.priority,
      createdAt: task.createdAt.toISOString(),
      completedAt: task.completedAt?.toISOString() ?? null,
      deadline: task.deadline?.toISOString() ?? null,
      category: task.category,
      department: task.department,
    })),
  };
}
