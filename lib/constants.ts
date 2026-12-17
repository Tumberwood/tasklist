/** Chat attachment limit enforced on both client and server. */
export const MAX_TASK_ATTACHMENT_BYTES = 2 * 1024 * 1024;

export const TASK_STATUSES = [
  "OPEN",
  "ASSIGNED",
  "IN_PROGRESS",
  "PENDING",
  "ON_REVIEW",
  "REVISION",
  "COMPLETED",
  "CANCELLED",
] as const;

export type TaskStatusValue = (typeof TASK_STATUSES)[number];

export const TASK_STATUS_META: Record<
  TaskStatusValue,
  { label: string; className: string; dot: string }
> = {
  OPEN: {
    label: "Open",
    className: "bg-slate-100 text-slate-700 border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700",
    dot: "bg-slate-500",
  },
  ASSIGNED: {
    label: "Assigned",
    className: "bg-sky-50 text-sky-700 border-sky-200 dark:bg-sky-950 dark:text-sky-300 dark:border-sky-800",
    dot: "bg-sky-500",
  },
  IN_PROGRESS: {
    label: "In Progress",
    className: "bg-indigo-50 text-indigo-700 border-indigo-200 dark:bg-indigo-950 dark:text-indigo-300 dark:border-indigo-800",
    dot: "bg-indigo-500",
  },
  PENDING: {
    label: "Pending",
    className: "bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950 dark:text-amber-300 dark:border-amber-800",
    dot: "bg-amber-500",
  },
  ON_REVIEW: {
    label: "On Review",
    className: "bg-violet-50 text-violet-700 border-violet-200 dark:bg-violet-950 dark:text-violet-300 dark:border-violet-800",
    dot: "bg-violet-500",
  },
  REVISION: {
    label: "Revision",
    className: "bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950 dark:text-rose-300 dark:border-rose-800",
    dot: "bg-rose-500",
  },
  COMPLETED: {
    label: "Completed",
    className: "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950 dark:text-emerald-300 dark:border-emerald-800",
    dot: "bg-emerald-500",
  },
  CANCELLED: {
    label: "Cancelled",
    className: "bg-zinc-100 text-zinc-500 border-zinc-200 dark:bg-zinc-800 dark:text-zinc-400 dark:border-zinc-700",
    dot: "bg-zinc-400",
  },
};

export const TASK_PRIORITIES = ["LOW", "NORMAL", "HIGH", "URGENT"] as const;
export type TaskPriorityValue = (typeof TASK_PRIORITIES)[number];

export const TASK_PRIORITY_META: Record<
  TaskPriorityValue,
  { label: string; className: string; bar: string; rank: number }
> = {
  LOW: {
    label: "Low",
    className: "bg-slate-100 text-slate-600 border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700",
    bar: "bg-slate-400",
    rank: 0,
  },
  NORMAL: {
    label: "Normal",
    className: "bg-sky-50 text-sky-700 border-sky-200 dark:bg-sky-950 dark:text-sky-300 dark:border-sky-800",
    bar: "bg-sky-500",
    rank: 1,
  },
  HIGH: {
    label: "High",
    className: "bg-orange-50 text-orange-700 border-orange-200 dark:bg-orange-950 dark:text-orange-300 dark:border-orange-800",
    bar: "bg-orange-500",
    rank: 2,
  },
  URGENT: {
    label: "Urgent",
    className: "bg-red-50 text-red-700 border-red-200 dark:bg-red-950 dark:text-red-300 dark:border-red-800",
    bar: "bg-red-500",
    rank: 3,
  },
};

export const USER_STATUS_META = {
  ACTIVE: { label: "Active", className: "bg-emerald-50 text-emerald-700 border-emerald-200" },
  INACTIVE: { label: "Inactive", className: "bg-slate-100 text-slate-600 border-slate-200" },
  SUSPENDED: { label: "Suspended", className: "bg-red-50 text-red-700 border-red-200" },
} as const;

export const ALLOWED_IMAGE_TYPES = [
  "image/png",
  "image/jpeg",
  "image/webp",
  "image/gif",
  "image/avif",
];

export const ALLOWED_DOCUMENT_TYPES = [
  "application/pdf",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "application/vnd.ms-excel",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  "application/vnd.ms-powerpoint",
  "application/vnd.openxmlformats-officedocument.presentationml.presentation",
  "application/zip",
  "application/x-zip-compressed",
  "text/plain",
  "text/csv",
  "application/json",
  "application/octet-stream",
];

export const WEBHOOK_EVENTS = [
  "task.created",
  "task.updated",
  "task.assigned",
  "task.status_changed",
  "task.completed",
  "message.created",
  "attachment.uploaded",
] as const;

export const NOTIFICATION_TYPE_META = {
  TASK_CREATED: { label: "Task baru", tone: "text-sky-600" },
  TASK_ASSIGNED: { label: "Penugasan", tone: "text-indigo-600" },
  MESSAGE: { label: "Pesan baru", tone: "text-emerald-600" },
  MENTION: { label: "Mention", tone: "text-violet-600" },
  STATUS_CHANGED: { label: "Perubahan status", tone: "text-amber-600" },
  DEADLINE: { label: "Deadline", tone: "text-orange-600" },
  TASK_COMPLETED: { label: "Selesai", tone: "text-emerald-600" },
  REVISION: { label: "Revisi", tone: "text-rose-600" },
  SYSTEM: { label: "Sistem", tone: "text-slate-600" },
} as const;

export const DATE_FORMAT = "dd MMM yyyy";
export const DATETIME_FORMAT = "dd MMM yyyy, HH:mm";
