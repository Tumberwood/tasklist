"use client";

import * as React from "react";
import { Logo } from "@/components/layout/logo";

type LayerStyle = React.CSSProperties;

export function AuthScene() {
  const rootRef = React.useRef<HTMLDivElement>(null);
  const layerBackRef = React.useRef<HTMLDivElement>(null);
  const layerMidRef = React.useRef<HTMLDivElement>(null);
  const layerFrontRef = React.useRef<HTMLDivElement>(null);
  const glowRef = React.useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    const root = rootRef.current;
    if (!root) return;

    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const finePointer = window.matchMedia("(pointer: fine)");

    let raf = 0;
    let targetX = 0;
    let targetY = 0;
    let currentX = 0;
    let currentY = 0;
    let running = false;

    const apply = () => {
      raf = 0;
      currentX += (targetX - currentX) * 0.055;
      currentY += (targetY - currentY) * 0.055;
      const dx = currentX;
      const dy = currentY;
      const set = (el: HTMLDivElement | null, tx: number, ty: number, rx = 0, ry = 0) => {
        if (!el) return;
        el.style.transform = `translate3d(${tx}px, ${ty}px, 0) rotateX(${rx}deg) rotateY(${ry}deg)`;
      };
      // layered depth
      set(layerBackRef.current, dx * -10, dy * -8, dy * -1.2, dx * 1.2);
      set(layerMidRef.current, dx * -22, dy * -16, dy * -2.6, dx * 2.8);
      set(layerFrontRef.current, dx * -36, dy * -26, dy * -4.2, dx * 4.6);
      if (glowRef.current) {
        glowRef.current.style.transform = `translate3d(${dx * 26}px, ${dy * 18}px, 0)`;
      }
      if (Math.abs(targetX - currentX) > 0.0008 || Math.abs(targetY - currentY) > 0.0008) {
        raf = window.requestAnimationFrame(apply);
      } else {
        running = false;
      }
    };

    const requestTick = () => {
      if (!running) {
        running = true;
        raf = window.requestAnimationFrame(apply);
      }
    };

    const onMove = (event: PointerEvent) => {
      if (!finePointer.matches || reduceMotion.matches) return;
      const rect = root.getBoundingClientRect();
      targetX = ((event.clientX - rect.left) / rect.width - 0.5) * 2;
      targetY = ((event.clientY - rect.top) / rect.height - 0.5) * 2;
      requestTick();
    };
    const onLeave = () => {
      targetX = 0;
      targetY = 0;
      requestTick();
    };
    const handleChange = () => {
      targetX = 0;
      targetY = 0;
      currentX = 0;
      currentY = 0;
      requestTick();
    };
    const bind = () => {
      root.removeEventListener("pointermove", onMove);
      root.removeEventListener("pointerleave", onLeave);
      if (finePointer.matches && !reduceMotion.matches) {
        root.addEventListener("pointermove", onMove);
        root.addEventListener("pointerleave", onLeave);
      }
      handleChange();
    };
    bind();
    finePointer.addEventListener("change", bind);
    reduceMotion.addEventListener("change", bind);
    return () => {
      root.removeEventListener("pointermove", onMove);
      root.removeEventListener("pointerleave", onLeave);
      finePointer.removeEventListener("change", bind);
      reduceMotion.removeEventListener("change", bind);
      if (raf) window.cancelAnimationFrame(raf);
    };
  }, []);

  const glass: LayerStyle = {
    background: "linear-gradient(180deg, rgba(255,255,255,0.11) 0%, rgba(255,255,255,0.04) 100%)",
    border: "1px solid rgba(255,255,255,0.12)",
    boxShadow:
      "0 30px 80px rgba(0,0,0,0.42), 0 1px 0 rgba(255,255,255,0.16) inset, 0 0 0 1px rgba(255,255,255,0.04) inset",
    backdropFilter: "blur(14px)",
    WebkitBackdropFilter: "blur(14px)",
  };

  return (
    <div
      ref={rootRef}
      className="relative flex min-h-[320px] w-full items-end overflow-hidden bg-[#141414] lg:min-h-screen"
    >
      {/* Base: premium dark graphite, subtle depth (no purple/blue dominance) */}
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_65%_55%_at_60%_40%,rgba(167,139,250,0.16)_0%,transparent_62%),radial-gradient(ellipse_50%_45%_at_25%_75%,rgba(255,255,255,0.05)_0%,transparent_60%),linear-gradient(180deg,#141414_0%,#191919_45%,#121212_100%)]" />

      {/* Soft lighting */}
      <div
        ref={glowRef}
        className="pointer-events-none absolute left-[42%] top-[22%] h-72 w-72 -translate-x-1/2 rounded-full bg-violet-400/12 blur-3xl will-change-transform"
      />
      <div className="pointer-events-none absolute bottom-[8%] right-[10%] h-64 w-64 rounded-full bg-white/[0.04] blur-3xl" />

      {/* 3D scene - dominant, centered, not covered by text */}
      <div className="pointer-events-none absolute inset-0 z-0" style={{ perspective: "1400px" }}>
        {/* Back layer: large plane, deep */}
        <div ref={layerBackRef} className="absolute inset-0 will-change-transform" style={{ transformStyle: "preserve-3d" }}>
          <div className="auth-float-slow absolute left-[6%] top-[18%]" style={{ animationDuration: "18s" }}>
            <div
              className="h-[340px] w-[280px] rounded-[30px] p-7 sm:h-[420px] sm:w-[340px]"
              style={{
                ...glass,
                transform: "rotateY(26deg) rotateX(10deg) rotateZ(-7deg) translateZ(-120px)",
                background: "linear-gradient(180deg, rgba(255,255,255,0.08) 0%, rgba(255,255,255,0.025) 100%)",
              }}
            >
              <div className="flex items-center justify-between">
                <div className="h-2.5 w-24 rounded-full bg-white/14" />
                <div className="h-9 w-9 rounded-2xl bg-white/[0.06]" />
              </div>
              <div className="mt-10 space-y-3.5">
                <div className="h-2 w-full rounded-full bg-white/10" />
                <div className="h-2 w-[84%] rounded-full bg-white/[0.08]" />
                <div className="h-2 w-[68%] rounded-full bg-white/[0.06]" />
              </div>
              <div className="mt-12 space-y-5">
                {[72, 48, 30].map((w, i) => (
                  <div key={i}>
                    <div className="mb-2 flex items-center justify-between">
                      <div className="h-1.5 w-16 rounded-full bg-white/12" />
                      <div className="h-1.5 w-6 rounded-full bg-white/[0.08]" />
                    </div>
                    <div className="h-1.5 rounded-full bg-white/[0.07]">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-violet-300/55 to-white/20"
                        style={{ width: `${w}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
              <div className="mt-12 grid grid-cols-2 gap-3">
                <div className="h-20 rounded-2xl border border-white/[0.07] bg-white/[0.025]" />
                <div className="h-20 rounded-2xl border border-white/[0.07] bg-white/[0.025]" />
              </div>
            </div>
          </div>
        </div>

        {/* Mid layer: secondary panel, offset right/bottom for depth */}
        <div ref={layerMidRef} className="absolute inset-0 will-change-transform" style={{ transformStyle: "preserve-3d" }}>
          <div className="auth-float-reverse absolute bottom-[10%] right-[6%] sm:right-[10%]" style={{ animationDuration: "20s", animationDelay: "1.2s" }}>
            <div
              className="w-[260px] rounded-[28px] p-6 sm:w-[320px]"
              style={{
                ...glass,
                transform: "rotateY(-22deg) rotateX(8deg) rotateZ(6deg) translateZ(10px)",
                background: "linear-gradient(180deg, rgba(255,255,255,0.10) 0%, rgba(255,255,255,0.035) 100%)",
              }}
            >
              <div className="flex items-center justify-between">
                <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-white/35">Workflow</p>
                <div className="flex -space-x-1.5">
                  <span className="h-6 w-6 rounded-full border border-[#1c1c1c] bg-white/15" />
                  <span className="h-6 w-6 rounded-full border border-[#1c1c1c] bg-violet-300/20" />
                  <span className="h-6 w-6 rounded-full border border-[#1c1c1c] bg-white/10" />
                </div>
              </div>
              <div className="mt-7 space-y-4">
                {[
                  { label: "Sprint planning", done: true },
                  { label: "Design review", done: true },
                  { label: "QA handoff", done: false },
                ].map((item) => (
                  <div key={item.label} className="flex items-center gap-3">
                    <span
                      className={[
                        "flex h-[18px] w-[18px] items-center justify-center rounded-[6px] border",
                        item.done ? "border-emerald-300/25 bg-emerald-400/18" : "border-white/14 bg-white/[0.03]",
                      ].join(" ")}
                    >
                      {item.done ? (
                        <svg width="10" height="10" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                          <path d="M5 12.5l4.2 4.2L19 7" stroke="rgba(167,243,208,0.95)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                        </svg>
                      ) : null}
                    </span>
                    <span className={item.done ? "text-[12px] text-white/58" : "text-[12px] text-white/34"}>{item.label}</span>
                  </div>
                ))}
              </div>
              <div className="mt-7 border-t border-white/[0.08] pt-4">
                <div className="flex items-center justify-between text-[10px] text-white/35">
                  <span>Progress</span>
                  <span className="text-white/55">67%</span>
                </div>
                <div className="mt-2 h-1.5 rounded-full bg-white/[0.07]">
                  <div className="h-full w-2/3 rounded-full bg-gradient-to-r from-violet-300/70 to-white/25" />
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Front layer: hero task card, main focal object */}
        <div ref={layerFrontRef} className="absolute inset-0 will-change-transform" style={{ transformStyle: "preserve-3d" }}>
          <div className="auth-float absolute left-[18%] top-[16%] sm:left-[28%] sm:top-[14%] lg:left-[24%]" style={{ animationDuration: "15s", animationDelay: "0.4s" }}>
            <div
              className="w-[300px] rounded-[30px] p-7 sm:w-[360px]"
              style={{
                ...glass,
                transform: "rotateY(-18deg) rotateX(7deg) rotateZ(3deg) translateZ(80px)",
                background: "linear-gradient(180deg, rgba(255,255,255,0.14) 0%, rgba(255,255,255,0.05) 100%)",
              }}
            >
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="text-[10px] font-medium uppercase tracking-[0.2em] text-white/38">Task-2048</p>
                  <p className="mt-3 text-[24px] font-semibold leading-[1.2] tracking-[-0.02em] text-white/96">
                    Ship product
                    <br />
                    update
                  </p>
                </div>
                <span className="mt-1 inline-flex shrink-0 items-center rounded-full border border-white/12 bg-white/[0.06] px-2.5 py-1 text-[10px] font-medium text-white/72">
                  In progress
                </span>
              </div>

              <p className="mt-5 max-w-[260px] text-[13px] leading-6 text-white/45">
                Align the team, track progress, and move work forward.
              </p>

              <div className="mt-7 space-y-3">
                <div className="flex items-center justify-between text-[10px] text-white/38">
                  <span>Completion</span>
                  <span className="text-white/62">68%</span>
                </div>
                <div className="h-1.5 rounded-full bg-white/[0.08]">
                  <div className="h-full w-[68%] rounded-full bg-gradient-to-r from-violet-300/80 via-violet-200/70 to-white/40 shadow-[0_0_22px_rgba(167,139,250,0.28)]" />
                </div>
              </div>

              <div className="mt-7 flex items-center justify-between border-t border-white/[0.08] pt-4">
                <div className="flex items-center gap-3">
                  <div className="flex -space-x-2">
                    <span className="flex h-7 w-7 items-center justify-center rounded-full bg-white/14 text-[9px] font-semibold text-white/85 ring-2 ring-[#1e1e1e]">AR</span>
                    <span className="flex h-7 w-7 items-center justify-center rounded-full bg-violet-300/20 text-[9px] font-semibold text-white/85 ring-2 ring-[#1e1e1e]">IM</span>
                  </div>
                  <span className="text-[11px] text-white/38">2 assignees</span>
                </div>
                <span className="text-[11px] text-white/42">Due Friday</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Subtle brand mark + tagline only (no clutter) */}
      <div className="relative z-10 flex w-full items-end justify-between gap-6 p-6 sm:p-8 lg:absolute lg:inset-x-0 lg:bottom-0 lg:p-10">
        <div className="flex items-center gap-3">
          <Logo size={34} />
          <div>
            <p className="text-[15px] font-semibold tracking-[-0.01em] text-white/92">TaskHub</p>
            <p className="mt-0.5 text-[12px] text-white/42">Work, organized.</p>
          </div>
        </div>
        <p className="hidden text-[11px] tracking-[0.14em] text-white/28 uppercase sm:block">Workspace</p>
      </div>

      {/* Vignette / edge depth */}
      <div className="pointer-events-none absolute inset-0 z-[1] bg-[radial-gradient(ellipse_90%_85%_at_50%_45%,transparent_0%,rgba(0,0,0,0.22)_100%)]" />
      <div className="pointer-events-none absolute inset-x-0 bottom-0 z-[1] h-40 bg-gradient-to-t from-[#111111] to-transparent" />
      <div className="pointer-events-none absolute inset-y-0 right-0 z-[1] hidden w-32 bg-gradient-to-l from-[#111111]/50 to-transparent lg:block" />
    </div>
  );
}
