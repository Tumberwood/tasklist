"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import type { z } from "zod";
import { toast } from "sonner";
import { ArrowRight, Eye, EyeOff, Loader2 } from "lucide-react";
import { registerSchema } from "@/modules/auth/schema";
import { api, errorMessage } from "@/lib/client/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

type FormValues = z.infer<typeof registerSchema>;

export function RegisterForm() {
  const router = useRouter();
  const [showPassword, setShowPassword] = React.useState(false);

  const form = useForm<FormValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      name: "",
      username: "",
      email: "",
      password: "",
      confirmPassword: "",
      jobTitle: "",
    },
  });

  const onSubmit = form.handleSubmit(async (values) => {
    try {
      await api.post("/api/auth/register", values);
      toast.success("Akun berhasil dibuat.");
      router.replace("/dashboard");
      router.refresh();
    } catch (error) {
      toast.error(errorMessage(error));
    }
  });

  const fieldClass =
    "h-11 rounded-xl border-white/[0.1] bg-white/[0.04] px-3.5 text-[14px] text-[#F0F0F0] placeholder:text-white/28 shadow-none transition-colors hover:border-white/[0.18] focus-visible:border-violet-400/60 focus-visible:ring-2 focus-visible:ring-violet-400/15";

  return (
    <div>
      <div className="mb-8">
        <p className="text-[11px] font-medium uppercase tracking-[0.2em] text-white/35">Mulai bersama tim</p>
        <h1 className="mt-4 text-[34px] font-semibold leading-[1.1] tracking-[-0.035em] text-[#F0F0F0]">
          Buat akun
        </h1>
        <p className="mt-3 text-[14px] leading-6 text-white/45">
          Daftar untuk mulai bekerja di TaskHub.
        </p>
      </div>

      <form onSubmit={onSubmit} className="space-y-4" noValidate>
        <div className="space-y-2">
          <Label htmlFor="name" className="text-[13px] font-medium text-white/72">
            Nama lengkap
          </Label>
          <Input id="name" placeholder="Nama lengkap" className={fieldClass} {...form.register("name")} />
          {form.formState.errors.name ? (
            <p className="text-[12px] text-red-400">{form.formState.errors.name.message}</p>
          ) : null}
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="username" className="text-[13px] font-medium text-white/72">
              Username
            </Label>
            <Input id="username" placeholder="username" className={fieldClass} {...form.register("username")} />
            {form.formState.errors.username ? (
              <p className="text-[12px] text-red-400">{form.formState.errors.username.message}</p>
            ) : null}
          </div>
          <div className="space-y-2">
            <Label htmlFor="jobTitle" className="text-[13px] font-medium text-white/72">
              Jabatan <span className="font-normal text-white/30">(opsional)</span>
            </Label>
            <Input id="jobTitle" placeholder="Contoh: Designer" className={fieldClass} {...form.register("jobTitle")} />
          </div>
        </div>

        <div className="space-y-2">
          <Label htmlFor="reg-email" className="text-[13px] font-medium text-white/72">
            Email
          </Label>
          <Input
            id="reg-email"
            type="email"
            autoComplete="email"
            placeholder="nama@perusahaan.com"
            className={fieldClass}
            {...form.register("email")}
          />
          {form.formState.errors.email ? (
            <p className="text-[12px] text-red-400">{form.formState.errors.email.message}</p>
          ) : null}
        </div>

        <div className="space-y-2">
          <Label htmlFor="reg-password" className="text-[13px] font-medium text-white/72">
            Password
          </Label>
          <div className="relative">
            <Input
              id="reg-password"
              type={showPassword ? "text" : "password"}
              autoComplete="new-password"
              placeholder="Buat password"
              className={`${fieldClass} pr-11`}
              {...form.register("password")}
            />
            <button
              type="button"
              onClick={() => setShowPassword((value) => !value)}
              className="absolute right-2 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-lg text-white/35 transition-colors hover:bg-white/[0.06] hover:text-white/75 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-400/20"
              aria-label={showPassword ? "Sembunyikan password" : "Tampilkan password"}
            >
              {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
          <p className="text-[11px] leading-5 text-white/32">
            Minimal 8 karakter, kombinasi huruf besar, huruf kecil, dan angka.
          </p>
          {form.formState.errors.password ? (
            <p className="text-[12px] text-red-400">{form.formState.errors.password.message}</p>
          ) : null}
        </div>

        <div className="space-y-2">
          <Label htmlFor="confirmPassword" className="text-[13px] font-medium text-white/72">
            Konfirmasi password
          </Label>
          <Input
            id="confirmPassword"
            type={showPassword ? "text" : "password"}
            autoComplete="new-password"
            placeholder="Ulangi password"
            className={fieldClass}
            {...form.register("confirmPassword")}
          />
          {form.formState.errors.confirmPassword ? (
            <p className="text-[12px] text-red-400">{form.formState.errors.confirmPassword.message}</p>
          ) : null}
        </div>

        <Button
          type="submit"
          size="lg"
          disabled={form.formState.isSubmitting}
          className="mt-2 h-11 w-full rounded-xl bg-[#F0F0F0] text-[14px] font-medium text-[#141414] shadow-none transition-all hover:bg-white focus-visible:ring-2 focus-visible:ring-violet-400/30 focus-visible:ring-offset-2 focus-visible:ring-offset-[#171717] disabled:opacity-60"
        >
          {form.formState.isSubmitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <ArrowRight className="h-4 w-4" />}
          {form.formState.isSubmitting ? "Membuat akun..." : "Buat akun"}
        </Button>
      </form>

      <p className="mt-7 text-[13px] text-white/42">
        Sudah punya akun?{" "}
        <Link
          href="/login"
          className="font-medium text-[#F0F0F0] underline decoration-white/20 underline-offset-4 transition-colors hover:decoration-violet-400/70"
        >
          Masuk
        </Link>
      </p>
    </div>
  );
}
