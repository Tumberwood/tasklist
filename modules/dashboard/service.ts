import type { Prisma } from "@prisma/client";
import prisma from "@/lib/prisma";
import type { SessionUser } from "@/types/auth";
import { taskVisibilityWhere } from "@/modules/tasks/access";

const openStatuses = ["OPEN", "ASSIGNED", "IN_PROGRESS", "PENDING", "ON_REVIEW", "REVISION"] as const;

export async function getDashboardData(user: SessionUser) {
  const visibility = taskVisibilityWhere(user);
  const now = new Date();
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const trendStart = new Date(startOfToday.getTime() - 13 * 24 * 60 * 60 * 1000);

  const [
    statusGroups,
    total,
    overdue,
    myTasks,
    assigned,
    recentTasks,
    upcoming,
    priorityGroups,
    departments,
    activities,
    completedToday,
    trendTasks,
    teamGroups,
  ] = await Promise.all([
    prisma.taskHeader.groupBy({
      by: ["status"],
      where: visibility,
      _count: { _all: true },
    }),
    prisma.taskHeader.count({ where: visibility }),
    prisma.taskHeader.count({
      where: {
        ...visibility,
        deadline: { lt: now },
        status: { notIn: ["COMPLETED", "CANCELLED"] },
      },
    }),
    prisma.taskHeader.count({
      where: {
        ...visibility,
        status: { in: [...openStatuses] },
        OR: [{ reporterId: user.id }, { assigneeId: user.id }],
      },
    }),
    prisma.taskHeader.count({
      where: {
        ...visibility,
        assigneeId: user.id,
        status: { in: [...openStatuses] },
      },
    }),
    prisma.taskHeader.findMany({
      where: visibility,
      include: {
        category: { select: { name: true, color: true } },
        assignee: { select: { id: true, name: true, avatarPath: true } },
        department: { select: { name: true } },
      },
      orderBy: { lastActivityAt: "desc" },
      take: 6,
    }),
    prisma.taskHeader.findMany({
      where: {
        ...visibility,
        deadline: { gte: now },
        status: { notIn: ["COMPLETED", "CANCELLED"] },
      },
      orderBy: { deadline: "asc" },
      take: 6,
      select: {
        id: true,
        title: true,
        transactionNumber: true,
        deadline: true,
        priority: true,
        assignee: { select: { name: true, avatarPath: true } },
      },
    }),
    prisma.taskHeader.groupBy({
      by: ["priority"],
      where: { ...visibility, status: { in: [...openStatuses] } },
      _count: { _all: true },
    }),
    prisma.taskHeader.groupBy({
      by: ["departmentId"],
      where: visibility,
      _count: { _all: true },
    }),
    prisma.taskActivityLog.findMany({
      where: { task: visibility },
      include: {
        actor: { select: { id: true, name: true, avatarPath: true } },
        task: { select: { id: true, title: true, transactionNumber: true } },
      },
      orderBy: { createdAt: "desc" },
      take: 8,
    }),
    prisma.taskHeader.count({
      where: {
        ...visibility,
        completedAt: { gte: startOfToday },
      },
    }),
    prisma.taskHeader.findMany({
      where: {
        ...visibility,
        OR: [{ createdAt: { gte: trendStart } }, { completedAt: { gte: trendStart } }],
      },
      select: { createdAt: true, completedAt: true },
    }),
    prisma.taskHeader.groupBy({
      by: ["assigneeId"],
      where: {
        ...visibility,
        assigneeId: { not: null },
        status: { in: ["COMPLETED", "ON_REVIEW", "IN_PROGRESS"] },
      },
      _count: { _all: true },
      orderBy: { _count: { assigneeId: "desc" } },
      take: 6,
    }),
  ]);

  const statusCounts: Record<string, number> = {};
  for (const group of statusGroups) statusCounts[group.status] = group._count._all;

  const openCount =
    (statusCounts.OPEN ?? 0) +
    (statusCounts.ASSIGNED ?? 0) +
    (statusCounts.IN_PROGRESS ?? 0);
  const pending = statusCounts.PENDING ?? 0;
  const onReview = statusCounts.ON_REVIEW ?? 0;
  const completed = statusCounts.COMPLETED ?? 0;
  const inProgress = (statusCounts.IN_PROGRESS ?? 0) + (statusCounts.ASSIGNED ?? 0);

  const departmentIds = departments.map((d) => d.departmentId).filter(Boolean) as string[];
  const departmentRecords = departmentIds.length
    ? await prisma.department.findMany({
        where: { id: { in: departmentIds } },
        select: { id: true, name: true, code: true },
      })
    : [];
  const departmentMap = new Map(departmentRecords.map((d) => [d.id, d]));

  const teamUserIds = teamGroups.map((t) => t.assigneeId).filter(Boolean) as string[];
  const teamUsers = teamUserIds.length
    ? await prisma.user.findMany({
        where: { id: { in: teamUserIds } },
        select: { id: true, name: true, avatarPath: true },
      })
    : [];
  const teamMap = new Map(teamUsers.map((u) => [u.id, u]));

  const trend = Array.from({ length: 14 }).map((_, index) => {
    const day = new Date(trendStart.getTime() + index * 24 * 60 * 60 * 1000);
    const key = `${day.getFullYear()}-${String(day.getMonth() + 1).padStart(2, "0")}-${String(day.getDate()).padStart(2, "0")}`;
    const created = trendTasks.filter((t) => {
      const d = new Date(t.createdAt);
      return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}` === key;
    }).length;
    const completedOnDay = trendTasks.filter((t) => {
      if (!t.completedAt) return false;
      const d = new Date(t.completedAt);
      return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}` === key;
    }).length;
    return {
      date: day.toLocaleDateString("id-ID", { day: "2-digit", month: "short" }),
      created,
      completed: completedOnDay,
    };
  });

  return {
    stats: {
      total,
      open: openCount,
      inProgress,
      pending,
      onReview,
      completed,
      overdue,
      myTasks,
      assigned,
      completedToday,
    },
    statusCounts,
    priorityCounts: Object.fromEntries(priorityGroups.map((p) => [p.priority, p._count._all])),
    recentTasks,
    upcoming,
    activities,
    trend,
    departments: departments
      .map((group) => ({
        id: group.departmentId,
        name: group.departmentId ? departmentMap.get(group.departmentId)?.name ?? "Tanpa departemen" : "Tanpa departemen",
        code: group.departmentId ? departmentMap.get(group.departmentId)?.code ?? "" : "",
        count: group._count._all,
      }))
      .sort((a, b) => b.count - a.count),
    team: teamGroups
      .map((group) => ({
        id: group.assigneeId,
        name: group.assigneeId ? teamMap.get(group.assigneeId)?.name ?? "Unknown" : "Unassigned",
        avatarPath: group.assigneeId ? teamMap.get(group.assigneeId)?.avatarPath ?? null : null,
        count: group._count._all,
      }))
      .filter((t) => t.id),
  };
}

export async function getActivityFeed(
  user: SessionUser,
  query: { taskId?: string; action?: string; page: number; pageSize: number }
) {
  const visibility = taskVisibilityWhere(user);
  const where: Prisma.TaskActivityLogWhereInput = {
    task: query.taskId ? { id: query.taskId, deletedAt: null } : visibility,
  };
  if (query.action) where.action = query.action;

  const [items, total] = await Promise.all([
    prisma.taskActivityLog.findMany({
      where,
      include: {
        actor: { select: { id: true, name: true, avatarPath: true, jobTitle: true } },
        task: {
          select: {
            id: true,
            title: true,
            transactionNumber: true,
            status: true,
            priority: true,
          },
        },
      },
      orderBy: { createdAt: "desc" },
      skip: (query.page - 1) * query.pageSize,
      take: query.pageSize,
    }),
    prisma.taskActivityLog.count({ where }),
  ]);

  return {
    items,
    total,
    page: query.page,
    pageSize: query.pageSize,
    totalPages: Math.max(1, Math.ceil(total / query.pageSize)),
  };
}
