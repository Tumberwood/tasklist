import { z } from "zod";

export const sidebarPaletteSchema = z.object({
  mode: z.enum(["solid", "gradient"]).default("gradient"),
  backgroundColor: z.string().regex(/^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/).default("#0f172a"),
  gradientFrom: z.string().regex(/^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/).default("#0b1020"),
  gradientVia: z.string().regex(/^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/).default("#17133a"),
  gradientTo: z.string().regex(/^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/).default("#2a1f5f"),
  gradientAngle: z.number().min(0).max(360).default(155),
  gradientType: z.enum(["linear", "radial"]).default("linear"),
  useMidColor: z.boolean().default(true),
  textColor: z.string().regex(/^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/).default("#e7e9f2"),
  mutedTextColor: z.string().regex(/^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/).default("#98a2b8"),
  iconColor: z.string().regex(/^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/).default("#a5b4d8"),
  activeBackground: z.string().regex(/^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/).default("#7c6cf6"),
  activeTextColor: z.string().regex(/^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/).default("#ffffff"),
  hoverBackground: z.string().regex(/^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/).default("#ffffff"),
  hoverOpacity: z.number().min(0).max(30).default(7),
  accentColor: z.string().regex(/^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/).default("#8b7cf8"),
  borderColor: z.string().regex(/^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/).default("#ffffff"),
  borderOpacity: z.number().min(0).max(30).default(10),
  presetId: z.string().max(40).nullable().default("midnight"),
});

export type SidebarPalette = z.infer<typeof sidebarPaletteSchema>;

export const DEFAULT_SIDEBAR_DARK: SidebarPalette = {
  mode: "gradient",
  backgroundColor: "#0b1020",
  gradientFrom: "#0b1020",
  gradientVia: "#17133a",
  gradientTo: "#2a1f5f",
  gradientAngle: 155,
  gradientType: "linear",
  useMidColor: true,
  textColor: "#e7e9f2",
  mutedTextColor: "#98a2b8",
  iconColor: "#a5b4d8",
  activeBackground: "#7c6cf6",
  activeTextColor: "#ffffff",
  hoverBackground: "#ffffff",
  hoverOpacity: 7,
  accentColor: "#8b7cf8",
  borderColor: "#ffffff",
  borderOpacity: 10,
  presetId: "midnight",
};

export const DEFAULT_SIDEBAR_LIGHT: SidebarPalette = {
  mode: "gradient",
  backgroundColor: "#f7f8fc",
  gradientFrom: "#fbfcff",
  gradientVia: "#f1f3ff",
  gradientTo: "#e7eafd",
  gradientAngle: 160,
  gradientType: "linear",
  useMidColor: true,
  textColor: "#1f2937",
  mutedTextColor: "#667085",
  iconColor: "#5f6f8f",
  activeBackground: "#5b5bd6",
  activeTextColor: "#ffffff",
  hoverBackground: "#5b5bd6",
  hoverOpacity: 8,
  accentColor: "#6366f1",
  borderColor: "#6366f1",
  borderOpacity: 12,
  presetId: "midnight",
};

export type SidebarThemeMode = "light" | "dark";

export const sidebarThemeConfigSchema = z.object({
  v: z.literal(2).default(2),
  pinned: z.boolean().default(false),
  light: sidebarPaletteSchema.default(DEFAULT_SIDEBAR_LIGHT),
  dark: sidebarPaletteSchema.default(DEFAULT_SIDEBAR_DARK),
});

export type SidebarThemeConfig = z.infer<typeof sidebarThemeConfigSchema>;

export const DEFAULT_SIDEBAR_THEME = DEFAULT_SIDEBAR_DARK;

export const SIDEBAR_PRESETS: Array<{
  id: string;
  name: string;
  dark: Partial<SidebarPalette>;
  light: Partial<SidebarPalette>;
}> = [
  { id: "midnight", name: "Midnight", dark: { ...DEFAULT_SIDEBAR_DARK, presetId: "midnight" }, light: { ...DEFAULT_SIDEBAR_LIGHT, presetId: "midnight" } },
  {
    id: "royal-purple",
    name: "Royal Purple",
    dark: { mode: "gradient", backgroundColor: "#160d28", gradientFrom: "#160d28", gradientVia: "#3a1f63", gradientTo: "#5b2ea6", gradientAngle: 145, gradientType: "linear", useMidColor: true, textColor: "#f3efff", mutedTextColor: "#c7b8ea", iconColor: "#d8caff", activeBackground: "#a78bfa", activeTextColor: "#1f1138", hoverBackground: "#ffffff", hoverOpacity: 8, accentColor: "#c4b5fd", borderColor: "#ffffff", borderOpacity: 10, presetId: "royal-purple" },
    light: { mode: "gradient", backgroundColor: "#faf8ff", gradientFrom: "#fcfaff", gradientVia: "#f3efff", gradientTo: "#e9ddff", gradientAngle: 150, gradientType: "linear", useMidColor: true, textColor: "#2d2340", mutedTextColor: "#6f6285", iconColor: "#6d5a92", activeBackground: "#7c3aed", activeTextColor: "#ffffff", hoverBackground: "#7c3aed", hoverOpacity: 7, accentColor: "#7c3aed", borderColor: "#7c3aed", borderOpacity: 12, presetId: "royal-purple" },
  },
  {
    id: "ocean",
    name: "Ocean",
    dark: { mode: "gradient", backgroundColor: "#061525", gradientFrom: "#061525", gradientVia: "#0c3560", gradientTo: "#0f6a86", gradientAngle: 155, gradientType: "linear", useMidColor: true, textColor: "#e6f4fb", mutedTextColor: "#9cc7dd", iconColor: "#a7d9ee", activeBackground: "#38bdf8", activeTextColor: "#06283f", hoverBackground: "#ffffff", hoverOpacity: 8, accentColor: "#7dd3fc", borderColor: "#ffffff", borderOpacity: 10, presetId: "ocean" },
    light: { mode: "gradient", backgroundColor: "#f5fbff", gradientFrom: "#fbfeff", gradientVia: "#edf7ff", gradientTo: "#dff1fb", gradientAngle: 155, gradientType: "linear", useMidColor: true, textColor: "#16324a", mutedTextColor: "#5f7a90", iconColor: "#4f7694", activeBackground: "#0284c7", activeTextColor: "#ffffff", hoverBackground: "#0284c7", hoverOpacity: 7, accentColor: "#0284c7", borderColor: "#0284c7", borderOpacity: 12, presetId: "ocean" },
  },
  {
    id: "emerald",
    name: "Emerald",
    dark: { mode: "gradient", backgroundColor: "#05261d", gradientFrom: "#05261d", gradientVia: "#0a4a39", gradientTo: "#147a63", gradientAngle: 150, gradientType: "linear", useMidColor: true, textColor: "#ecf8f4", mutedTextColor: "#a6d8c8", iconColor: "#b2e8d5", activeBackground: "#34d399", activeTextColor: "#053222", hoverBackground: "#ffffff", hoverOpacity: 8, accentColor: "#6ee7b7", borderColor: "#ffffff", borderOpacity: 10, presetId: "emerald" },
    light: { mode: "gradient", backgroundColor: "#f4fbf8", gradientFrom: "#fbfffd", gradientVia: "#eefaf5", gradientTo: "#dcf3e9", gradientAngle: 150, gradientType: "linear", useMidColor: true, textColor: "#16382d", mutedTextColor: "#5f7f73", iconColor: "#4f7f6f", activeBackground: "#059669", activeTextColor: "#ffffff", hoverBackground: "#059669", hoverOpacity: 7, accentColor: "#059669", borderColor: "#059669", borderOpacity: 12, presetId: "emerald" },
  },
  {
    id: "rose",
    name: "Rose",
    dark: { mode: "gradient", backgroundColor: "#24101b", gradientFrom: "#24101b", gradientVia: "#6a2340", gradientTo: "#b04a6a", gradientAngle: 145, gradientType: "linear", useMidColor: true, textColor: "#fff1f4", mutedTextColor: "#f3c4d0", iconColor: "#f7ccd7", activeBackground: "#fb7185", activeTextColor: "#4a0f22", hoverBackground: "#ffffff", hoverOpacity: 8, accentColor: "#fda4af", borderColor: "#ffffff", borderOpacity: 10, presetId: "rose" },
    light: { mode: "gradient", backgroundColor: "#fff8fa", gradientFrom: "#fffafb", gradientVia: "#fff1f4", gradientTo: "#fbe3ea", gradientAngle: 150, gradientType: "linear", useMidColor: true, textColor: "#3f2430", mutedTextColor: "#8a6673", iconColor: "#8a5f70", activeBackground: "#e11d48", activeTextColor: "#ffffff", hoverBackground: "#e11d48", hoverOpacity: 7, accentColor: "#e11d48", borderColor: "#e11d48", borderOpacity: 10, presetId: "rose" },
  },
  {
    id: "sunset",
    name: "Sunset",
    dark: { mode: "gradient", backgroundColor: "#24110d", gradientFrom: "#24110d", gradientVia: "#7a2e2a", gradientTo: "#d06a4a", gradientAngle: 145, gradientType: "linear", useMidColor: true, textColor: "#fff4ee", mutedTextColor: "#f2cdbf", iconColor: "#f6d3c4", activeBackground: "#fb923c", activeTextColor: "#3a1608", hoverBackground: "#ffffff", hoverOpacity: 8, accentColor: "#fdba74", borderColor: "#ffffff", borderOpacity: 10, presetId: "sunset" },
    light: { mode: "gradient", backgroundColor: "#fff9f5", gradientFrom: "#fffaf7", gradientVia: "#fff1e8", gradientTo: "#fde3d2", gradientAngle: 150, gradientType: "linear", useMidColor: true, textColor: "#3f2a20", mutedTextColor: "#8a6a5a", iconColor: "#8a6250", activeBackground: "#ea580c", activeTextColor: "#ffffff", hoverBackground: "#ea580c", hoverOpacity: 7, accentColor: "#ea580c", borderColor: "#ea580c", borderOpacity: 10, presetId: "sunset" },
  },
  {
    id: "deep-space",
    name: "Deep Space",
    dark: { mode: "gradient", backgroundColor: "#070a12", gradientFrom: "#070a12", gradientVia: "#141a2a", gradientTo: "#24324a", gradientAngle: 160, gradientType: "linear", useMidColor: true, textColor: "#e8ecf3", mutedTextColor: "#97a3b8", iconColor: "#b0bdd2", activeBackground: "#6ea8ff", activeTextColor: "#0a1628", hoverBackground: "#ffffff", hoverOpacity: 7, accentColor: "#8fb7ff", borderColor: "#ffffff", borderOpacity: 9, presetId: "deep-space" },
    light: { mode: "gradient", backgroundColor: "#f6f8fb", gradientFrom: "#fbfcfd", gradientVia: "#f1f4f8", gradientTo: "#e6ebf2", gradientAngle: 160, gradientType: "linear", useMidColor: true, textColor: "#1f2a37", mutedTextColor: "#66758a", iconColor: "#5f7088", activeBackground: "#334e68", activeTextColor: "#ffffff", hoverBackground: "#334e68", hoverOpacity: 7, accentColor: "#3b5f86", borderColor: "#334e68", borderOpacity: 12, presetId: "deep-space" },
  },
];

export const DEFAULT_SIDEBAR_CONFIG: SidebarThemeConfig = {
  v: 2,
  pinned: false,
  light: DEFAULT_SIDEBAR_LIGHT,
  dark: DEFAULT_SIDEBAR_DARK,
};

export const sidebarThemeSaveSchema = z.object({
  name: z.string().max(80).default("Sidebar Theme"),
  config: sidebarThemeConfigSchema,
});

export function normalizeSidebarConfig(raw: unknown): SidebarThemeConfig {
  if (raw && typeof raw === "object" && "v" in (raw as any) && (raw as any).v === 2) {
    const r = raw as any;
    return {
      v: 2,
      pinned: typeof r.pinned === "boolean" ? r.pinned : false,
      light: { ...DEFAULT_SIDEBAR_LIGHT, ...(r.light ?? {}) },
      dark: { ...DEFAULT_SIDEBAR_DARK, ...(r.dark ?? {}) },
    };
  }
  // legacy flat shape (v1) -> treat as dark, derive light from preset/default
  if (raw && typeof raw === "object" && "backgroundColor" in (raw as any)) {
    const legacy = { ...DEFAULT_SIDEBAR_DARK, ...(raw as any) } as SidebarPalette;
    const preset = SIDEBAR_PRESETS.find((p) => p.id === legacy.presetId);
    const light = preset ? { ...DEFAULT_SIDEBAR_LIGHT, ...preset.light } : { ...DEFAULT_SIDEBAR_LIGHT };
    return { v: 2, pinned: false, light, dark: legacy };
  }
  return DEFAULT_SIDEBAR_CONFIG;
}
