"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import type { z } from "zod";
import { toast } from "sonner";
import { ArrowLeft, KeyRound } from "lucide-react";
import { resetPasswordSchema } from "@/modules/auth/schema";
import { api, errorMessage } from "@/lib/client/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

type FormValues = z.infer<typeof resetPasswordSchema>;

export function ResetPasswordForm({ token }: { token: string }) {
  const router = useRouter();
  const form = useForm<FormValues>({
    resolver: zodResolver(resetPasswordSchema),
    defaultValues: { token, password: "", confirmPassword: "" },
  });

  const onSubmit = form.handleSubmit(async (values) => {
    try {
      const result = await api.post<{ message: string }>("/api/auth/reset-password", values);
      toast.success(result.message);
      router.replace("/login");
    } catch (error) {
      toast.error(errorMessage(error));
    }
  });

  if (!token) {
    return (
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Tautan tidak valid</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Tautan reset password tidak memiliki token. Silakan minta tautan baru.
        </p>
        <Button asChild className="mt-6 w-full" size="lg">
          <Link href="/forgot-password">Minta tautan baru</Link>
        </Button>
      </div>
    );
  }

  return (
    <div>
      <Link
        href="/login"
        className="mb-6 inline-flex items-center gap-1.5 text-[12px] font-medium text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="h-3.5 w-3.5" /> Kembali ke login
      </Link>

      <div className="mb-7">
        <h1 className="text-2xl font-semibold tracking-tight">Password baru</h1>
        <p className="mt-1.5 text-sm text-muted-foreground">
          Buat password baru untuk akun Anda. Semua session lain akan diakhiri.
        </p>
      </div>

      <form onSubmit={onSubmit} className="space-y-4">
        <div className="space-y-1.5">
          <Label htmlFor="password">Password baru</Label>
          <Input id="password" type="password" autoFocus {...form.register("password")} />
          {form.formState.errors.password ? (
            <p className="text-[11.5px] text-destructive">{form.formState.errors.password.message}</p>
          ) : null}
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="confirmPassword">Konfirmasi password</Label>
          <Input id="confirmPassword" type="password" {...form.register("confirmPassword")} />
          {form.formState.errors.confirmPassword ? (
            <p className="text-[11.5px] text-destructive">{form.formState.errors.confirmPassword.message}</p>
          ) : null}
        </div>

        <Button type="submit" size="lg" className="w-full" loading={form.formState.isSubmitting}>
          {form.formState.isSubmitting ? null : <KeyRound className="h-4 w-4" />}
          Simpan password
        </Button>
      </form>
    </div>
  );
}
