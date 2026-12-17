import type { Prisma } from "@prisma/client";

type Tx = Prisma.TransactionClient | typeof import("@/lib/prisma").prisma;

export type ActivityInput = {
  taskId: string;
  actorId: string | null;
  action: string;
  field?: string | null;
  oldValue?: string | null;
  newValue?: string | null;
  meta?: Prisma.InputJsonValue;
};

export async function logTaskActivity(tx: Tx, input: ActivityInput) {
  return tx.taskActivityLog.create({
    data: {
      taskId: input.taskId,
      actorId: input.actorId,
      action: input.action,
      field: input.field ?? null,
      oldValue: input.oldValue ?? null,
      newValue: input.newValue ?? null,
      meta: input.meta,
    },
  });
}

export const ACTIVITY_LABELS: Record<string, string> = {
  "task.created": "membuat task",
  "task.updated": "memperbarui task",
  "task.assigned": "menugaskan task",
  "task.reassigned": "mengganti assignee",
  "task.unassigned": "melepas assignee",
  "task.status_changed": "mengubah status",
  "task.priority_changed": "mengubah prioritas",
  "task.deadline_changed": "mengubah deadline",
  "task.completed": "menyelesaikan task",
  "task.reopened": "membuka kembali task",
  "task.cancelled": "membatalkan task",
  "task.deleted": "menghapus task",
  "task.collaborator_added": "menambahkan collaborator",
  "task.collaborator_removed": "menghapus collaborator",
  "task.tags_updated": "memperbarui tag",
  "message.created": "mengirim pesan",
  "message.attachment": "mengirim attachment",
  "message.pinned": "menyematkan pesan",
  "message.unpinned": "melepas sematan pesan",
  "message.deleted": "menghapus pesan",
};

export function describeActivity(action: string, actorName: string | null) {
  const actor = actorName || "Sistem";
  const label = ACTIVITY_LABELS[action] || action.replace(/[._]/g, " ");
  return `${actor} ${label}`;
}
