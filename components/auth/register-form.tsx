"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import type { z } from "zod";
import { toast } from "sonner";
import { Eye, EyeOff, UserPlus } from "lucide-react";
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

  return (
    <div>
      <div className="mb-7">
        <h1 className="text-2xl font-semibold tracking-tight">Buat akun TaskHub</h1>
        <p className="mt-1.5 text-sm text-muted-foreground">
          Akun baru akan menggunakan role <span className="font-medium text-foreground">Staff</span> secara default.
        </p>
      </div>

      <form onSubmit={onSubmit} className="space-y-3.5">
        <div className="space-y-1.5">
          <Label htmlFor="name">Nama lengkap</Label>
          <Input id="name" placeholder="Nama lengkap" autoFocus {...form.register("name")} />
          {form.formState.errors.name ? (
            <p className="text-[11.5px] text-destructive">{form.formState.errors.name.message}</p>
          ) : null}
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1.5">
            <Label htmlFor="username">Username</Label>
            <Input id="username" placeholder="username" {...form.register("username")} />
            {form.formState.errors.username ? (
              <p className="text-[11.5px] text-destructive">{form.formState.errors.username.message}</p>
            ) : null}
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="jobTitle">Jabatan</Label>
            <Input id="jobTitle" placeholder="Opsional" {...form.register("jobTitle")} />
          </div>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="email">Email</Label>
          <Input id="email" type="email" placeholder="nama@perusahaan.com" {...form.register("email")} />
          {form.formState.errors.email ? (
            <p className="text-[11.5px] text-destructive">{form.formState.errors.email.message}</p>
          ) : null}
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="password">Password</Label>
          <div className="relative">
            <Input
              id="password"
              type={showPassword ? "text" : "password"}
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
          <p className="text-[11px] text-muted-foreground">
            Minimal 8 karakter, kombinasi huruf besar, huruf kecil, dan angka.
          </p>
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
          {form.formState.isSubmitting ? null : <UserPlus className="h-4 w-4" />}
          Daftar
        </Button>
      </form>

      <p className="mt-6 text-center text-[12.5px] text-muted-foreground">
        Sudah punya akun?{" "}
        <Link href="/login" className="font-medium text-primary hover:underline">
          Masuk
        </Link>
      </p>
    </div>
  );
}
