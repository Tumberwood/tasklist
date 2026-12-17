import { z } from "zod";
import { emptyToUndefined, nameSchema } from "@/lib/validation";

export const taskPrioritySchema = z.enum(["LOW", "NORMAL", "HIGH", "URGENT"]);
export const taskStatusSchema = z.enum([
  "OPEN",
  "ASSIGNED",
  "IN_PROGRESS",
  "PENDING",
  "ON_REVIEW",
  "REVISION",
  "COMPLETED",
  "CANCELLED",
]);

const isoDate = z
  .string()
  .trim()
  .refine((value) => !Number.isNaN(Date.parse(value)), "Tanggal tidak valid")
  .transform((value) => new Date(value));

export const createTaskSchema = z.object({
  title: nameSchema.max(200),
  description: z.string().max(20000).optional().nullable(),
  categoryId: z.string().max(40).optional().nullable(),
  departmentId: z.string().max(40).optional().nullable(),
  assigneeId: z.string().max(40).optional().nullable(),
  collaboratorIds: z.array(z.string().max(40)).max(20).optional(),
  priority: taskPrioritySchema.default("NORMAL"),
  startDate: isoDate.optional().nullable(),
  deadline: isoDate.optional().nullable(),
  tags: z.array(z.string().trim().min(1).max(60)).max(10).optional(),
  attachmentIds: z.array(z.string().max(40)).max(10).optional(),
});

export const updateTaskSchema = z.object({
  title: nameSchema.max(200).optional(),
  description: z.string().max(20000).optional().nullable(),
  categoryId: z.preprocess(emptyToUndefined, z.string().max(40).optional().nullable()),
  departmentId: z.preprocess(emptyToUndefined, z.string().max(40).optional().nullable()),
  assigneeId: z.preprocess(emptyToUndefined, z.string().max(40).optional().nullable()),
  priority: taskPrioritySchema.optional(),
  status: taskStatusSchema.optional(),
  startDate: isoDate.optional().nullable(),
  deadline: isoDate.optional().nullable(),
  tags: z.array(z.string().trim().min(1).max(60)).max(10).optional(),
});

export const changeStatusSchema = z.object({
  status: taskStatusSchema,
  note: z.string().max(500).optional(),
});

export const assignTaskSchema = z.object({
  assigneeId: z.string().min(1).max(40).nullable(),
  note: z.string().max(255).optional(),
});

export const collaboratorSchema = z.object({
  userId: z.string().min(1).max(40),
});

export const taskQuerySchema = z.object({
  q: z.string().trim().max(200).optional(),
  status: z.string().max(200).optional(),
  priority: z.string().max(100).optional(),
  categoryId: z.string().max(40).optional(),
  departmentId: z.string().max(40).optional(),
  assigneeId: z.string().max(40).optional(),
  reporterId: z.string().max(40).optional(),
  scope: z.enum(["all", "mine", "assigned", "collaborating"]).optional(),
  overdue: z.enum(["true", "false"]).optional(),
  sort: z.enum(["newest", "oldest", "priority", "deadline", "updated"]).optional(),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
});

export type CreateTaskInput = z.infer<typeof createTaskSchema>;
export type UpdateTaskInput = z.infer<typeof updateTaskSchema>;
