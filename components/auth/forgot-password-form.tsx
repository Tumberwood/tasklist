"use client";

import * as React from "react";
import Link from "next/link";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import type { z } from "zod";
import { toast } from "sonner";
import { ArrowLeft, Mail } from "lucide-react";
import { forgotPasswordSchema } from "@/modules/auth/schema";
import { api, errorMessage } from "@/lib/client/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

type FormValues = z.infer<typeof forgotPasswordSchema>;

export function ForgotPasswordForm() {
  const [devResetUrl, setDevResetUrl] = React.useState<string | null>(null);
  const form = useForm<FormValues>({
    resolver: zodResolver(forgotPasswordSchema),
    defaultValues: { email: "" },
  });

  const onSubmit = form.handleSubmit(async (values) => {
    try {
      const result = await api.post<{ message: string; devResetUrl?: string }>(
        "/api/auth/forgot-password",
        values
      );
      toast.success(result.message);
      if (result.devResetUrl) setDevResetUrl(result.devResetUrl);
    } catch (error) {
      toast.error(errorMessage(error));
    }
  });

  return (
    <div>
      <Link
        href="/login"
        className="mb-6 inline-flex items-center gap-1.5 text-[12px] font-medium text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="h-3.5 w-3.5" /> Kembali ke login
      </Link>

      <div className="mb-7">
        <h1 className="text-2xl font-semibold tracking-tight">Reset password</h1>
        <p className="mt-1.5 text-sm text-muted-foreground">
          Masukkan email terdaftar. Kami akan membuat tautan reset yang berlaku 1 jam.
        </p>
      </div>

      <form onSubmit={onSubmit} className="space-y-4">
        <div className="space-y-1.5">
          <Label htmlFor="email">Email</Label>
          <Input id="email" type="email" placeholder="nama@perusahaan.com" autoFocus {...form.register("email")} />
          {form.formState.errors.email ? (
            <p className="text-[11.5px] text-destructive">{form.formState.errors.email.message}</p>
          ) : null}
        </div>

        <Button type="submit" size="lg" className="w-full" loading={form.formState.isSubmitting}>
          {form.formState.isSubmitting ? null : <Mail className="h-4 w-4" />}
          Kirim tautan reset
        </Button>
      </form>

      {devResetUrl ? (
        <div className="mt-6 rounded-xl border border-amber-200 bg-amber-50 p-4 dark:border-amber-900 dark:bg-amber-950/50">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-amber-700 dark:text-amber-300">
            Mode development
          </p>
          <p className="mt-1 text-[12px] text-amber-800 dark:text-amber-200">
            Email tidak dikirim pada lingkungan ini. Gunakan tautan berikut:
          </p>
          <Link href={devResetUrl} className="mt-2 block break-all text-[12px] font-medium text-primary underline">
            {devResetUrl}
          </Link>
        </div>
      ) : null}
    </div>
  );
}
