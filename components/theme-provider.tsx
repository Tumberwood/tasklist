"use client";

import * as React from "react";

type Theme = "light" | "dark";

type ToggleOptions = {
  x?: number;
  y?: number;
};

type ThemeContextValue = {
  theme: Theme;
  toggleTheme: (origin?: ToggleOptions | React.MouseEvent) => void;
  setTheme: (theme: Theme, origin?: ToggleOptions) => void;
};

const ThemeContext = React.createContext<ThemeContextValue>({
  theme: "light",
  toggleTheme: () => undefined,
  setTheme: () => undefined,
});

const STORAGE_KEY = "taskhub-theme";

function getSystemTheme(): Theme {
  return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

function readStoredTheme(): Theme | null {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    return stored === "dark" || stored === "light" ? stored : null;
  } catch {
    return null;
  }
}

function applyThemeClass(theme: Theme) {
  document.documentElement.classList.toggle("dark", theme === "dark");
}

function prefersReducedMotion() {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function getOrigin(origin?: ToggleOptions | React.MouseEvent): { x: number; y: number } {
  if (origin && typeof origin === "object" && "clientX" in origin && typeof origin.clientX === "number") {
    return { x: origin.clientX, y: origin.clientY };
  }
  if (origin && typeof origin === "object" && "x" in origin && typeof origin.x === "number") {
    return { x: origin.x, y: origin.y ?? window.innerHeight / 2 };
  }
  return { x: window.innerWidth - 56, y: 32 };
}

function maxRadius(x: number, y: number) {
  const dx = Math.max(x, window.innerWidth - x);
  const dy = Math.max(y, window.innerHeight - y);
  return Math.hypot(dx, dy);
}

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [theme, setThemeState] = React.useState<Theme>("light");
  const transitionLock = React.useRef(false);

  React.useEffect(() => {
    const initial = readStoredTheme() ?? getSystemTheme();
    setThemeState(initial);
    applyThemeClass(initial);
  }, []);

  const commitTheme = React.useCallback((next: Theme) => {
    setThemeState(next);
    try {
      localStorage.setItem(STORAGE_KEY, next);
    } catch {}
    applyThemeClass(next);
  }, []);

  const runTransition = React.useCallback((current: Theme, next: Theme, origin?: ToggleOptions | React.MouseEvent) => {
    if (transitionLock.current) return;
    if (current === next) return;

    const reduced = prefersReducedMotion();
    const { x, y } = getOrigin(origin);
    const radius = maxRadius(x, y);
    const root = document.documentElement;

    // View Transitions API (best: real content reveal)
    const doc = document as Document & {
      startViewTransition?: (cb: () => void) => { ready: Promise<void>; finished: Promise<void> };
    };

    if (!reduced && typeof doc.startViewTransition === "function") {
      transitionLock.current = true;
      root.style.setProperty("--theme-transition-x", `${x}px`);
      root.style.setProperty("--theme-transition-y", `${y}px`);
      root.style.setProperty("--theme-transition-radius", `${radius}px`);
      root.classList.add("theme-switching");

      try {
        const vt = doc.startViewTransition(() => {
          commitTheme(next);
        });
        vt.ready.then(() => {
          // Animate the new view as an expanding circle (GPU-friendly clip-path).
          const anim = root.animate(
            {
              clipPath: [
                `circle(0px at ${x}px ${y}px)`,
                `circle(${radius}px at ${x}px ${y}px)`,
              ],
            },
            {
              duration: 820,
              easing: "cubic-bezier(0.22, 1, 0.36, 1)",
              pseudoElement: "::view-transition-new(root)",
              fill: "both",
            } as any
          );
          // Subtle depth cue (transform/opacity only, GPU-friendly). Removed on finish.
          const ring = document.createElement("div");
          ring.setAttribute("aria-hidden", "true");
          const size = Math.ceil(radius * 2);
          ring.style.position = "fixed";
          ring.style.left = `${x}px`;
          ring.style.top = `${y}px`;
          ring.style.width = `${size}px`;
          ring.style.height = `${size}px`;
          ring.style.marginLeft = `${-size / 2}px`;
          ring.style.marginTop = `${-size / 2}px`;
          ring.style.borderRadius = "9999px";
          ring.style.pointerEvents = "none";
          ring.style.zIndex = "2147483646";
          ring.style.border = next === "dark"
            ? "1px solid rgba(255,255,255,0.10)"
            : "1px solid rgba(15,23,42,0.06)";
          ring.style.willChange = "transform,opacity";
          ring.style.transform = "scale(0)";
          ring.style.opacity = "0.35";
          document.body.appendChild(ring);
          const ringAnim = ring.animate(
            [
              { transform: "scale(0)", opacity: 0.35 },
              { transform: "scale(1)", opacity: 0 },
            ],
            { duration: 820, easing: "cubic-bezier(0.22, 1, 0.36, 1)", fill: "forwards" }
          );
          const cleanupRing = () => { try { ringAnim.cancel(); } catch {} ring.remove(); };
          anim.finished.then(cleanupRing).catch(cleanupRing);
        }).catch(() => {});
        vt.finished.finally(() => {
          root.classList.remove("theme-switching");
          root.style.removeProperty("--theme-transition-x");
          root.style.removeProperty("--theme-transition-y");
          root.style.removeProperty("--theme-transition-radius");
          transitionLock.current = false;
        });
      } catch {
        root.classList.remove("theme-switching");
        transitionLock.current = false;
        commitTheme(next);
      }
      return;
    }

    // Fallback: circular reveal (real animation, transform/opacity = GPU-friendly).
    // The expanding circle carries the target theme background; at full cover we commit the
    // theme and remove the overlay (colors match exactly, so the handoff is seamless).
    if (!reduced) {
      transitionLock.current = true;
      const diameter = Math.ceil(radius * 2);
      const overlay = document.createElement("div");
      overlay.setAttribute("aria-hidden", "true");
      overlay.style.position = "fixed";
      overlay.style.left = `${x}px`;
      overlay.style.top = `${y}px`;
      overlay.style.width = `${diameter}px`;
      overlay.style.height = `${diameter}px`;
      overlay.style.marginLeft = `${-diameter / 2}px`;
      overlay.style.marginTop = `${-diameter / 2}px`;
      overlay.style.borderRadius = "9999px";
      overlay.style.zIndex = "2147483646";
      overlay.style.pointerEvents = "none";
      // Target theme background (matches tokens) for a seamless handoff.
      overlay.style.background = next === "dark" ? "hsl(0 0% 9%)" : "hsl(220 20% 97%)";
      overlay.style.willChange = "transform,opacity";
      overlay.style.transform = "scale(0)";
      overlay.style.opacity = "0.96";
      // Soft edge for a more organic feel (no blur filter).
      overlay.style.boxShadow = next === "dark"
        ? "0 0 0 1px rgba(255,255,255,0.05), 0 0 120px 40px rgba(10,10,10,0.18)"
        : "0 0 0 1px rgba(15,23,42,0.04), 0 0 120px 40px rgba(148,163,184,0.12)";
      document.body.appendChild(overlay);

      // Duration scales slightly with viewport but stays in 700-1000ms range.
      const duration = Math.min(960, Math.max(720, Math.round(720 + (radius / 1600) * 220)));
      const expand = overlay.animate(
        [
          { transform: "scale(0)", opacity: 0.96 },
          { transform: "scale(0.28)", opacity: 1, offset: 0.22 },
          { transform: "scale(1)", opacity: 1 },
        ],
        { duration, easing: "cubic-bezier(0.22, 1, 0.36, 1)", fill: "forwards" }
      );

      expand.onfinish = () => {
        // Commit while fully covered; overlay color == new background, so removal is invisible.
        commitTheme(next);
        // Hold one frame for the DOM to paint, then fade the edge subtly for a soft settle.
        requestAnimationFrame(() => {
          const fade = overlay.animate(
            [{ opacity: 1 }, { opacity: 0 }],
            { duration: 140, easing: "cubic-bezier(0.4, 0, 1, 1)", fill: "forwards" }
          );
          fade.onfinish = () => { overlay.remove(); transitionLock.current = false; };
          fade.oncancel = () => { overlay.remove(); transitionLock.current = false; };
        });
      };
      expand.oncancel = () => { overlay.remove(); transitionLock.current = false; commitTheme(next); };
      return;
    }

    // Reduced motion: plain switch
    commitTheme(next);
  }, [commitTheme]);

  const setTheme = React.useCallback((next: Theme, origin?: ToggleOptions) => {
    if (transitionLock.current) return;
    const current: Theme = document.documentElement.classList.contains("dark") ? "dark" : "light";
    if (current === next) return;
    runTransition(current, next, origin);
  }, [runTransition]);

  const toggleTheme = React.useCallback((origin?: ToggleOptions | React.MouseEvent) => {
    if (transitionLock.current) return;
    const current = document.documentElement.classList.contains("dark") ? "dark" : "light";
    const next: Theme = current === "dark" ? "light" : "dark";
    runTransition(current, next, origin);
  }, [runTransition]);

  const value = React.useMemo(() => ({ theme, toggleTheme, setTheme }), [theme, toggleTheme, setTheme]);

  return (
    <ThemeContext.Provider value={value}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  return React.useContext(ThemeContext);
}
