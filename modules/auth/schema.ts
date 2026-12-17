import { z } from "zod";
import { emailSchema, nameSchema, passwordSchema, usernameSchema } from "@/lib/validation";

export const loginSchema = z.object({
  identifier: z.string().trim().min(1, "Email atau username wajib diisi").max(190),
  password: z.string().min(1, "Password wajib diisi").max(72),
  remember: z.boolean().optional(),
});

export const registerSchema = z
  .object({
    name: nameSchema,
    username: usernameSchema,
    email: emailSchema,
    password: passwordSchema,
    confirmPassword: z.string(),
    departmentId: z.string().max(40).optional().nullable(),
    positionId: z.string().max(40).optional().nullable(),
    jobTitle: z.string().max(120).optional().nullable(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Konfirmasi password tidak sama",
    path: ["confirmPassword"],
  });

export const forgotPasswordSchema = z.object({ email: emailSchema });

export const resetPasswordSchema = z
  .object({
    token: z.string().min(10).max(200),
    password: passwordSchema,
    confirmPassword: z.string(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Konfirmasi password tidak sama",
    path: ["confirmPassword"],
  });

export const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1).max(72),
    newPassword: passwordSchema,
    confirmPassword: z.string(),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    message: "Konfirmasi password tidak sama",
    path: ["confirmPassword"],
  });

export const profileSchema = z.object({
  name: nameSchema,
  jobTitle: z.string().max(120).optional().nullable(),
  phone: z.string().max(30).optional().nullable(),
  bio: z.string().max(500).optional().nullable(),
});
