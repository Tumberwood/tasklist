"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import type { z } from "zod";
import { toast } from "sonner";
import { ArrowLeft, KeyRound, Loader2 } from "lucide-react";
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

  const fieldClass =
    "h-11 rounded-xl border-white/[0.1] bg-white/[0.04] px-3.5 text-[14px] text-[#F0F0F0] placeholder:text-white/28 shadow-none transition-colors hover:border-white/[0.18] focus-visible:border-violet-400/60 focus-visible:ring-2 focus-visible:ring-violet-400/15";

  if (!token) {
    return (
      <div>
        <p className="text-[11px] font-medium uppercase tracking-[0.2em] text-white/35">Pemulihan akun</p>
        <h1 className="mt-4 text-[32px] font-semibold leading-[1.1] tracking-[-0.035em] text-[#F0F0F0]">Tautan tidak valid</h1>
        <p className="mt-3 text-[14px] leading-6 text-white/45">
          Tautan reset password tidak memiliki token. Silakan minta tautan baru.
        </p>
        <Button asChild className="mt-8 h-11 w-full rounded-xl bg-[#F0F0F0] text-[14px] font-medium text-[#141414] shadow-none hover:bg-white" size="lg">
          <Link href="/forgot-password">Minta tautan baru</Link>
        </Button>
      </div>
    );
  }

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
        <h1 className="mt-4 text-[32px] font-semibold leading-[1.1] tracking-[-0.035em] text-[#F0F0F0]">Password baru</h1>
        <p className="mt-3 text-[14px] leading-6 text-white/45">
          Buat password baru untuk akun Anda. Semua session lain akan diakhiri.
        </p>
      </div>

      <form onSubmit={onSubmit} className="space-y-5">
        <div className="space-y-2">
          <Label htmlFor="password" className="text-[13px] font-medium text-white/72">Password baru</Label>
          <Input id="password" type="password" autoFocus className={fieldClass} {...form.register("password")} />
          {form.formState.errors.password ? (
            <p className="text-[12px] text-red-400">{form.formState.errors.password.message}</p>
          ) : null}
        </div>

        <div className="space-y-2">
          <Label htmlFor="confirmPassword" className="text-[13px] font-medium text-white/72">Konfirmasi password</Label>
          <Input id="confirmPassword" type="password" className={fieldClass} {...form.register("confirmPassword")} />
          {form.formState.errors.confirmPassword ? (
            <p className="text-[12px] text-red-400">{form.formState.errors.confirmPassword.message}</p>
          ) : null}
        </div>

        <Button
          type="submit"
          size="lg"
          disabled={form.formState.isSubmitting}
          className="h-11 w-full rounded-xl bg-[#F0F0F0] text-[14px] font-medium text-[#141414] shadow-none transition-all hover:bg-white focus-visible:ring-2 focus-visible:ring-violet-400/30 focus-visible:ring-offset-2 focus-visible:ring-offset-[#171717] disabled:opacity-60"
        >
          {form.formState.isSubmitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <KeyRound className="h-4 w-4" />}
          Simpan password
        </Button>
      </form>
    </div>
  );
}
