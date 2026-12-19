"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import type { z } from "zod";
import { toast } from "sonner";
import { ArrowRight, Check, Eye, EyeOff, Loader2 } from "lucide-react";
import { loginSchema } from "@/modules/auth/schema";
import { api, errorMessage } from "@/lib/client/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

type FormValues = z.infer<typeof loginSchema>;

type DemoAccount = {
  username: string;
  password: string;
};

const DEMO_ACCOUNTS: DemoAccount[] = [
  { username: "ibnu", password: "Taskhub123!" },
  { username: "imah", password: "Taskhub123!" },
];

export function LoginForm() {
  const router = useRouter();
  const params = useSearchParams();
  const next = params.get("next") || "/dashboard";
  const [showPassword, setShowPassword] = React.useState(false);
  const [filledAccount, setFilledAccount] = React.useState<string | null>(null);
  const submitRef = React.useRef<HTMLButtonElement>(null);

  const form = useForm<FormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { identifier: "", password: "", remember: true },
  });

  const fillDemo = (account: DemoAccount) => {
    form.setValue("identifier", account.username, { shouldDirty: true, shouldValidate: true });
    form.setValue("password", account.password, { shouldDirty: true, shouldValidate: true });
    form.clearErrors();
    setFilledAccount(account.username);
    submitRef.current?.focus();
    window.setTimeout(() => setFilledAccount(null), 1600);
  };

  const onSubmit = form.handleSubmit(async (values) => {
    try {
      await api.post("/api/auth/login", values);
      toast.success("Berhasil masuk. Selamat datang kembali!");
      router.replace(next.startsWith("/") ? next : "/dashboard");
      router.refresh();
    } catch (error) {
      toast.error(errorMessage(error));
    }
  });

  const fieldClass =
    "h-11 rounded-xl border-white/[0.1] bg-white/[0.04] px-3.5 text-[14px] text-[#F0F0F0] placeholder:text-white/28 shadow-none transition-colors hover:border-white/[0.18] focus-visible:border-violet-400/60 focus-visible:ring-2 focus-visible:ring-violet-400/15";

  return (
    <div>
      <div className="mb-10">
        <p className="text-[11px] font-medium uppercase tracking-[0.2em] text-white/35">Selamat datang</p>
        <h1 className="mt-4 text-[34px] font-semibold leading-[1.1] tracking-[-0.035em] text-[#F0F0F0]">
          Masuk ke TaskHub
        </h1>
        <p className="mt-3 text-[14px] leading-6 text-white/45">
          Lanjutkan ke workspace tim Anda.
        </p>
      </div>

      <form onSubmit={onSubmit} className="space-y-5" noValidate>
        <div className="space-y-2">
          <Label htmlFor="identifier" className="text-[13px] font-medium text-white/72">
            Email atau username
          </Label>
          <Input
            id="identifier"
            autoComplete="username"
            placeholder="nama@perusahaan.com"
            className={fieldClass}
            {...form.register("identifier")}
          />
          {form.formState.errors.identifier ? (
            <p className="text-[12px] text-red-400">{form.formState.errors.identifier.message}</p>
          ) : null}
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between gap-4">
            <Label htmlFor="password" className="text-[13px] font-medium text-white/72">
              Password
            </Label>
            <Link
              href="/forgot-password"
              className="text-[12px] text-white/42 transition-colors hover:text-white/78"
            >
              Lupa password?
            </Link>
          </div>
          <div className="relative">
            <Input
              id="password"
              type={showPassword ? "text" : "password"}
              autoComplete="current-password"
              placeholder="Masukkan password"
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
          {form.formState.errors.password ? (
            <p className="text-[12px] text-red-400">{form.formState.errors.password.message}</p>
          ) : null}
        </div>

        <label className="flex cursor-pointer items-center gap-2.5 pt-1 text-[13px] text-white/45">
          <input
            type="checkbox"
            className="h-4 w-4 rounded border-white/20 bg-white/[0.04] accent-violet-400"
            {...form.register("remember")}
          />
          Ingat saya di perangkat ini
        </label>

        <Button
          ref={submitRef}
          type="submit"
          size="lg"
          disabled={form.formState.isSubmitting}
          className="mt-2 h-11 w-full rounded-xl bg-[#F0F0F0] text-[14px] font-medium text-[#141414] shadow-none transition-all hover:bg-white focus-visible:ring-2 focus-visible:ring-violet-400/30 focus-visible:ring-offset-2 focus-visible:ring-offset-[#171717] disabled:opacity-60"
        >
          {form.formState.isSubmitting ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : filledAccount ? (
            <Check className="h-4 w-4" />
          ) : (
            <ArrowRight className="h-4 w-4" />
          )}
          {form.formState.isSubmitting
            ? "Memeriksa kredensial..."
            : filledAccount
              ? "Kredensial terisi"
              : "Masuk"}
        </Button>
      </form>

      <p className="mt-7 text-[13px] text-white/42">
        Belum punya akun?{" "}
        <Link
          href="/register"
          className="font-medium text-[#F0F0F0] underline decoration-white/20 underline-offset-4 transition-colors hover:decoration-violet-400/70"
        >
          Daftar
        </Link>
      </p>

      <div className="mt-10 border-t border-white/[0.08] pt-6">
        <p className="text-[11px] font-medium uppercase tracking-[0.16em] text-white/30">Akun demo</p>
        <div className="mt-3 space-y-1">
          {DEMO_ACCOUNTS.map((account) => (
            <button
              key={account.username}
              type="button"
              onClick={() => fillDemo(account)}
              className="group flex w-full items-center justify-between gap-3 rounded-lg px-2 py-2 text-left transition-colors hover:bg-white/[0.04] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-400/20"
              aria-label={`Gunakan akun demo ${account.username}`}
            >
              <span className="font-mono text-[12px] text-white/55">{account.username}</span>
              <span className="flex items-center gap-2">
                <span className="font-mono text-[11px] text-white/28">{account.password}</span>
                {filledAccount === account.username ? (
                  <Check className="h-3.5 w-3.5 text-violet-300" />
                ) : (
                  <ArrowRight className="h-3.5 w-3.5 text-white/18 transition-all group-hover:translate-x-0.5 group-hover:text-white/50" />
                )}
              </span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
