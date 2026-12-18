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
      // Lerp for smooth, cinematic movement.
      currentX += (targetX - currentX) * 0.06;
      currentY += (targetY - currentY) * 0.06;

      const dx = currentX;
      const dy = currentY;

      const set = (el: HTMLDivElement | null, tx: number, ty: number, rx = 0, ry = 0) => {
        if (!el) return;
        el.style.transform = `translate3d(${tx}px, ${ty}px, 0) rotateX(${rx}deg) rotateY(${ry}deg)`;
      };

      // Layered depth: back moves least, front moves most.
      set(layerBackRef.current, dx * -8, dy * -6, dy * -1, dx * 1);
      set(layerMidRef.current, dx * -18, dy * -14, dy * -2.2, dx * 2.4);
      set(layerFrontRef.current, dx * -30, dy * -22, dy * -3.4, dx * 3.8);
      if (glowRef.current) {
        glowRef.current.style.transform = `translate3d(${dx * 22}px, ${dy * 16}px, 0)`;
      }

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
      const x = (event.clientX - rect.left) / rect.width;
      const y = (event.clientY - rect.top) / rect.height;
      targetX = (x - 0.5) * 2;
      targetY = (y - 0.5) * 2;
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
    background: "linear-gradient(180deg, rgba(255,255,255,0.13) 0%, rgba(255,255,255,0.05) 100%)",
    border: "1px solid rgba(255,255,255,0.14)",
    boxShadow:
      "0 28px 70px rgba(2,6,23,0.45), 0 2px 0 rgba(255,255,255,0.08) inset, 0 1px 0 rgba(255,255,255,0.18) inset",
    backdropFilter: "blur(14px)",
    WebkitBackdropFilter: "blur(14px)",
  };

  return (
    <aside
      ref={rootRef}
      className="relative hidden overflow-hidden border-r border-white/[0.08] bg-[#0c1026] text-white lg:flex lg:flex-col"
    >
      {/* Base gradient */}
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_70%_55%_at_75%_35%,rgba(109,76,255,0.28)_0%,transparent_60%),radial-gradient(ellipse_55%_60%_at_20%_75%,rgba(67,56,202,0.22)_0%,transparent_60%),linear-gradient(180deg,#0a0f24_0%,#11183a_48%,#15103a_100%)]" />

      {/* Soft glow (subtle, cinematic) */}
      <div
        ref={glowRef}
        className="pointer-events-none absolute right-[8%] top-[18%] h-80 w-80 rounded-full bg-violet-500/20 blur-3xl will-change-transform"
      />
      <div className="pointer-events-none absolute bottom-[10%] left-[6%] h-72 w-72 rounded-full bg-indigo-500/14 blur-3xl" />

      {/* 3D scene (kept behind content, no overlap with headline area) */}
      <div className="pointer-events-none absolute inset-0 z-0" style={{ perspective: "1400px" }}>
        {/* Back layer: single large document plane, far left, partly off-canvas */}
        <div ref={layerBackRef} className="absolute inset-0 will-change-transform" style={{ transformStyle: "preserve-3d" }}>
          <div className="auth-float-slow absolute -left-[6%] bottom-[6%]" style={{ animationDuration: "16s" }}>
            <div
              className="h-[420px] w-[320px] rounded-[28px] p-7"
              style={{
                ...glass,
                transform: "rotateY(24deg) rotateX(8deg) rotateZ(-6deg) translateZ(-80px)",
                background: "linear-gradient(180deg, rgba(255,255,255,0.09) 0%, rgba(255,255,255,0.03) 100%)",
              }}
            >
              <div className="flex items-center justify-between">
                <div className="h-2.5 w-20 rounded-full bg-white/18" />
                <div className="h-8 w-8 rounded-xl bg-violet-400/15" />
              </div>
              <div className="mt-8 space-y-3">
                <div className="h-2 w-full rounded-full bg-white/10" />
                <div className="h-2 w-[86%] rounded-full bg-white/10" />
                <div className="h-2 w-[72%] rounded-full bg-white/[0.07]" />
              </div>
              <div className="mt-10 space-y-4">
                {[78, 52, 34].map((w, i) => (
                  <div key={i}>
                    <div className="mb-2 flex items-center justify-between">
                      <div className="h-1.5 w-16 rounded-full bg-white/14" />
                      <div className="h-1.5 w-6 rounded-full bg-white/10" />
                    </div>
                    <div className="h-1.5 rounded-full bg-white/[0.08]">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-violet-300/60 to-indigo-300/40"
                        style={{ width: `${w}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
              <div className="mt-10 flex gap-3">
                <div className="h-16 flex-1 rounded-2xl border border-white/[0.08] bg-white/[0.03]" />
                <div className="h-16 flex-1 rounded-2xl border border-white/[0.08] bg-white/[0.03]" />
              </div>
            </div>
          </div>
        </div>

        {/* Mid layer: secondary panel, lower right, adds depth behind front card */}
        <div ref={layerMidRef} className="absolute inset-0 will-change-transform" style={{ transformStyle: "preserve-3d" }}>
          <div className="auth-float-reverse absolute bottom-[10%] right-[-2%]" style={{ animationDuration: "18s", animationDelay: "1.5s" }}>
            <div
              className="w-[300px] rounded-[26px] p-6"
              style={{
                ...glass,
                transform: "rotateY(-18deg) rotateX(6deg) rotateZ(5deg) translateZ(-10px)",
                background: "linear-gradient(180deg, rgba(255,255,255,0.10) 0%, rgba(255,255,255,0.04) 100%)",
              }}
            >
              <div className="flex items-center justify-between">
                <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-white/40">Workspace</p>
                <div className="flex -space-x-1.5">
                  <span className="h-6 w-6 rounded-full border border-[#1a1f45] bg-indigo-300/25" />
                  <span className="h-6 w-6 rounded-full border border-[#1a1f45] bg-violet-300/25" />
                  <span className="h-6 w-6 rounded-full border border-[#1a1f45] bg-white/10" />
                </div>
              </div>
              <div className="mt-6 space-y-3.5">
                {[
                  { label: "Sprint planning", done: true },
                  { label: "Review design", done: true },
                  { label: "QA handoff", done: false },
                ].map((item) => (
                  <div key={item.label} className="flex items-center gap-3">
                    <span
                      className={[
                        "flex h-4 w-4 items-center justify-center rounded-[5px] border",
                        item.done
                          ? "border-emerald-300/30 bg-emerald-400/20"
                          : "border-white/15 bg-white/[0.04]",
                      ].join(" ")}
                    >
                      {item.done ? (
                        <svg width="9" height="9" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                          <path d="M5 12.5l4.2 4.2L19 7" stroke="rgba(167,243,208,0.95)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                        </svg>
                      ) : null}
                    </span>
                    <span className={item.done ? "text-[12px] text-white/55" : "text-[12px] text-white/35"}>
                      {item.label}
                    </span>
                  </div>
                ))}
              </div>
              <div className="mt-6 border-t border-white/[0.08] pt-4">
                <div className="flex items-center justify-between text-[10px] text-white/35">
                  <span>Progress</span>
                  <span>67%</span>
                </div>
                <div className="mt-2 h-1.5 rounded-full bg-white/[0.08]">
                  <div className="h-full w-2/3 rounded-full bg-gradient-to-r from-violet-300/70 to-indigo-300/50" />
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Front layer: hero task card, right side, clear of headline */}
        <div ref={layerFrontRef} className="absolute inset-0 will-change-transform" style={{ transformStyle: "preserve-3d" }}>
          <div className="auth-float absolute right-[-3%] top-[7%] xl:right-[4%] xl:top-[12%]" style={{ animationDuration: "14s", animationDelay: "0.4s" }}>
            <div
              className="w-[320px] rounded-[28px] p-6 xl:w-[340px]"
              style={{
                ...glass,
                transform: "rotateY(-18deg) rotateX(6deg) rotateZ(4deg) translateZ(60px)",
                background:
                  "linear-gradient(180deg, rgba(129,120,255,0.20) 0%, rgba(255,255,255,0.06) 100%)",
              }}
            >
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="text-[10px] font-medium uppercase tracking-[0.18em] text-indigo-200/65">TASK-2048</p>
                  <p className="mt-2 text-[20px] font-semibold leading-snug tracking-[-0.01em] text-white/95">
                    Redesign dashboard
                  </p>
                </div>
                <span className="mt-1 inline-flex shrink-0 items-center rounded-full border border-amber-300/15 bg-amber-400/12 px-2.5 py-1 text-[10px] font-medium text-amber-100/90">
                  In progress
                </span>
              </div>

              <p className="mt-4 max-w-[260px] text-[12px] leading-6 text-white/45">
                Sinkronkan prioritas tim dan rapikan alur kerja dalam satu ruang.
              </p>

              <div className="mt-6 space-y-3">
                <div className="flex items-center justify-between text-[10px] text-white/40">
                  <span>Completion</span>
                  <span className="text-white/60">68%</span>
                </div>
                <div className="h-1.5 rounded-full bg-white/10">
                  <div className="h-full w-[68%] rounded-full bg-gradient-to-r from-indigo-300 via-violet-300 to-violet-200 shadow-[0_0_18px_rgba(167,139,250,0.35)]" />
                </div>
              </div>

              <div className="mt-6 flex items-center justify-between border-t border-white/[0.08] pt-4">
                <div className="flex items-center gap-3">
                  <div className="flex -space-x-2">
                    <span className="flex h-7 w-7 items-center justify-center rounded-full bg-indigo-300/30 text-[9px] font-semibold text-white/90 ring-2 ring-[#241d4f]">AR</span>
                    <span className="flex h-7 w-7 items-center justify-center rounded-full bg-violet-300/30 text-[9px] font-semibold text-white/90 ring-2 ring-[#241d4f]">IM</span>
                  </div>
                  <span className="text-[11px] text-white/40">2 assignees</span>
                </div>
                <span className="text-[11px] text-white/45">Due Friday</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Content (stable, above scene) */}
      <div className="relative z-10 flex h-full flex-col px-12 py-10 xl:px-16 xl:py-12">
        <div className="flex items-center gap-3">
          <Logo size={36} />
          <div>
            <p className="text-[17px] font-semibold tracking-[-0.01em] text-white">TaskHub</p>
            <p className="mt-0.5 text-[11px] uppercase tracking-[0.18em] text-white/45">Workspace</p>
          </div>
        </div>

        <div className="mx-auto w-full max-w-[500px] py-16">
          <h2 className="text-[40px] font-semibold leading-[1.12] tracking-[-0.03em] text-balance text-white xl:text-[44px]">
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

      {/* Subtle bottom fade */}
      <div className="pointer-events-none absolute inset-x-0 bottom-0 z-[1] h-44 bg-gradient-to-t from-[#090d20] to-transparent" />
    </aside>
  );
}
