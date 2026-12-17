import { z } from "zod";

export const idSchema = z.string().min(1).max(40);

export const paginationSchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
});

export const passwordSchema = z
  .string()
  .min(8, "Minimal 8 karakter")
  .max(72, "Maksimal 72 karakter")
  .regex(/[A-Z]/, "Harus mengandung huruf besar")
  .regex(/[a-z]/, "Harus mengandung huruf kecil")
  .regex(/[0-9]/, "Harus mengandung angka");

export const emailSchema = z.string().trim().toLowerCase().email("Email tidak valid").max(190);
export const usernameSchema = z
  .string()
  .trim()
  .min(3, "Minimal 3 karakter")
  .max(60)
  .regex(/^[a-zA-Z0-9._-]+$/, "Hanya huruf, angka, titik, underscore, dan strip");

export const nameSchema = z.string().trim().min(2, "Nama minimal 2 karakter").max(120);

export function emptyToNull(value: unknown) {
  if (value === "" || value === undefined || value === null) return null;
  return value;
}

export function emptyToUndefined(value: unknown) {
  if (value === "" || value === undefined || value === null) return undefined;
  return value;
}
