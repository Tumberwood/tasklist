"use client";

import * as React from "react";
import { usePathname } from "next/navigation";
import { AuthScene } from "@/components/auth/auth-scene";
import { LoginForm } from "@/components/auth/login-form";
import { RegisterForm } from "@/components/auth/register-form";
import { cn } from "@/lib/utils";

function AuthFormFallback() {
  return (
    <div className="space-y-5 animate-pulse">
      <div className="space-y-2">
        <div className="h-8 w-48 rounded-md bg-white/[0.08]" />
        <div className="h-4 w-64 rounded-md bg-white/[0.06]" />
      </div>
      <div className="h-11 w-full rounded-xl bg-white/[0.06]" />
      <div className="h-11 w-full rounded-xl bg-white/[0.06]" />
      <div className="h-11 w-full rounded-xl bg-white/[0.08]" />
    </div>
  );
}

export function AuthShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const isLogin = pathname === "/login";
  const isRegister = pathname === "/register";
  const isAuthPair = isLogin || isRegister;
  const mode: "login" | "register" = isRegister ? "register" : "login";

  return (
    <div className="min-h-screen bg-[#111111] text-[#F0F0F0]">
      <div className="grid min-h-screen lg:grid-cols-[55%_45%]">
        {/* Left: 3D visual (persistent across auth routes) */}
        <div className="relative min-h-[340px] lg:min-h-screen">
          <AuthScene />
        </div>

        {/* Right: minimal auth panel */}
        <div className="relative flex min-h-screen flex-col border-t border-white/[0.06] bg-[#171717] lg:border-l lg:border-t-0">
          <div className="flex flex-1 items-center justify-center px-6 py-10 sm:px-10 lg:px-12 xl:px-16">
            <div className="w-full max-w-[440px]">
              {isAuthPair ? (
                <div className="overflow-hidden" aria-live="polite">
                  {/* Sliding track: both forms mounted for a true single-panel transition */}
                  <div
                    className="grid grid-cols-2 transition-transform duration-[620ms]"
                    style={{
                      width: "200%",
                      transform: mode === "login" ? "translateX(0%)" : "translateX(-50%)",
                      transitionTimingFunction: "cubic-bezier(0.22, 1, 0.36, 1)",
                    }}
                  >
                    <div
                      className={cn(
                        "min-w-0 px-1 transition-all duration-[620ms]",
                        mode === "login"
                          ? "opacity-100 translate-x-0 scale-100"
                          : "opacity-0 -translate-x-2 scale-[0.985] pointer-events-none select-none"
                      )}
                      style={{ transitionTimingFunction: "cubic-bezier(0.22, 1, 0.36, 1)" }}
                      aria-hidden={mode !== "login"}
                    >
                      <React.Suspense fallback={<AuthFormFallback />}>
                        <LoginForm />
                      </React.Suspense>
                    </div>
                    <div
                      className={cn(
                        "min-w-0 px-1 transition-all duration-[620ms]",
                        mode === "register"
                          ? "opacity-100 translate-x-0 scale-100"
                          : "opacity-0 translate-x-2 scale-[0.985] pointer-events-none select-none"
                      )}
                      style={{ transitionTimingFunction: "cubic-bezier(0.22, 1, 0.36, 1)" }}
                      aria-hidden={mode !== "register"}
                    >
                      <RegisterForm />
                    </div>
                  </div>
                </div>
              ) : (
                <div className="px-1">{children}</div>
              )}
            </div>
          </div>

          <div className="px-6 pb-6 sm:px-10 lg:px-12 xl:px-16">
            <p className="text-[11px] tracking-[0.04em] text-white/28">
              © {new Date().getFullYear()} TaskHub
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
