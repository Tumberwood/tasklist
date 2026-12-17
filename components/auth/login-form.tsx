"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import type { z } from "zod";
import { toast } from "sonner";
import { Eye, EyeOff, Loader2, LogIn } from "lucide-react";
import { loginSchema } from "@/modules/auth/schema";
import { api, errorMessage } from "@/lib/client/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

type FormValues = z.infer<typeof loginSchema>;

export function LoginForm() {
  const router = useRouter();
  const params = useSearchParams();
  const next = params.get("next") || "/dashboard";
  const [showPassword, setShowPassword] = React.useState(false);

  const form = useForm<FormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { identifier: "", password: "", remember: true },
  });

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
      <div className="mb-8">
        <h1 className="text-2xl font-semibold tracking-tight">Masuk ke TaskHub</h1>
        <p className="mt-1.5 text-sm text-muted-foreground">
          Gunakan akun perusahaan Anda untuk melanjutkan.
        </p>
      </div>

      <form onSubmit={onSubmit} className="space-y-4">
        <div className="space-y-1.5">
          <Label htmlFor="identifier">Email atau username</Label>
          <Input
            id="identifier"
            autoComplete="username"
            placeholder="nama@perusahaan.com"
            autoFocus
            {...form.register("identifier")}
          />
          {form.formState.errors.identifier ? (
            <p className="text-[11.5px] text-destructive">{form.formState.errors.identifier.message}</p>
          ) : null}
        </div>

        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <Label htmlFor="password">Password</Label>
            <Link href="/forgot-password" className="text-[11.5px] font-medium text-primary hover:underline">
              Lupa password?
            </Link>
          </div>
          <div className="relative">
            <Input
              id="password"
              type={showPassword ? "text" : "password"}
              autoComplete="current-password"
              placeholder="••••••••"
              className="pr-10"
              {...form.register("password")}
            />
            <button
              type="button"
              onClick={() => setShowPassword((value) => !value)}
              className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1 text-muted-foreground hover:text-foreground"
              aria-label={showPassword ? "Sembunyikan password" : "Tampilkan password"}
            >
              {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
          {form.formState.errors.password ? (
            <p className="text-[11.5px] text-destructive">{form.formState.errors.password.message}</p>
          ) : null}
        </div>

        <label className="flex cursor-pointer items-center gap-2 text-[12.5px] text-muted-foreground">
          <input type="checkbox" className="h-3.5 w-3.5 rounded border-input accent-primary" {...form.register("remember")} />
          Ingat saya di perangkat ini
        </label>

        <Button type="submit" size="lg" className="w-full" loading={form.formState.isSubmitting}>
          {form.formState.isSubmitting ? null : <LogIn className="h-4 w-4" />}
          Masuk
        </Button>
      </form>

      <p className="mt-6 text-center text-[12.5px] text-muted-foreground">
        Belum punya akun?{" "}
        <Link href="/register" className="font-medium text-primary hover:underline">
          Daftar sekarang
        </Link>
      </p>

      <div className="mt-8 rounded-xl border bg-muted/40 p-3.5">
        <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">Akun demo</p>
        <div className="mt-1.5 space-y-1 text-[11.5px] text-muted-foreground">
          <p><span className="font-medium text-foreground">admin</span> / Admin123! — Super Administrator</p>
          <p><span className="font-medium text-foreground">manager</span> / Taskhub123! — Manager</p>
          <p><span className="font-medium text-foreground">budi</span> / Taskhub123! — Programmer</p>
        </div>
      </div>
    </div>
  );
}
