"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import type { z } from "zod";
import { toast } from "sonner";
import { ArrowUpRight, Check, Eye, EyeOff, Loader2, LogIn } from "lucide-react";
import { loginSchema } from "@/modules/auth/schema";
import { api, errorMessage } from "@/lib/client/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

type FormValues = z.infer<typeof loginSchema>;

type DemoAccount = {
  username: string;
  password: string;
  label: string;
};

const DEMO_ACCOUNTS: DemoAccount[] = [
  { username: "manager", password: "Taskhub123!", label: "IT Manager" },
  { username: "budi", password: "Taskhub123!", label: "Senior Programmer" },
  { username: "ferry", password: "Taskhub123!", label: "Director" },
  { username: "siti", password: "Taskhub123!", label: "IT Support" },
  { username: "dewi", password: "Taskhub123!", label: "Finance Staff" },
  { username: "agus", password: "Taskhub123!", label: "Marketing Specialist" },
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

  return (
    <div>
      <div className="mb-9">
        <h1 className="text-[32px] font-semibold leading-[1.15] tracking-[-0.03em] text-[#16181D]">
          Masuk ke TaskHub
        </h1>
        <p className="mt-2 text-[14px] leading-6 text-[#6B6F76]">
          Gunakan akun kerja Anda untuk melanjutkan ke workspace.
        </p>
      </div>

      <form onSubmit={onSubmit} className="space-y-5" noValidate>
        <div className="space-y-2">
          <Label htmlFor="identifier" className="text-[13px] font-medium text-[#34373D]">
            Email atau username
          </Label>
          <Input
            id="identifier"
            autoComplete="username"
            placeholder="nama@perusahaan.com"
            autoFocus
            className="h-11 rounded-md border-[#DCDDD9] bg-white px-3.5 text-[14px] text-[#16181D] placeholder:text-[#9A9D9F] focus-visible:border-[#16181D] focus-visible:ring-2 focus-visible:ring-[#16181D]/10"
            {...form.register("identifier")}
          />
          {form.formState.errors.identifier ? (
            <p className="text-[12px] text-destructive">
              {form.formState.errors.identifier.message}
            </p>
          ) : null}
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between gap-4">
            <Label htmlFor="password" className="text-[13px] font-medium text-[#34373D]">
              Password
            </Label>
            <Link
              href="/forgot-password"
              className="text-[12px] font-medium text-[#34373D] underline decoration-[#B9BBB6] underline-offset-4 transition-colors hover:text-[#16181D]"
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
              className="h-11 rounded-md border-[#DCDDD9] bg-white px-3.5 pr-11 text-[14px] text-[#16181D] placeholder:text-[#9A9D9F] focus-visible:border-[#16181D] focus-visible:ring-2 focus-visible:ring-[#16181D]/10"
              {...form.register("password")}
            />
            <button
              type="button"
              onClick={() => setShowPassword((value) => !value)}
              className="absolute right-1.5 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded text-[#8A8D91] transition-colors hover:bg-[#F0F0ED] hover:text-[#16181D] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#16181D]/20"
              aria-label={showPassword ? "Sembunyikan password" : "Tampilkan password"}
            >
              {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
          {form.formState.errors.password ? (
            <p className="text-[12px] text-destructive">{form.formState.errors.password.message}</p>
          ) : null}
        </div>

        <label className="flex cursor-pointer items-center gap-2.5 text-[13px] text-[#6B6F76]">
          <input
            type="checkbox"
            className="h-4 w-4 rounded border-[#C9CAC6] accent-[#16181D]"
            {...form.register("remember")}
          />
          Ingat saya di perangkat ini
        </label>

        <Button
          ref={submitRef}
          type="submit"
          size="lg"
          disabled={form.formState.isSubmitting}
          className="h-11 rounded-md bg-[#16181D] text-[14px] font-medium text-white shadow-none transition-colors hover:bg-[#2A2D34] focus-visible:ring-2 focus-visible:ring-[#16181D]/20 focus-visible:ring-offset-2"
        >
          {form.formState.isSubmitting ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : filledAccount ? (
            <Check className="h-4 w-4" />
          ) : (
            <LogIn className="h-4 w-4" />
          )}
          {form.formState.isSubmitting
            ? "Memeriksa kredensial..."
            : filledAccount
              ? "Kredensial terisi"
              : "Masuk"}
        </Button>
      </form>

      <p className="mt-6 text-center text-[13px] text-[#6B6F76]">
        Belum punya akun?{" "}
        <Link
          href="/register"
          className="font-medium text-[#16181D] underline decoration-[#B9BBB6] underline-offset-4 hover:decoration-[#16181D]"
        >
          Daftar sekarang
        </Link>
      </p>

      <div className="mt-9">
        <div className="flex items-center gap-3">
          <span className="h-px flex-1 bg-[#E2E2DE]" />
          <span className="text-[11px] font-medium uppercase tracking-[0.12em] text-[#8A8D91]">
            Akun demo
          </span>
          <span className="h-px flex-1 bg-[#E2E2DE]" />
        </div>
        <p className="mt-3 text-[12px] leading-5 text-[#8A8D91]">
          Pilih akun untuk mengisi kredensial secara otomatis.
        </p>
        <div className="mt-3 divide-y divide-[#E9E9E5] border-y border-[#E9E9E5]">
          {DEMO_ACCOUNTS.map((account) => (
            <button
              key={account.username}
              type="button"
              onClick={() => fillDemo(account)}
              className="group flex w-full items-center justify-between gap-3 py-2.5 text-left transition-colors hover:bg-white/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#16181D]/15"
              aria-label={`Gunakan akun demo ${account.username}`}
            >
              <span className="min-w-0">
                <span className="block font-mono text-[12.5px] font-medium text-[#34373D]">
                  {account.username}
                </span>
                <span className="block text-[11.5px] text-[#8A8D91]">{account.label}</span>
              </span>
              <span className="flex shrink-0 items-center gap-2">
                <span className="font-mono text-[11.5px] text-[#8A8D91]">{account.password}</span>
                {filledAccount === account.username ? (
                  <Check className="h-3.5 w-3.5 text-[#16181D]" />
                ) : (
                  <ArrowUpRight className="h-3.5 w-3.5 text-[#B4B6B2] transition-colors group-hover:text-[#16181D]" />
                )}
              </span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
