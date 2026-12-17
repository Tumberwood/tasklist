import { type Prisma, type TaskPriority, type TaskStatus } from "@prisma/client";
import prisma from "@/lib/prisma";
import { assertPermission, canViewAllTasks } from "@/lib/auth/guard";
import { AppError, ForbiddenError, NotFoundError } from "@/lib/errors";
import { emitToTask, emitToUsers } from "@/lib/realtime";
import { slugify } from "@/lib/utils";
import { logTaskActivity } from "@/modules/activity/service";
import { notifyUsers, pushNotifications } from "@/modules/notifications/service";
import { enqueueWebhookEvent } from "@/modules/webhooks/service";
import type { SessionUser } from "@/types/auth";
import type { CreateTaskInput, UpdateTaskInput } from "./schema";
import {
  getTaskOrThrow,
  isTaskParticipant,
  participantIds,
  taskInclude,
  taskVisibilityWhere,
  type TaskWithRelations,
} from "./access";
import { nextTransactionNumber } from "./number";

const userSelect = {
  id: true,
  name: true,
  username: true,
  email: true,
  avatarPath: true,
  jobTitle: true,
} satisfies Prisma.UserSelect;

export type SerializedTask = ReturnType<typeof serializeTask>;

export function serializeTask(task: TaskWithRelations) {
  return {
    id: task.id,
    transactionNumber: task.transactionNumber,
    title: task.title,
    description: task.description,
    priority: task.priority,
    status: task.status,
    startDate: task.startDate,
    deadline: task.deadline,
    completedAt: task.completedAt,
    createdAt: task.createdAt,
    updatedAt: task.updatedAt,
    lastActivityAt: task.lastActivityAt,
    category: task.category
      ? { id: task.category.id, name: task.category.name, color: task.category.color }
      : null,
    department: task.department
      ? { id: task.department.id, name: task.department.name, code: task.department.code }
      : null,
    reporter: task.reporter,
    assignee: task.assignee,
    collaborators: task.collaborators.map((c) => c.user),
    tags: task.tagRelations.map((r) => ({ id: r.tag.id, name: r.tag.name, color: r.tag.color })),
    messageCount: task._count.messages,
    lastMessage: (task as TaskWithRelations & { lastMessage?: unknown }).lastMessage ?? null,
    unreadCount: (task as TaskWithRelations & { unreadCount?: number }).unreadCount ?? 0,
  };
}

export async function listTasks(
  user: SessionUser,
  query: {
    q?: string;
    status?: string;
    priority?: string;
    categoryId?: string;
    departmentId?: string;
    assigneeId?: string;
    reporterId?: string;
    scope?: "all" | "mine" | "assigned" | "collaborating";
    overdue?: "true" | "false";
    sort?: "newest" | "oldest" | "priority" | "deadline" | "updated";
    page: number;
    pageSize: number;
  }
) {
  const visibility = taskVisibilityWhere(user);
  const conditions: Prisma.TaskHeaderWhereInput[] = [visibility];

  if (query.q) {
    conditions.push({
      OR: [
        { title: { contains: query.q } },
        { transactionNumber: { contains: query.q } },
        { description: { contains: query.q } },
      ],
    });
  }
  if (query.status) {
    const statuses = query.status.split(",").filter(Boolean) as TaskStatus[];
    if (statuses.length) conditions.push({ status: { in: statuses } });
  }
  if (query.priority) {
    const priorities = query.priority.split(",").filter(Boolean) as TaskPriority[];
    if (priorities.length) conditions.push({ priority: { in: priorities } });
  }
  if (query.categoryId) conditions.push({ categoryId: query.categoryId });
  if (query.departmentId) conditions.push({ departmentId: query.departmentId });
  if (query.assigneeId) conditions.push({ assigneeId: query.assigneeId });
  if (query.reporterId) conditions.push({ reporterId: query.reporterId });

  if (query.scope === "mine") {
    conditions.push({ OR: [{ reporterId: user.id }, { assigneeId: user.id }] });
  } else if (query.scope === "assigned") {
    conditions.push({ assigneeId: user.id });
  } else if (query.scope === "collaborating") {
    conditions.push({ collaborators: { some: { userId: user.id } } });
  }

  if (query.overdue === "true") {
    conditions.push({
      deadline: { lt: new Date() },
      status: { notIn: ["COMPLETED", "CANCELLED"] },
    });
  }

  const orderBy: Prisma.TaskHeaderOrderByWithRelationInput[] =
    query.sort === "oldest"
      ? [{ createdAt: "asc" }]
      : query.sort === "priority"
        ? [{ priority: "desc" }, { deadline: "asc" }]
        : query.sort === "deadline"
          ? [{ deadline: "asc" }]
          : query.sort === "updated"
            ? [{ lastActivityAt: "desc" }]
            : [{ createdAt: "desc" }];

  const where: Prisma.TaskHeaderWhereInput = { AND: conditions };

  const [total, items] = await Promise.all([
    prisma.taskHeader.count({ where }),
    prisma.taskHeader.findMany({
      where,
      include: taskInclude,
      orderBy,
      skip: (query.page - 1) * query.pageSize,
      take: query.pageSize,
    }),
  ]);

  const taskIds = items.map((t) => t.id);
  const [lastMessages, unreadGroups] = taskIds.length
    ? await Promise.all([
        Promise.all(
          taskIds.map((taskId) =>
            prisma.taskMessage.findFirst({
              where: { taskId, isDeleted: false },
              orderBy: { createdAt: "desc" },
              select: {
                taskId: true,
                body: true,
                type: true,
                createdAt: true,
                sender: { select: { id: true, name: true } },
                attachments: { select: { id: true }, take: 1 },
              },
            })
          )
        ),
        prisma.taskMessage.groupBy({
          by: ["taskId"],
          where: {
            taskId: { in: taskIds },
            isDeleted: false,
            senderId: { not: user.id },
            NOT: { reads: { some: { userId: user.id, readAt: { not: null } } } },
          },
          _count: { _all: true },
        }),
      ])
    : [[], []];

  const lastByTask = new Map(
    lastMessages
      .filter((m): m is NonNullable<typeof m> => Boolean(m))
      .map((m) => [
        m.taskId,
        {
          body: m.body,
          type: m.type,
          createdAt: m.createdAt,
          sender: m.sender ? { id: m.sender.id, name: m.sender.name } : null,
          hasAttachment: m.attachments.length > 0,
        },
      ])
  );
  const unreadByTask = new Map(unreadGroups.map((g) => [g.taskId, g._count._all]));

  return {
    items: items.map((task) =>
      serializeTask({
        ...(task as TaskWithRelations),
        lastMessage: lastByTask.get(task.id) ?? null,
        unreadCount: unreadByTask.get(task.id) ?? 0,
      } as TaskWithRelations & { lastMessage: unknown; unreadCount: number })
    ),
    total,
    page: query.page,
    pageSize: query.pageSize,
    totalPages: Math.max(1, Math.ceil(total / query.pageSize)),
  };
}

export async function getTaskDetail(user: SessionUser, taskId: string) {
  const task = await getTaskOrThrow(taskId);
  if (!isTaskParticipant(user, task)) {
    throw new ForbiddenError("Anda tidak memiliki akses ke task ini.");
  }

  const activities = await prisma.taskActivityLog.findMany({
    where: { taskId },
    include: { actor: { select: userSelect } },
    orderBy: { createdAt: "desc" },
    take: 100,
  });

  const assignmentHistory = await prisma.taskAssignee.findMany({
    where: { taskId },
    include: {
      user: { select: { id: true, name: true, username: true, avatarPath: true } },
      assignedBy: { select: { id: true, name: true, username: true } },
    },
    orderBy: { assignedAt: "desc" },
    take: 20,
  });

  return {
    ...serializeTask(task),
    activities,
    assignmentHistory,
    permissions: {
      canManage: canViewAllTasks(user) || task.reporterId === user.id,
    },
  };
}

function nullable(value: string | null | undefined) {
  return value === "" ? null : (value ?? null);
}

async function validateReferences(input: {
  categoryId?: string | null;
  departmentId?: string | null;
  assigneeId?: string | null;
  collaboratorIds?: string[];
}) {
  if (input.categoryId) {
    const exists = await prisma.taskCategory.findFirst({
      where: { id: input.categoryId, isActive: true },
      select: { id: true },
    });
    if (!exists) throw new AppError("Kategori tidak ditemukan.", 422, "INVALID_CATEGORY");
  }
  if (input.departmentId) {
    const exists = await prisma.department.findFirst({
      where: { id: input.departmentId, isActive: true },
      select: { id: true },
    });
    if (!exists) throw new AppError("Departemen tidak ditemukan.", 422, "INVALID_DEPARTMENT");
  }
  const userIds = [input.assigneeId, ...(input.collaboratorIds ?? [])].filter(Boolean) as string[];
  if (userIds.length) {
    const users = await prisma.user.findMany({
      where: { id: { in: userIds }, status: "ACTIVE", deletedAt: null },
      select: { id: true },
    });
    if (users.length !== new Set(userIds).size) {
      throw new AppError("User yang dipilih tidak valid atau tidak aktif.", 422, "INVALID_USER");
    }
  }
}

export async function createTask(user: SessionUser, input: CreateTaskInput) {
  assertPermission(user, "task.create");
  if (input.assigneeId && input.assigneeId === user.id) {
    throw new AppError("Anda tidak bisa membuat/assign task untuk diri sendiri. Pilih assignee lain.", 422, "SELF_ASSIGN_NOT_ALLOWED");
  }
  await validateReferences(input);

  const participants = new Set<string>([user.id]);
  if (input.assigneeId) participants.add(input.assigneeId);
  input.collaboratorIds?.forEach((id) => participants.add(id));

  const result = await prisma.$transaction(async (tx) => {
    const transactionNumber = await nextTransactionNumber(tx);

    const task = await tx.taskHeader.create({
      data: {
        transactionNumber,
        title: input.title,
        description: input.description ?? null,
        categoryId: nullable(input.categoryId),
        departmentId: nullable(input.departmentId),
        reporterId: user.id,
        assigneeId: nullable(input.assigneeId),
        priority: input.priority,
        status: input.assigneeId ? "ASSIGNED" : "OPEN",
        startDate: input.startDate ?? null,
        deadline: input.deadline ?? null,
        tagRelations: input.tags?.length
          ? {
              create: await Promise.all(
                [...new Set(input.tags)].map(async (name) => {
                  const tag = await tx.taskTag.upsert({
                    where: { name },
                    create: { name, color: "#6366f1" },
                    update: {},
                  });
                  return { tagId: tag.id };
                })
              ),
            }
          : undefined,
        collaborators: input.collaboratorIds?.length
          ? {
              create: [...new Set(input.collaboratorIds)].map((userId) => ({
                userId,
                addedById: user.id,
              })),
            }
          : undefined,
        assignees: input.assigneeId
          ? { create: { userId: input.assigneeId, assignedById: user.id } }
          : undefined,
      },
      include: taskInclude,
    });

    await tx.taskActivityLog.create({
      data: {
        taskId: task.id,
        actorId: user.id,
        action: "task.created",
        newValue: task.title,
      },
    });

    if (input.assigneeId) {
      await tx.taskActivityLog.create({
        data: {
          taskId: task.id,
          actorId: user.id,
          action: "task.assigned",
          field: "assignee",
          newValue: input.assigneeId,
        },
      });
    }

    const notifications = await notifyUsers(tx, {
      userIds: [...participants],
      actorId: user.id,
      type: input.assigneeId ? "TASK_ASSIGNED" : "TASK_CREATED",
      title: input.assigneeId ? `${user.name} menugaskan Anda task baru` : `Task baru: ${task.title}`,
      body: `${task.transactionNumber} · ${task.title}`,
      taskId: task.id,
      link: `/tasks/${task.id}`,
    });

    return { task, notifications };
  });

  const serialized = serializeTask(result.task);
  pushNotifications(result.notifications);

  const roomPayload = { task: serialized };
  emitToTask(result.task.id, "task:created", roomPayload);
  emitToUsers([...participants], "task:updated", roomPayload);

  void enqueueWebhookEvent("task.created", serialized as unknown as Record<string, unknown>);
  if (input.assigneeId) {
    void enqueueWebhookEvent("task.assigned", {
      task: serialized,
      assigneeId: input.assigneeId,
      assignedById: user.id,
    });
  }

  return serialized;
}

export async function updateTask(user: SessionUser, taskId: string, input: UpdateTaskInput) {
  const task = await getTaskOrThrow(taskId);
  if (!isTaskParticipant(user, task)) throw new ForbiddenError("Anda tidak memiliki akses ke task ini.");
  assertPermission(user, "task.update");

  await validateReferences({
    categoryId: input.categoryId === undefined ? undefined : input.categoryId,
    departmentId: input.departmentId === undefined ? undefined : input.departmentId,
    assigneeId: input.assigneeId === undefined ? undefined : input.assigneeId,
  });

  if (input.assigneeId !== undefined && input.assigneeId !== task.assigneeId) {
    return updateTaskWithAssignee(user, task, input);
  }

  const changes: { field: string; oldValue: string | null; newValue: string | null }[] = [];
  if (input.title !== undefined && input.title !== task.title) {
    changes.push({ field: "title", oldValue: task.title, newValue: input.title });
  }
  if (input.description !== undefined && (input.description ?? null) !== task.description) {
    changes.push({ field: "description", oldValue: null, newValue: null });
  }
  if (input.categoryId !== undefined && nullable(input.categoryId) !== task.categoryId) {
    changes.push({ field: "category", oldValue: task.category?.name ?? null, newValue: input.categoryId ?? null });
  }
  if (input.departmentId !== undefined && nullable(input.departmentId) !== task.departmentId) {
    changes.push({ field: "department", oldValue: task.department?.name ?? null, newValue: input.departmentId ?? null });
  }
  if (input.priority !== undefined && input.priority !== task.priority) {
    changes.push({ field: "priority", oldValue: task.priority, newValue: input.priority });
  }
  if (input.deadline !== undefined) {
    const oldDeadline = task.deadline?.toISOString() ?? null;
    const newDeadline = input.deadline ? new Date(input.deadline).toISOString() : null;
    if (oldDeadline !== newDeadline) {
      changes.push({ field: "deadline", oldValue: oldDeadline, newValue: newDeadline });
    }
  }
  if (input.startDate !== undefined) {
    const oldStart = task.startDate?.toISOString() ?? null;
    const newStart = input.startDate ? new Date(input.startDate).toISOString() : null;
    if (oldStart !== newStart) {
      changes.push({ field: "startDate", oldValue: oldStart, newValue: newStart });
    }
  }
  if (input.status !== undefined && input.status !== task.status) {
    return changeTaskStatus(user, task, input.status, undefined, input);
  }

  const data: Prisma.TaskHeaderUpdateInput = {
    lastActivityAt: new Date(),
  };
  if (input.title !== undefined) data.title = input.title;
  if (input.description !== undefined) data.description = input.description ?? null;
  if (input.categoryId !== undefined) data.category = nullable(input.categoryId) ? { connect: { id: input.categoryId! } } : { disconnect: true };
  if (input.departmentId !== undefined) data.department = nullable(input.departmentId) ? { connect: { id: input.departmentId! } } : { disconnect: true };
  if (input.priority !== undefined) data.priority = input.priority;
  if (input.deadline !== undefined) data.deadline = input.deadline ?? null;
  if (input.startDate !== undefined) data.startDate = input.startDate ?? null;

  if (input.tags) {
    data.tagRelations = {
      deleteMany: {},
      create: await Promise.all(
        [...new Set(input.tags)].map(async (name) => {
          const tag = await prisma.taskTag.upsert({
            where: { name },
            create: { name, color: "#6366f1" },
            update: {},
          });
          return { tagId: tag.id };
        })
      ),
    };
  }

  const updated = await prisma.$transaction(async (tx) => {
    const result = await tx.taskHeader.update({ where: { id: taskId }, data, include: taskInclude });
    for (const change of changes) {
      await logTaskActivity(tx, {
        taskId,
        actorId: user.id,
        action:
          change.field === "priority"
            ? "task.priority_changed"
            : change.field === "deadline"
              ? "task.deadline_changed"
              : "task.updated",
        field: change.field,
        oldValue: change.oldValue,
        newValue: change.newValue,
      });
    }
    if (input.tags) {
      await logTaskActivity(tx, {
        taskId,
        actorId: user.id,
        action: "task.tags_updated",
        newValue: input.tags.join(", "),
      });
    }

    const notifications = await notifyUsers(tx, {
      userIds: participantIds(result),
      actorId: user.id,
      type: "SYSTEM",
      title: `${user.name} memperbarui task`,
      body: `${result.transactionNumber} · ${result.title}`,
      taskId,
      link: `/tasks/${taskId}`,
    });
    return { result, notifications };
  });

  const serialized = serializeTask(updated.result);
  pushNotifications(updated.notifications);
  emitToTask(taskId, "task:updated", { task: serialized });
  emitToUsers(participantIds(task), "task:updated", { task: serialized });
  void enqueueWebhookEvent("task.updated", serialized as unknown as Record<string, unknown>);
  return serialized;
}

async function updateTaskWithAssignee(
  user: SessionUser,
  task: TaskWithRelations,
  input: UpdateTaskInput
) {
  assertPermission(user, "task.assign");
  const { assigneeId, status, ...rest } = input;
  if (assigneeId && assigneeId === user.id) {
    throw new AppError("Anda tidak bisa assign task ke diri sendiri. Pilih assignee lain.", 422, "SELF_ASSIGN_NOT_ALLOWED");
  }
  const collaboratorIds = task.collaborators.map((c) => c.userId);
  void collaboratorIds;

  const result = await prisma.$transaction(async (tx) => {
    if (task.assigneeId) {
      await tx.taskAssignee.updateMany({
        where: { taskId: task.id, userId: task.assigneeId, isActive: true },
        data: { isActive: false, unassignedAt: new Date() },
      });
    }
    if (assigneeId) {
      await tx.taskAssignee.updateMany({
        where: { taskId: task.id, userId: assigneeId, isActive: false },
        data: { isActive: true, unassignedAt: null },
      });
      const active = await tx.taskAssignee.findFirst({
        where: { taskId: task.id, userId: assigneeId, isActive: true },
      });
      if (!active) {
        await tx.taskAssignee.create({
          data: { taskId: task.id, userId: assigneeId, assignedById: user.id },
        });
      }
    }

    const data: Prisma.TaskHeaderUpdateInput = {
      lastActivityAt: new Date(),
      ...(rest.title !== undefined ? { title: rest.title } : {}),
      ...(rest.description !== undefined ? { description: rest.description ?? null } : {}),
      ...(rest.priority !== undefined ? { priority: rest.priority } : {}),
      ...(rest.deadline !== undefined ? { deadline: rest.deadline ?? null } : {}),
      ...(rest.startDate !== undefined ? { startDate: rest.startDate ?? null } : {}),
      ...(rest.categoryId !== undefined
        ? { category: rest.categoryId ? { connect: { id: rest.categoryId } } : { disconnect: true } }
        : {}),
      ...(rest.departmentId !== undefined
        ? { department: rest.departmentId ? { connect: { id: rest.departmentId } } : { disconnect: true } }
        : {}),
      ...(assigneeId !== undefined
        ? { assignee: assigneeId ? { connect: { id: assigneeId } } : { disconnect: true } }
        : {}),
      ...(assigneeId && task.status === "OPEN" && status === undefined
        ? { status: "ASSIGNED" as TaskStatus }
        : {}),
      ...(status !== undefined ? { status } : {}),
    };

    const updated = await tx.taskHeader.update({
      where: { id: task.id },
      data,
      include: taskInclude,
    });

    await logTaskActivity(tx, {
      taskId: task.id,
      actorId: user.id,
      action: assigneeId ? "task.reassigned" : "task.unassigned",
      field: "assignee",
      oldValue: task.assigneeId,
      newValue: assigneeId ?? null,
    });

    if (rest.tags) {
      await tx.taskTagRelation.deleteMany({ where: { taskId: task.id } });
      for (const name of [...new Set(rest.tags)]) {
        const tag = await tx.taskTag.upsert({
          where: { name },
          create: { name, color: "#6366f1" },
          update: {},
        });
        await tx.taskTagRelation.create({ data: { taskId: task.id, tagId: tag.id } });
      }
    }

    const notifications = await notifyUsers(tx, {
      userIds: [...participantIds(updated), ...(task.assigneeId ? [task.assigneeId] : [])],
      actorId: user.id,
      type: "TASK_ASSIGNED",
      title: assigneeId ? `${user.name} menugaskan task kepada Anda` : `${user.name} melepas assignee task`,
      body: `${updated.transactionNumber} · ${updated.title}`,
      taskId: task.id,
      link: `/tasks/${task.id}`,
    });

    return { updated, notifications };
  });

  const serialized = serializeTask(result.updated);
  pushNotifications(result.notifications);
  emitToTask(task.id, "task:updated", { task: serialized });
  emitToUsers(participantIds(result.updated), "task:updated", { task: serialized });
  void enqueueWebhookEvent("task.assigned", {
    task: serialized,
    assigneeId: assigneeId ?? null,
    assignedById: user.id,
  });
  return serialized;
}

export async function changeTaskStatus(
  user: SessionUser,
  taskOrId: TaskWithRelations | string,
  status: TaskStatus,
  note?: string,
  extra?: UpdateTaskInput
) {
  const task = typeof taskOrId === "string" ? await getTaskOrThrow(taskOrId) : taskOrId;
  if (!isTaskParticipant(user, task)) throw new ForbiddenError("Anda tidak memiliki akses ke task ini.");
  assertPermission(user, "task.update");

  const completing = status === "COMPLETED" && task.status !== "COMPLETED";
  const reopening = task.status === "COMPLETED" && status !== "COMPLETED";
  if (completing) assertPermission(user, "task.complete");
  if (reopening) assertPermission(user, "task.reopen");

  const result = await prisma.$transaction(async (tx) => {
    const updated = await tx.taskHeader.update({
      where: { id: task.id },
      data: {
        status,
        completedAt: status === "COMPLETED" ? new Date() : null,
        lastActivityAt: new Date(),
        ...(extra?.title !== undefined ? { title: extra.title } : {}),
        ...(extra?.description !== undefined ? { description: extra.description ?? null } : {}),
        ...(extra?.priority !== undefined ? { priority: extra.priority } : {}),
        ...(extra?.deadline !== undefined ? { deadline: extra.deadline ?? null } : {}),
        ...(extra?.startDate !== undefined ? { startDate: extra.startDate ?? null } : {}),
        ...(extra?.categoryId !== undefined
          ? { category: extra.categoryId ? { connect: { id: extra.categoryId } } : { disconnect: true } }
          : {}),
        ...(extra?.departmentId !== undefined
          ? { department: extra.departmentId ? { connect: { id: extra.departmentId } } : { disconnect: true } }
          : {}),
      },
      include: taskInclude,
    });

    await logTaskActivity(tx, {
      taskId: task.id,
      actorId: user.id,
      action:
        status === "COMPLETED"
          ? "task.completed"
          : status === "CANCELLED"
            ? "task.cancelled"
            : "task.status_changed",
      field: "status",
      oldValue: task.status,
      newValue: status,
      meta: note ? { note } : undefined,
    });

    const notifications = await notifyUsers(tx, {
      userIds: participantIds(updated),
      actorId: user.id,
      type:
        status === "COMPLETED"
          ? "TASK_COMPLETED"
          : status === "REVISION"
            ? "REVISION"
            : "STATUS_CHANGED",
      title:
        status === "COMPLETED"
          ? `Task selesai: ${updated.title}`
          : `${user.name} mengubah status task`,
      body: `${updated.transactionNumber} · ${task.status} → ${status}`,
      taskId: task.id,
      link: `/tasks/${task.id}`,
    });

    return { updated, notifications };
  });

  const serialized = serializeTask(result.updated);
  pushNotifications(result.notifications);
  emitToTask(task.id, "task:updated", { task: serialized });
  emitToUsers(participantIds(result.updated), "task:updated", { task: serialized });
  void enqueueWebhookEvent("task.status_changed", {
    task: serialized,
    from: task.status,
    to: status,
    note: note ?? null,
    actorId: user.id,
  });
  if (status === "COMPLETED") {
    void enqueueWebhookEvent("task.completed", { task: serialized, actorId: user.id });
  }
  return serialized;
}

export async function assignTask(
  user: SessionUser,
  taskId: string,
  assigneeId: string | null,
  note?: string
) {
  const task = await getTaskOrThrow(taskId);
  if (!isTaskParticipant(user, task)) throw new ForbiddenError("Anda tidak memiliki akses ke task ini.");
  assertPermission(user, "task.assign");

  if (assigneeId && assigneeId === user.id) {
    throw new AppError("Anda tidak bisa assign task ke diri sendiri. Pilih assignee lain.", 422, "SELF_ASSIGN_NOT_ALLOWED");
  }
  if (assigneeId) {
    const target = await prisma.user.findFirst({
      where: { id: assigneeId, status: "ACTIVE", deletedAt: null },
      select: { id: true, name: true },
    });
    if (!target) throw new AppError("Assignee tidak valid atau tidak aktif.", 422, "INVALID_USER");
  }

  const result = await prisma.$transaction(async (tx) => {
    if (task.assigneeId) {
      await tx.taskAssignee.updateMany({
        where: { taskId, userId: task.assigneeId, isActive: true },
        data: { isActive: false, unassignedAt: new Date() },
      });
    }
    if (assigneeId) {
      const reactivate = await tx.taskAssignee.updateMany({
        where: { taskId, userId: assigneeId, isActive: false },
        data: { isActive: true, unassignedAt: null },
      });
      if (reactivate.count === 0) {
        await tx.taskAssignee.create({
          data: { taskId, userId: assigneeId, assignedById: user.id, note: note ?? null },
        });
      }
    }

    const updated = await tx.taskHeader.update({
      where: { id: taskId },
      data: {
        assignee: assigneeId ? { connect: { id: assigneeId } } : { disconnect: true },
        status: assigneeId && task.status === "OPEN" ? "ASSIGNED" : task.status,
        lastActivityAt: new Date(),
      },
      include: taskInclude,
    });

    await logTaskActivity(tx, {
      taskId,
      actorId: user.id,
      action: assigneeId ? (task.assigneeId ? "task.reassigned" : "task.assigned") : "task.unassigned",
      field: "assignee",
      oldValue: task.assignee?.name ?? null,
      newValue: assigneeId ? updated.assignee?.name ?? assigneeId : null,
      meta: note ? { note } : undefined,
    });

    const notifications = await notifyUsers(tx, {
      userIds: [assigneeId ?? "", ...participantIds(updated)].filter(Boolean),
      actorId: user.id,
      type: "TASK_ASSIGNED",
      title: assigneeId
        ? `${user.name} menugaskan task kepada Anda`
        : `${user.name} melepas assignee task`,
      body: `${updated.transactionNumber} · ${updated.title}`,
      taskId,
      link: `/tasks/${taskId}`,
    });

    return { updated, notifications };
  });

  const serialized = serializeTask(result.updated);
  pushNotifications(result.notifications);
  emitToTask(taskId, "task:updated", { task: serialized });
  emitToUsers(participantIds(result.updated), "task:updated", { task: serialized });
  void enqueueWebhookEvent("task.assigned", { task: serialized, assigneeId, actorId: user.id });
  return serialized;
}

export async function addCollaborator(user: SessionUser, taskId: string, collaboratorId: string) {
  const task = await getTaskOrThrow(taskId);
  if (!isTaskParticipant(user, task)) throw new ForbiddenError("Anda tidak memiliki akses ke task ini.");
  assertPermission(user, "task.update");

  const target = await prisma.user.findFirst({
    where: { id: collaboratorId, status: "ACTIVE", deletedAt: null },
    select: { id: true, name: true },
  });
  if (!target) throw new AppError("User tidak valid atau tidak aktif.", 422, "INVALID_USER");
  if (task.collaborators.some((c) => c.userId === collaboratorId)) {
    throw new AppError("User sudah menjadi collaborator.", 409, "ALREADY_COLLABORATOR");
  }

  const result = await prisma.$transaction(async (tx) => {
    await tx.taskCollaborator.create({ data: { taskId, userId: collaboratorId, addedById: user.id } });
    await logTaskActivity(tx, {
      taskId,
      actorId: user.id,
      action: "task.collaborator_added",
      field: "collaborator",
      newValue: target.name,
    });

    const updated = await tx.taskHeader.update({
      where: { id: taskId },
      data: { lastActivityAt: new Date() },
      include: taskInclude,
    });

    const notifications = await notifyUsers(tx, {
      userIds: [collaboratorId],
      actorId: user.id,
      type: "SYSTEM",
      title: `${user.name} menambahkan Anda sebagai collaborator`,
      body: `${updated.transactionNumber} · ${updated.title}`,
      taskId,
      link: `/tasks/${taskId}`,
    });

    return { updated, notifications };
  });

  const serialized = serializeTask(result.updated);
  pushNotifications(result.notifications);
  emitToTask(taskId, "task:updated", { task: serialized });
  await syncRoomMembership(taskId, participantIds(result.updated));
  return serialized;
}

export async function removeCollaborator(user: SessionUser, taskId: string, collaboratorId: string) {
  const task = await getTaskOrThrow(taskId);
  if (!isTaskParticipant(user, task)) throw new ForbiddenError("Anda tidak memiliki akses ke task ini.");
  assertPermission(user, "task.update");

  const existing = task.collaborators.find((c) => c.userId === collaboratorId);
  if (!existing) throw new NotFoundError("Collaborator tidak ditemukan.");

  const updated = await prisma.$transaction(async (tx) => {
    await tx.taskCollaborator.delete({
      where: { taskId_userId: { taskId, userId: collaboratorId } },
    });
    await logTaskActivity(tx, {
      taskId,
      actorId: user.id,
      action: "task.collaborator_removed",
      field: "collaborator",
      oldValue: existing.user.name,
    });
    return tx.taskHeader.update({
      where: { id: taskId },
      data: { lastActivityAt: new Date() },
      include: taskInclude,
    });
  });

  const serialized = serializeTask(updated);
  emitToTask(taskId, "task:updated", { task: serialized });
  await syncRoomMembership(taskId, participantIds(updated));
  return serialized;
}

async function syncRoomMembership(taskId: string, userIds: string[]) {
  const { getIO, taskRoom, userRoom } = await import("@/lib/realtime");
  const io = getIO();
  if (!io) return;
  const sockets = await io.fetchSockets();
  const allowed = new Set(userIds);
  for (const socket of sockets) {
    if (socket.rooms.has(taskRoom(taskId)) && !allowed.has(socket.data.userId)) {
      socket.leave(taskRoom(taskId));
      socket.emit("room:revoked", { taskId });
    }
    if (!allowed.has(socket.data.userId)) continue;
    if (socket.rooms.has(userRoom(socket.data.userId))) {
      // ensure permission changes are reflected on next join
    }
  }
}

export async function deleteTask(user: SessionUser, taskId: string) {
  const task = await getTaskOrThrow(taskId);
  assertPermission(user, "task.delete");

  await prisma.$transaction(async (tx) => {
    await tx.taskHeader.update({
      where: { id: taskId },
      data: { deletedAt: new Date() },
    });
    await logTaskActivity(tx, {
      taskId,
      actorId: user.id,
      action: "task.deleted",
      oldValue: task.title,
    });
  });

  emitToTask(taskId, "task:deleted", { taskId });
  for (const id of participantIds(task)) {
    emitToUsers([id], "task:deleted", { taskId });
  }
  void enqueueWebhookEvent("task.updated", { taskId, deleted: true, actorId: user.id });
  return { id: taskId };
}

export async function getTaskTags(taskId: string) {
  return prisma.taskTag.findMany({
    where: { relations: { some: { taskId } } },
    orderBy: { name: "asc" },
  });
}

export async function makeUniqueTagName(name: string) {
  return slugify(name) || name;
}
