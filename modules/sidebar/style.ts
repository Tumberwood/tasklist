import type { CSSProperties } from "react";
import type { SidebarThemeConfig } from "./schema";

function hexToRgb(hex: string): string {
  const clean = hex.trim().replace("#", "");
  const full = clean.length === 3 ? clean.split("").map((c) => c + c).join("") : clean;
  if (!/^[0-9a-fA-F]{6}$/.test(full)) return "255,255,255";
  const r = parseInt(full.slice(0, 2), 16);
  const g = parseInt(full.slice(2, 4), 16);
  const b = parseInt(full.slice(4, 6), 16);
  return `${r}, ${g}, ${b}`;
}

export function buildSidebarCssVars(config: SidebarThemeConfig): Record<string, string> {
  const bg =
    config.mode === "solid"
      ? config.backgroundColor
      : config.gradientType === "radial"
        ? `radial-gradient(circle at 30% 20%, ${config.gradientFrom}, ${config.useMidColor ? `${config.gradientVia}, ` : ""}${config.gradientTo})`
        : `linear-gradient(${config.gradientAngle}deg, ${config.gradientFrom}, ${config.useMidColor ? `${config.gradientVia}, ` : ""}${config.gradientTo})`;

  // For the "solid base" we also need a plain color for places that can't use background-image
  const baseColor = config.mode === "solid" ? config.backgroundColor : config.gradientFrom;

  return {
    "--sb-bg": bg,
    "--sb-bg-color": baseColor,
    "--sb-text": config.textColor,
    "--sb-text-rgb": hexToRgb(config.textColor),
    "--sb-muted": config.mutedTextColor,
    "--sb-muted-rgb": hexToRgb(config.mutedTextColor),
    "--sb-active-bg": config.activeBackground,
    "--sb-active-bg-rgb": hexToRgb(config.activeBackground),
    "--sb-active-text": config.activeTextColor,
    "--sb-hover-bg": config.hoverBackground,
    "--sb-hover-opacity": String(config.hoverOpacity / 100),
    "--sb-accent": config.accentColor,
    "--sb-accent-rgb": hexToRgb(config.accentColor),
    "--sb-border": config.borderColor,
    "--sb-border-opacity": String(config.borderOpacity / 100),
  };
}

export function sidebarRootStyle(config: SidebarThemeConfig): CSSProperties {
  const vars = buildSidebarCssVars(config);
  return {
    ...(vars as CSSProperties),
    background: "var(--sb-bg)",
    color: "var(--sb-text)",
  };
}

export function isLightSidebar(config: SidebarThemeConfig): boolean {
  // simple luminance check on the base color
  const hex = (config.mode === "solid" ? config.backgroundColor : config.gradientFrom).replace("#", "");
  const full = hex.length === 3 ? hex.split("").map((c) => c + c).join("") : hex;
  if (!/^[0-9a-fA-F]{6}$/.test(full)) return false;
  const r = parseInt(full.slice(0, 2), 16) / 255;
  const g = parseInt(full.slice(2, 4), 16) / 255;
  const b = parseInt(full.slice(4, 6), 16) / 255;
  const lum = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  return lum > 0.55;
}
