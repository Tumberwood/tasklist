import type { CSSProperties } from "react";
import type { ChatThemeConfig } from "@/lib/client/types";

export const FONT_STACKS: Record<ChatThemeConfig["fontFamily"], string> = {
  system: 'ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif',
  round: '"Nunito", "Quicksand", ui-rounded, "Segoe UI", sans-serif',
  serif: 'Georgia, "Times New Roman", serif',
};

export function chatFontFamily(theme: ChatThemeConfig) {
  return FONT_STACKS[theme.fontFamily] ?? FONT_STACKS.system;
}

export function bubbleRadius(theme: ChatThemeConfig) {
  if (theme.bubbleStyle === "flat") return Math.min(theme.borderRadius, 4);
  return theme.borderRadius;
}

export function bubbleStyleFor(theme: ChatThemeConfig, mine: boolean): CSSProperties {
  const radius = bubbleRadius(theme);
  return {
    backgroundColor: mine ? theme.bubbleSelfColor : theme.bubbleOtherColor,
    color: mine ? theme.selfTextColor : theme.otherTextColor,
    borderRadius: mine
      ? `${radius}px ${radius}px ${theme.bubbleStyle === "bubble" ? 4 : radius}px ${radius}px`
      : `${radius}px ${radius}px ${radius}px ${theme.bubbleStyle === "bubble" ? 4 : radius}px`,
    boxShadow: theme.bubbleStyle === "flat" ? "none" : "0 1px 1px rgba(15,23,42,.08)",
    border: theme.bubbleStyle === "flat" ? "1px solid rgba(15,23,42,.08)" : "none",
    fontSize: `${theme.fontSize}px`,
    padding: theme.density === "compact" ? "6px 10px" : "8px 12px",
  };
}

export function chatSurfaceStyle(theme: ChatThemeConfig): CSSProperties {
  return {
    backgroundColor: theme.backgroundColor,
    fontFamily: chatFontFamily(theme),
  };
}

/** Wallpaper is rendered as a separate layer so its opacity can be adjusted. */
export function wallpaperStyle(theme: ChatThemeConfig): CSSProperties | null {
  if (!theme.wallpaperUrl) return null;
  return {
    backgroundImage: `url(${theme.wallpaperUrl})`,
    backgroundSize: "cover",
    backgroundPosition: "center",
    opacity: Math.max(0, Math.min(100, theme.wallpaperOpacity)) / 100,
  };
}
