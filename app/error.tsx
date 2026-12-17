"use client";

import * as React from "react";
import Link from "next/link";
import { AlertTriangle, Home, RotateCcw } from "lucide-react";

export default function ErrorPage({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  React.useEffect(() => {
    console.error("[app error]", error);
  }, [error]);

  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-background px-4 py-16">
      <div className="pointer-events-none absolute inset-0 bg-dots opacity-40" />
      <div className="relative w-full max-w-lg text-center">
        <div className="flex justify-center">
          <span className="flex h-16 w-16 items-center justify-center rounded-2xl border bg-destructive/10 text-destructive shadow-sm">
            <AlertTriangle className="h-8 w-8" />
          </span>
        </div>
        <p className="mt-6 font-mono text-[12px] font-medium uppercase tracking-[0.2em] text-muted-foreground">
          Terjadi kesalahan
        </p>
        <h1 className="mt-2 text-2xl font-semibold tracking-tight sm:text-3xl">
          Something went wrong
        </h1>
        <p className="mx-auto mt-3 max-w-md text-[13.5px] leading-relaxed text-muted-foreground">
          Halaman ini gagal dimuat. Coba muat ulang terlebih dahulu; jika masalah berlanjut,
          hubungi administrator workspace Anda.
        </p>
        {error.digest ? (
          <p className="mt-3 font-mono text-[10.5px] text-muted-foreground/80">
            Kode kejadian: {error.digest}
          </p>
        ) : null}

        <div className="mt-8 flex flex-wrap items-center justify-center gap-2.5">
          <button
            type="button"
            onClick={reset}
            className="inline-flex h-10 items-center gap-2 rounded-lg bg-primary px-4 text-[13px] font-medium text-primary-foreground shadow-sm transition-colors hover:bg-primary/90"
          >
            <RotateCcw className="h-4 w-4" /> Coba lagi
          </button>
          <Link
            href="/dashboard"
            className="inline-flex h-10 items-center gap-2 rounded-lg border bg-card px-4 text-[13px] font-medium transition-colors hover:bg-accent"
          >
            <Home className="h-4 w-4" /> Ke dashboard
          </Link>
        </div>
      </div>
    </main>
  );
}
