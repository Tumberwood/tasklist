"use client";

import * as React from "react";
import { Logo } from "@/components/layout/logo";

const points = [
  {
    title: "Task & ticketing",
    detail: "Nomor task otomatis, status jelas, riwayat rapi.",
  },
  {
    title: "Diskusi per task",
    detail: "Chat, mention, lampiran, dan read receipt dalam satu tempat.",
  },
  {
    title: "Kontrol akses",
    detail: "Role dan permission yang bisa disesuaikan dengan tim.",
  },
];

type LayerStyle = React.CSSProperties;

export function AuthBrandPanel() {
  const rootRef = React.useRef<HTMLElement>(null);
  const layerBackRef = React.useRef<HTMLDivElement>(null);
  const layerMidRef = React.useRef<HTMLDivElement>(null);
  const layerFrontRef = React.useRef<HTMLDivElement>(null);
  const layerFloatRef = React.useRef<HTMLDivElement>(null);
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
      // Lerp for smoothness.
      currentX += (targetX - currentX) * 0.08;
      currentY += (targetY - currentY) * 0.08;

      const dx = currentX;
      const dy = currentY;

      const set = (el: HTMLDivElement | null, tx: number, ty: number, rx = 0, ry = 0, s = 1) => {
        if (!el) return;
        el.style.transform = `translate3d(${tx}px, ${ty}px, 0) rotateX(${rx}deg) rotateY(${ry}deg) scale(${s})`;
      };

      // Different depths for parallax (back moves least, front moves most).
      set(layerBackRef.current, dx * -10, dy * -8, dy * -1.2, dx * 1.2, 1);
      set(layerMidRef.current, dx * -18, dy * -14, dy * -2.2, dx * 2.2, 1);
      set(layerFrontRef.current, dx * -28, dy * -22, dy * -3.2, dx * 3.6, 1);
      set(layerFloatRef.current, dx * -38, dy * -30, dy * -4.2, dx * 4.8, 1);
      if (glowRef.current) {
        glowRef.current.style.transform = `translate3d(${dx * 30}px, ${dy * 24}px, 0)`;
      }

      // Continue while easing toward target.
      if (Math.abs(targetX - currentX) > 0.001 || Math.abs(targetY - currentY) > 0.001) {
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
      const x = (event.clientX - rect.left) / rect.width; // 0..1
      const y = (event.clientY - rect.top) / rect.height;
      targetX = (x - 0.5) * 2; // -1..1
      targetY = (y - 0.5) * 2;
      requestTick();
    };

    const onLeave = () => {
      targetX = 0;
      targetY = 0;
      requestTick();
    };

    const handleChange = () => {
      // Reset when motion preference or pointer mode changes.
      targetX = 0;
      targetY = 0;
      currentX = 0;
      currentY = 0;
      requestTick();
    };

    if (finePointer.matches && !reduceMotion.matches) {
      root.addEventListener("pointermove", onMove);
      root.addEventListener("pointerleave", onLeave);
    }

    const onFineChange = () => {
      root.removeEventListener("pointermove", onMove);
      root.removeEventListener("pointerleave", onLeave);
      if (finePointer.matches && !reduceMotion.matches) {
        root.addEventListener("pointermove", onMove);
        root.addEventListener("pointerleave", onLeave);
      }
      handleChange();
    };

    finePointer.addEventListener("change", onFineChange);
    reduceMotion.addEventListener("change", onFineChange);

    return () => {
      root.removeEventListener("pointermove", onMove);
      root.removeEventListener("pointerleave", onLeave);
      finePointer.removeEventListener("change", onFineChange);
      reduceMotion.removeEventListener("change", onFineChange);
      if (raf) window.cancelAnimationFrame(raf);
    };
  }, []);

  const cardBase: LayerStyle = {
    background: "linear-gradient(180deg, rgba(255,255,255,0.14) 0%, rgba(255,255,255,0.06) 100%)",
    border: "1px solid rgba(255,255,255,0.14)",
    boxShadow: "0 20px 50px rgba(3,7,18,0.35), inset 0 1px 0 rgba(255,255,255,0.18)",
    backdropFilter: "blur(10px)",
    WebkitBackdropFilter: "blur(10px)",
  };

  return (
    <aside
      ref={rootRef}
      className="relative hidden overflow-hidden border-r border-white/[0.08] bg-[#0f1530] text-white lg:flex lg:flex-col"
    >
      {/* Base gradient */}
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_80%_60%_at_20%_20%,#3b2f7a_0%,transparent_60%),radial-gradient(ellipse_60%_70%_at_80%_70%,#312e81_0%,transparent_55%),linear-gradient(180deg,#0b1028_0%,#121a3d_45%,#17123a_100%)]" />

      {/* Soft lighting */}
      <div
        ref={glowRef}
        className="pointer-events-none absolute -left-16 top-24 h-72 w-72 rounded-full bg-indigo-400/20 blur-3xl will-change-transform"
      />
      <div className="pointer-events-none absolute -right-10 bottom-24 h-80 w-80 rounded-full bg-violet-500/20 blur-3xl" />
      <div className="pointer-events-none absolute left-1/2 top-1/3 h-48 w-48 -translate-x-1/2 rounded-full bg-sky-400/10 blur-3xl" />

      {/* 3D scene */}
      <div className="pointer-events-none absolute inset-0" style={{ perspective: "1200px" }}>
        {/* Back layer: grid + large geometry */}
        <div ref={layerBackRef} className="absolute inset-0 will-change-transform" style={{ transformStyle: "preserve-3d" }}>
          <div
            className="absolute inset-[-10%] opacity-[0.22]"
            style={{
              backgroundImage:
                "linear-gradient(rgba(255,255,255,0.12) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.12) 1px, transparent 1px)",
              backgroundSize: "56px 56px",
              maskImage: "radial-gradient(ellipse 70% 70% at 50% 45%, black 30%, transparent 100%)",
              WebkitMaskImage: "radial-gradient(ellipse 70% 70% at 50% 45%, black 30%, transparent 100%)",
              transform: "rotateX(58deg) translateY(8%) translateZ(-120px)",
              transformOrigin: "center top",
            }}
          />
          <div className="absolute left-[10%] top-[14%] h-44 w-44 rounded-full border border-white/10 bg-white/[0.02]" />
          <div className="absolute right-[12%] top-[58%] h-56 w-56 rounded-full border border-indigo-300/15" style={{ transform: "translateZ(-60px)" }} />
          <div className="absolute left-[58%] top-[18%] h-24 w-24 rotate-12 rounded-2xl border border-white/10 bg-gradient-to-br from-white/10 to-transparent" />
          <div className="absolute bottom-[18%] left-[14%] h-20 w-20 -rotate-12 rounded-full border border-violet-300/20" />
        </div>

        {/* Mid layer: documents / panels */}
        <div ref={layerMidRef} className="absolute inset-0 will-change-transform" style={{ transformStyle: "preserve-3d" }}>
          <div className="auth-float-slow absolute left-[12%] top-[18%]" style={{ animationDelay: "0s" }}>
            <div className="h-44 w-36 rounded-2xl p-4" style={{ ...cardBase, transform: "rotate(-8deg) rotateY(18deg) translateZ(20px)" }}>
              <div className="mb-3 flex items-center justify-between">
                <div className="h-2 w-10 rounded-full bg-white/25" />
                <div className="h-5 w-5 rounded-md bg-indigo-400/30" />
              </div>
              <div className="space-y-2.5">
                <div className="h-2 w-full rounded-full bg-white/15" />
                <div className="h-2 w-4/5 rounded-full bg-white/12" />
                <div className="h-2 w-3/5 rounded-full bg-white/10" />
              </div>
              <div className="mt-6 space-y-2">
                <div className="flex items-center gap-2">
                  <div className="h-3 w-3 rounded border border-emerald-300/40 bg-emerald-400/20" />
                  <div className="h-1.5 w-16 rounded-full bg-white/15" />
                </div>
                <div className="flex items-center gap-2">
                  <div className="h-3 w-3 rounded border border-white/20 bg-white/5" />
                  <div className="h-1.5 w-12 rounded-full bg-white/10" />
                </div>
                <div className="flex items-center gap-2">
                  <div className="h-3 w-3 rounded border border-white/20 bg-white/5" />
                  <div className="h-1.5 w-14 rounded-full bg-white/10" />
                </div>
              </div>
            </div>
          </div>

          <div className="auth-float-reverse absolute right-[10%] top-[22%]" style={{ animationDelay: "1.2s" }}>
            <div className="h-36 w-52 rounded-2xl p-4" style={{ ...cardBase, transform: "rotate(7deg) rotateY(-16deg) translateZ(30px)" }}>
              <div className="flex items-center justify-between">
                <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-white/45">Progress</p>
                <span className="rounded-full bg-emerald-400/15 px-2 py-0.5 text-[9px] font-medium text-emerald-200">On track</span>
              </div>
              <div className="mt-5 space-y-3">
                <div>
                  <div className="mb-1.5 flex justify-between text-[9px] text-white/45"><span>Design</span><span>86%</span></div>
                  <div className="h-1.5 rounded-full bg-white/10"><div className="h-full w-[86%] rounded-full bg-gradient-to-r from-indigo-300 to-violet-300" /></div>
                </div>
                <div>
                  <div className="mb-1.5 flex justify-between text-[9px] text-white/45"><span>Development</span><span>64%</span></div>
                  <div className="h-1.5 rounded-full bg-white/10"><div className="h-full w-[64%] rounded-full bg-gradient-to-r from-sky-300 to-indigo-300" /></div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Front layer: task cards */}
        <div ref={layerFrontRef} className="absolute inset-0 will-change-transform" style={{ transformStyle: "preserve-3d" }}>
          <div className="auth-float absolute bottom-[18%] left-[14%]" style={{ animationDelay: "0.4s" }}>
            <div className="w-56 rounded-2xl p-4" style={{ ...cardBase, transform: "rotate(-4deg) rotateY(14deg) translateZ(60px)", background: "linear-gradient(180deg, rgba(99,102,241,0.28) 0%, rgba(255,255,255,0.08) 100%)" }}>
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-[9px] font-medium uppercase tracking-[0.14em] text-indigo-200/70">TASK-2048</p>
                  <p className="mt-1.5 text-[13px] font-semibold leading-snug text-white/95">Redesign dashboard</p>
                </div>
                <span className="mt-0.5 inline-flex h-5 items-center rounded-full bg-amber-400/15 px-2 text-[9px] font-medium text-amber-200">In Progress</span>
              </div>
              <div className="mt-4 flex items-center justify-between">
                <div className="flex -space-x-1.5">
                  <span className="flex h-6 w-6 items-center justify-center rounded-full bg-indigo-300/30 text-[8px] font-semibold ring-2 ring-[#1a1f45]">A</span>
                  <span className="flex h-6 w-6 items-center justify-center rounded-full bg-violet-300/30 text-[8px] font-semibold ring-2 ring-[#1a1f45]">B</span>
                </div>
                <span className="text-[10px] text-white/45">Due Fri</span>
              </div>
            </div>
          </div>

          <div className="auth-float-slow absolute bottom-[24%] right-[11%]" style={{ animationDelay: "1.8s" }}>
            <div className="w-48 rounded-2xl p-4" style={{ ...cardBase, transform: "rotate(6deg) rotateY(-14deg) translateZ(50px)" }}>
              <div className="flex items-center gap-2">
                <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-violet-400/20 text-violet-200">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"/></svg>
                </span>
                <div>
                  <p className="text-[11px] font-medium text-white/90">Sprint checklist</p>
                  <p className="text-[9px] text-white/45">12 tasks · 8 done</p>
                </div>
              </div>
              <div className="mt-3 h-1.5 rounded-full bg-white/10"><div className="h-full w-2/3 rounded-full bg-gradient-to-r from-violet-300 to-indigo-300" /></div>
            </div>
          </div>
        </div>

        {/* Floating accents */}
        <div ref={layerFloatRef} className="absolute inset-0 will-change-transform" style={{ transformStyle: "preserve-3d" }}>
          <div className="auth-drift absolute left-[46%] top-[16%]" style={{ animationDelay: "0.6s" }}>
            <div className="rounded-xl px-3 py-2" style={{ ...cardBase, transform: "rotate(-6deg) translateZ(90px)", background: "linear-gradient(180deg, rgba(52,211,153,0.22), rgba(255,255,255,0.06))" }}>
              <div className="flex items-center gap-2">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-300" />
                <span className="text-[10px] font-medium text-emerald-100/90">Task completed</span>
              </div>
            </div>
          </div>

          <div className="auth-float-reverse absolute right-[20%] top-[44%]" style={{ animationDelay: "2.2s" }}>
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl" style={{ ...cardBase, transform: "rotate(12deg) translateZ(80px)" }}>
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M9 11l2 2 4-5" stroke="rgba(196,181,253,0.95)" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/><path d="M20 12a8 8 0 11-16 0 8 8 0 0116 0z" stroke="rgba(196,181,253,0.55)" strokeWidth="1.5"/></svg>
            </div>
          </div>

          <div className="auth-float absolute left-[18%] top-[52%]" style={{ animationDelay: "1.4s" }}>
            <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/10 bg-white/[0.05] shadow-lg shadow-black/20 backdrop-blur" style={{ transform: "rotate(-10deg) translateZ(70px)" }}>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M7 8h10M7 12h6M7 16h8" stroke="rgba(255,255,255,0.7)" strokeWidth="1.6" strokeLinecap="round"/><rect x="3" y="4" width="18" height="16" rx="3" stroke="rgba(255,255,255,0.35)" strokeWidth="1.4"/></svg>
            </div>
          </div>

          <div className="auth-drift absolute bottom-[14%] right-[34%]" style={{ animationDelay: "0.9s" }}>
            <div className="h-14 w-14 rounded-full border border-indigo-300/25 bg-gradient-to-br from-indigo-400/15 to-violet-400/5" style={{ transform: "translateZ(40px)" }} />
          </div>

          <div className="absolute left-[62%] top-[62%] h-2 w-2 rounded-full bg-indigo-200/60 shadow-[0_0_18px_rgba(165,180,252,0.9)]" />
          <div className="absolute left-[28%] top-[28%] h-1.5 w-1.5 rounded-full bg-violet-200/50 shadow-[0_0_14px_rgba(196,181,253,0.8)]" />
          <div className="absolute right-[18%] top-[70%] h-1.5 w-1.5 rounded-full bg-sky-200/50 shadow-[0_0_14px_rgba(186,230,253,0.8)]" />
        </div>
      </div>

      {/* Content (stable/readable) */}
      <div className="relative z-10 flex h-full flex-col px-12 py-10 xl:px-16 xl:py-12">
        <div className="flex items-center gap-3">
          <Logo size={36} />
          <div>
            <p className="text-[17px] font-semibold tracking-[-0.01em] text-white">TaskHub</p>
            <p className="mt-0.5 text-[11px] uppercase tracking-[0.18em] text-white/45">Workspace</p>
          </div>
        </div>

        <div className="mx-auto w-full max-w-[500px] py-16">
          <div className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.05] px-3 py-1 text-[11px] font-medium text-white/70 backdrop-blur-sm">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-300 shadow-[0_0_0_4px_rgba(110,231,183,0.12)]" />
            Workspace tim yang fokus
          </div>
          <h2 className="mt-6 text-[40px] font-semibold leading-[1.12] tracking-[-0.03em] text-balance text-white xl:text-[44px]">
            Kerja tim yang rapi, dari task sampai selesai.
          </h2>
          <p className="mt-5 max-w-[420px] text-[15px] leading-7 text-white/62">
            Pantau tugas, tanggung jawab, dan percakapan tim dalam satu workspace yang tenang dan
            terstruktur.
          </p>

          <dl className="mt-12 space-y-5">
            {points.map((point) => (
              <div key={point.title} className="border-t border-white/[0.1] pt-4">
                <dt className="text-[14px] font-medium text-white/92">{point.title}</dt>
                <dd className="mt-1 text-[13px] leading-6 text-white/52">{point.detail}</dd>
              </div>
            ))}
          </dl>
        </div>

        <p className="mt-auto text-[12px] text-white/35">© {new Date().getFullYear()} TaskHub</p>
      </div>

      {/* Bottom fade for depth */}
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-40 bg-gradient-to-t from-[#0b1028]/70 to-transparent" />
    </aside>
  );
}
