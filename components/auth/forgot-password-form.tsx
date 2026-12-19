"use client";

import * as React from "react";
import Link from "next/link";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import type { z } from "zod";
import { toast } from "sonner";
import { ArrowLeft, Mail, Loader2 } from "lucide-react";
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

  const fieldClass =
    "h-11 rounded-xl border-white/[0.1] bg-white/[0.04] px-3.5 text-[14px] text-[#F0F0F0] placeholder:text-white/28 shadow-none transition-colors hover:border-white/[0.18] focus-visible:border-violet-400/60 focus-visible:ring-2 focus-visible:ring-violet-400/15";

  return (
    <div>
      <Link
        href="/login"
        className="mb-8 inline-flex items-center gap-2 text-[12px] font-medium text-white/45 transition-colors hover:text-white/80"
      >
        <ArrowLeft className="h-3.5 w-3.5" /> Kembali ke login
      </Link>

      <div className="mb-8">
        <p className="text-[11px] font-medium uppercase tracking-[0.2em] text-white/35">Pemulihan akun</p>
        <h1 className="mt-4 text-[32px] font-semibold leading-[1.1] tracking-[-0.035em] text-[#F0F0F0]">
          Reset password
        </h1>
        <p className="mt-3 text-[14px] leading-6 text-white/45">
          Masukkan email terdaftar. Kami akan membuat tautan reset yang berlaku 1 jam.
        </p>
      </div>

      <form onSubmit={onSubmit} className="space-y-5">
        <div className="space-y-2">
          <Label htmlFor="email" className="text-[13px] font-medium text-white/72">Email</Label>
          <Input id="email" type="email" placeholder="nama@perusahaan.com" autoFocus className={fieldClass} {...form.register("email")} />
          {form.formState.errors.email ? (
            <p className="text-[12px] text-red-400">{form.formState.errors.email.message}</p>
          ) : null}
        </div>

        <Button
          type="submit"
          size="lg"
          disabled={form.formState.isSubmitting}
          className="h-11 w-full rounded-xl bg-[#F0F0F0] text-[14px] font-medium text-[#141414] shadow-none transition-all hover:bg-white focus-visible:ring-2 focus-visible:ring-violet-400/30 focus-visible:ring-offset-2 focus-visible:ring-offset-[#171717] disabled:opacity-60"
        >
          {form.formState.isSubmitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Mail className="h-4 w-4" />}
          Kirim tautan reset
        </Button>
      </form>

      {devResetUrl ? (
        <div className="mt-6 rounded-xl border border-amber-400/20 bg-amber-400/[0.07] p-4">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-amber-200/90">
            Mode development
          </p>
          <p className="mt-1 text-[12px] leading-5 text-amber-100/70">
            Email tidak dikirim pada lingkungan ini. Gunakan tautan berikut:
          </p>
          <Link href={devResetUrl} className="mt-2 block break-all text-[12px] font-medium text-violet-300 underline underline-offset-4">
            {devResetUrl}
          </Link>
        </div>
      ) : null}
    </div>
  );
}
