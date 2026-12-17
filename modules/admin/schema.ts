import { z } from "zod";
import { emailSchema, nameSchema, passwordSchema, usernameSchema, emptyToNull } from "@/lib/validation";

const optionalId = z.preprocess(emptyToNull, z.string().max(40).nullable().optional());

export const createUserSchema = z.object({
  name: nameSchema,
  username: usernameSchema,
  email: emailSchema,
  password: passwordSchema,
  roleId: z.string().min(1).max(40),
  departmentId: optionalId,
  positionId: optionalId,
  jobTitle: z.string().max(120).optional().nullable(),
  phone: z.string().max(30).optional().nullable(),
  status: z.enum(["ACTIVE", "INACTIVE", "SUSPENDED"]).default("ACTIVE"),
});

export const updateUserSchema = z.object({
  name: nameSchema.optional(),
  username: usernameSchema.optional(),
  email: emailSchema.optional(),
  roleId: z.string().max(40).optional(),
  departmentId: optionalId,
  positionId: optionalId,
  jobTitle: z.string().max(120).optional().nullable(),
  phone: z.string().max(30).optional().nullable(),
  status: z.enum(["ACTIVE", "INACTIVE", "SUSPENDED"]).optional(),
});

export const adminResetPasswordSchema = z.object({
  newPassword: passwordSchema,
});

export const userQuerySchema = z.object({
  q: z.string().trim().max(120).optional(),
  status: z.enum(["ACTIVE", "INACTIVE", "SUSPENDED"]).optional(),
  roleId: z.string().max(40).optional(),
  departmentId: z.string().max(40).optional(),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
});

export const roleSchema = z.object({
  name: z.string().trim().min(2).max(80),
  description: z.string().max(255).optional().nullable(),
  permissionKeys: z.array(z.string().max(80)).default([]),
});

export const departmentSchema = z.object({
  name: z.string().trim().min(2).max(100),
  code: z.string().trim().min(2).max(20).regex(/^[A-Za-z0-9_-]+$/, "Kode hanya huruf, angka, - dan _"),
  description: z.string().max(255).optional().nullable(),
  isActive: z.boolean().optional(),
});

export const positionSchema = z.object({
  name: z.string().trim().min(2).max(120),
  level: z.coerce.number().int().min(1).max(20).default(1),
  departmentId: optionalId,
  description: z.string().max(255).optional().nullable(),
});

export const categorySchema = z.object({
  name: z.string().trim().min(2).max(100),
  description: z.string().max(255).optional().nullable(),
  color: z.string().regex(/^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/).default("#6366f1"),
  departmentId: optionalId,
  isActive: z.boolean().optional(),
});
