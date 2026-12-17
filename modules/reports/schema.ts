import { z } from "zod";

export const userPerformanceQuerySchema = z.object({
  userId: z.string().min(1).max(40),
  month: z
    .string()
    .regex(/^\d{4}-(0[1-9]|1[0-2])$/, "Bulan harus berformat YYYY-MM"),
});

export type UserPerformanceQuery = z.infer<typeof userPerformanceQuerySchema>;
