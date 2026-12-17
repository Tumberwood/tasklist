import Link from "next/link";
import { Compass, Home, LifeBuoy } from "lucide-react";
import { Logo } from "@/components/layout/logo";

export default function NotFound() {
  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-background px-4 py-16">
      <div className="pointer-events-none absolute inset-0 bg-dots opacity-40" />
      <div className="pointer-events-none absolute -top-32 left-1/2 h-72 w-[560px] -translate-x-1/2 rounded-full bg-indigo-500/15 blur-3xl" />

      <div className="relative w-full max-w-lg text-center">
        <Link href="/dashboard" className="mx-auto inline-flex items-center gap-2.5">
          <Logo size={36} />
          <span className="text-lg font-semibold tracking-tight">TaskHub</span>
        </Link>

        <div className="mt-10 flex justify-center">
          <span className="flex h-16 w-16 items-center justify-center rounded-2xl border bg-card text-primary shadow-sm">
            <Compass className="h-8 w-8" />
          </span>
        </div>

        <p className="mt-6 font-mono text-[12px] font-medium uppercase tracking-[0.2em] text-muted-foreground">
          Error 404
        </p>
        <h1 className="mt-2 text-2xl font-semibold tracking-tight sm:text-3xl">
          Halaman tidak ditemukan
        </h1>
        <p className="mx-auto mt-3 max-w-md text-[13.5px] leading-relaxed text-muted-foreground">
          Alamat yang Anda buka tidak tersedia, sudah dipindahkan, atau Anda tidak memiliki akses
          ke halaman tersebut.
        </p>

        <div className="mt-8 flex flex-wrap items-center justify-center gap-2.5">
          <Link
            href="/dashboard"
            className="inline-flex h-10 items-center gap-2 rounded-lg bg-primary px-4 text-[13px] font-medium text-primary-foreground shadow-sm transition-colors hover:bg-primary/90"
          >
            <Home className="h-4 w-4" /> Kembali ke dashboard
          </Link>
          <Link
            href="/tasks"
            className="inline-flex h-10 items-center gap-2 rounded-lg border bg-card px-4 text-[13px] font-medium transition-colors hover:bg-accent"
          >
            <LifeBuoy className="h-4 w-4" /> Buka daftar task
          </Link>
        </div>
      </div>
    </main>
  );
}
