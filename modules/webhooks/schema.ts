import { z } from "zod";
import { WEBHOOK_EVENTS } from "@/lib/constants";

export const webhookCreateSchema = z.object({
  name: z.string().trim().min(2).max(120),
  url: z.string().url("URL tidak valid").max(500),
  secret: z.string().min(16, "Secret minimal 16 karakter").max(255).optional(),
  events: z.array(z.enum(WEBHOOK_EVENTS)).min(1, "Pilih minimal satu event"),
  isActive: z.boolean().default(true),
});

export const webhookUpdateSchema = z.object({
  name: z.string().trim().min(2).max(120).optional(),
  url: z.string().url("URL tidak valid").max(500).optional(),
  secret: z.string().min(16).max(255).optional(),
  events: z.array(z.enum(WEBHOOK_EVENTS)).min(1).optional(),
  isActive: z.boolean().optional(),
});
