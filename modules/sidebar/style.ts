import type { CSSProperties } from "react";
import type { SidebarPalette } from "./schema";

function hexToRgb(hex: string): string {
  const clean = (hex || "").trim().replace("#", "");
  const full = clean.length === 3 ? clean.split("").map((c) => c + c).join("") : clean;
  if (!/^[0-9a-fA-F]{6}$/.test(full)) return "255,255,255";
  const r = parseInt(full.slice(0, 2), 16);
  const g = parseInt(full.slice(2, 4), 16);
  const b = parseInt(full.slice(4, 6), 16);
  return `${r}, ${g}, ${b}`;
}

export function buildSidebarCssVars(config: SidebarPalette): Record<string, string> {
  const bg =
    config.mode === "solid"
      ? config.backgroundColor
      : config.gradientType === "radial"
        ? `radial-gradient(circle at 30% 20%, ${config.gradientFrom}, ${config.useMidColor ? `${config.gradientVia}, ` : ""}${config.gradientTo})`
        : `linear-gradient(${config.gradientAngle}deg, ${config.gradientFrom}, ${config.useMidColor ? `${config.gradientVia}, ` : ""}${config.gradientTo})`;

  const baseColor = config.mode === "solid" ? config.backgroundColor : config.gradientFrom;

  return {
    "--sb-bg": bg,
    "--sb-bg-color": baseColor,
    "--sb-text": config.textColor,
    "--sb-text-rgb": hexToRgb(config.textColor),
    "--sb-muted": config.mutedTextColor,
    "--sb-muted-rgb": hexToRgb(config.mutedTextColor),
    "--sb-icon": config.iconColor,
    "--sb-icon-rgb": hexToRgb(config.iconColor),
    "--sb-active-bg": config.activeBackground,
    "--sb-active-bg-rgb": hexToRgb(config.activeBackground),
    "--sb-active-text": config.activeTextColor,
    "--sb-hover-bg": config.hoverBackground,
    "--sb-hover-bg-rgb": hexToRgb(config.hoverBackground),
    "--sb-hover-opacity": String(config.hoverOpacity / 100),
    "--sb-accent": config.accentColor,
    "--sb-accent-rgb": hexToRgb(config.accentColor),
    "--sb-border": config.borderColor,
    "--sb-border-rgb": hexToRgb(config.borderColor),
    "--sb-border-opacity": String(config.borderOpacity / 100),
  };
}

export function sidebarRootStyle(config: SidebarPalette): CSSProperties {
  const vars = buildSidebarCssVars(config);
  return {
    ...(vars as CSSProperties),
    background: "var(--sb-bg)",
    color: "var(--sb-text)",
  };
}
