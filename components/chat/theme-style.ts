import type { CSSProperties } from "react";
import type { ChatThemeConfig } from "@/lib/client/types";

export const FONT_STACKS: Record<ChatThemeConfig["fontFamily"], string> = {
  system: 'ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif',
  round: '"Nunito", "Quicksand", ui-rounded, "Segoe UI", sans-serif',
  serif: 'Georgia, "Times New Roman", serif',
};

function luminance(color: string): number | null {
  const hex = color.trim().replace("#", "");
  const full = hex.length === 3 ? hex.split("").map((char) => char + char).join("") : hex;
  if (!/^[0-9a-fA-F]{6}$/.test(full)) return null;
  const channels = [0, 2, 4].map((index) => parseInt(full.slice(index, index + 2), 16) / 255);
  const [red, green, blue] = channels.map((value) =>
    value <= 0.03928 ? value / 12.92 : Math.pow((value + 0.055) / 1.055, 2.4)
  );
  return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
}

export const DARK_THEME: ChatThemeConfig = {
  bubbleSelfColor: "#024e36",
  bubbleOtherColor: "#202c33",
  selfTextColor: "#e9edef",
  otherTextColor: "#e9edef",
  backgroundColor: "#0b141a",
  wallpaperUrl: null,
  wallpaperOpacity: 100,
  borderRadius: 10,
  fontSize: 14,
  bubbleStyle: "bubble",
  fontFamily: "system",
  density: "comfortable",
};

/**
 * Chat has its own private palette, but when the app is dark the saved light
 * palette must not be used verbatim: white bubbles and dark text become
 * unreadable on a dark surface. Light palettes are remapped to dark
 * equivalents; already-dark palettes stay untouched.
 */
export function resolveChatTheme(
  theme: ChatThemeConfig,
  appTheme: "light" | "dark"
): ChatThemeConfig {
  if (appTheme !== "dark") return theme;

  const bgLum = luminance(theme.backgroundColor);
  const otherBgLum = luminance(theme.bubbleOtherColor);
  const otherTextLum = luminance(theme.otherTextColor);
  const selfBgLum = luminance(theme.bubbleSelfColor);
  const selfTextLum = luminance(theme.selfTextColor);
  const remapSelf = selfBgLum !== null && selfBgLum > 0.45;

  return {
    ...theme,
    backgroundColor: bgLum !== null && bgLum > 0.35 ? DARK_THEME.backgroundColor : theme.backgroundColor,
    bubbleOtherColor:
      otherBgLum !== null && otherBgLum > 0.45 ? DARK_THEME.bubbleOtherColor : theme.bubbleOtherColor,
    otherTextColor:
      otherTextLum !== null && otherTextLum < 0.3 ? DARK_THEME.otherTextColor : theme.otherTextColor,
    bubbleSelfColor: remapSelf ? DARK_THEME.bubbleSelfColor : theme.bubbleSelfColor,
    selfTextColor:
      remapSelf && selfTextLum !== null && selfTextLum < 0.4
        ? DARK_THEME.selfTextColor
        : theme.selfTextColor,
  };
}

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
