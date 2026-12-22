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
  presetId: z.string().max(40).nullable().default("royal-indigo"),
});

export type SidebarPalette = z.infer<typeof sidebarPaletteSchema>;

export const DEFAULT_SIDEBAR_DARK: SidebarPalette = {
  mode: "gradient",
  backgroundColor: "#141325",
  gradientFrom: "#141325",
  gradientVia: "#1c1a33",
  gradientTo: "#2a2550",
  gradientAngle: 160,
  gradientType: "linear",
  useMidColor: true,
  textColor: "#ececf3",
  mutedTextColor: "#9a9ab3",
  iconColor: "#b8b8d8",
  activeBackground: "#7c74d8",
  activeTextColor: "#ffffff",
  hoverBackground: "#ffffff",
  hoverOpacity: 6,
  accentColor: "#9a93e6",
  borderColor: "#ffffff",
  borderOpacity: 10,
  presetId: "royal-indigo",
};

export const DEFAULT_SIDEBAR_LIGHT: SidebarPalette = {
  mode: "gradient",
  backgroundColor: "#f3f2fa",
  gradientFrom: "#f7f6fc",
  gradientVia: "#f0eff8",
  gradientTo: "#e8e6f4",
  gradientAngle: 160,
  gradientType: "linear",
  useMidColor: true,
  textColor: "#2a2840",
  mutedTextColor: "#6f6c86",
  iconColor: "#5f5c7a",
  activeBackground: "#5f58c9",
  activeTextColor: "#ffffff",
  hoverBackground: "#5f58c9",
  hoverOpacity: 7,
  accentColor: "#6d66d6",
  borderColor: "#6d66d6",
  borderOpacity: 12,
  presetId: "royal-indigo",
};

export type SidebarThemeMode = "light" | "dark";

export const sidebarThemeConfigSchema = z.object({
  v: z.literal(2).default(2),
  pinned: z.boolean().default(false),
  iconSizeCollapsed: z.number().min(16).max(28).default(20),
  iconSizeExpanded: z.number().min(16).max(28).default(18),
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
  {
    id: "ocean-blue",
    name: "Ocean Blue",
    dark: {
      mode: "gradient", backgroundColor: "#0c1826",
      gradientFrom: "#0c1826", gradientVia: "#12263a", gradientTo: "#183a57",
      gradientAngle: 155, gradientType: "linear", useMidColor: true,
      textColor: "#e8f1f8", mutedTextColor: "#9ab0c4", iconColor: "#a9c3d8",
      activeBackground: "#4f8fc2", activeTextColor: "#081926",
      hoverBackground: "#ffffff", hoverOpacity: 6, accentColor: "#7bb3de",
      borderColor: "#ffffff", borderOpacity: 10, presetId: "ocean-blue",
    },
    light: {
      mode: "gradient", backgroundColor: "#edf5fb",
      gradientFrom: "#f4f9fd", gradientVia: "#eaf3fa", gradientTo: "#dcecf8",
      gradientAngle: 160, gradientType: "linear", useMidColor: true,
      textColor: "#1d3448", mutedTextColor: "#607a90", iconColor: "#4f6f88",
      activeBackground: "#2f78b5", activeTextColor: "#ffffff",
      hoverBackground: "#2f78b5", hoverOpacity: 7, accentColor: "#3b82b8",
      borderColor: "#3b82b8", borderOpacity: 12, presetId: "ocean-blue",
    },
  },
  {
    id: "royal-indigo",
    name: "Royal Indigo",
    dark: {
      mode: "gradient", backgroundColor: "#141325",
      gradientFrom: "#141325", gradientVia: "#1c1a33", gradientTo: "#2a2550",
      gradientAngle: 160, gradientType: "linear", useMidColor: true,
      textColor: "#ececf3", mutedTextColor: "#9a9ab3", iconColor: "#b8b8d8",
      activeBackground: "#7c74d8", activeTextColor: "#ffffff",
      hoverBackground: "#ffffff", hoverOpacity: 6, accentColor: "#9a93e6",
      borderColor: "#ffffff", borderOpacity: 10, presetId: "royal-indigo",
    },
    light: {
      mode: "gradient", backgroundColor: "#f3f2fa",
      gradientFrom: "#f7f6fc", gradientVia: "#f0eff8", gradientTo: "#e8e6f4",
      gradientAngle: 160, gradientType: "linear", useMidColor: true,
      textColor: "#2a2840", mutedTextColor: "#6f6c86", iconColor: "#5f5c7a",
      activeBackground: "#5f58c9", activeTextColor: "#ffffff",
      hoverBackground: "#5f58c9", hoverOpacity: 7, accentColor: "#6d66d6",
      borderColor: "#6d66d6", borderOpacity: 12, presetId: "royal-indigo",
    },
  },
  {
    id: "emerald",
    name: "Emerald",
    dark: {
      mode: "gradient", backgroundColor: "#101c19",
      gradientFrom: "#101c19", gradientVia: "#162a25", gradientTo: "#1f3d35",
      gradientAngle: 155, gradientType: "linear", useMidColor: true,
      textColor: "#eaf3f0", mutedTextColor: "#9bb2a9", iconColor: "#b0cdc2",
      activeBackground: "#5fae93", activeTextColor: "#0f201b",
      hoverBackground: "#ffffff", hoverOpacity: 6, accentColor: "#86cbb4",
      borderColor: "#ffffff", borderOpacity: 10, presetId: "emerald",
    },
    light: {
      mode: "gradient", backgroundColor: "#eef6f2",
      gradientFrom: "#f5faf8", gradientVia: "#ecf5f1", gradientTo: "#deeee7",
      gradientAngle: 160, gradientType: "linear", useMidColor: true,
      textColor: "#213831", mutedTextColor: "#657d74", iconColor: "#56746a",
      activeBackground: "#3f8f76", activeTextColor: "#ffffff",
      hoverBackground: "#3f8f76", hoverOpacity: 7, accentColor: "#4a9a80",
      borderColor: "#4a9a80", borderOpacity: 12, presetId: "emerald",
    },
  },
  {
    id: "rose",
    name: "Rose",
    dark: {
      mode: "gradient", backgroundColor: "#211418",
      gradientFrom: "#211418", gradientVia: "#321d24", gradientTo: "#4a2934",
      gradientAngle: 150, gradientType: "linear", useMidColor: true,
      textColor: "#f6edef", mutedTextColor: "#c7aeb6", iconColor: "#d8c0c7",
      activeBackground: "#d48a9a", activeTextColor: "#2a141b",
      hoverBackground: "#ffffff", hoverOpacity: 6, accentColor: "#e3a8b5",
      borderColor: "#ffffff", borderOpacity: 10, presetId: "rose",
    },
    light: {
      mode: "gradient", backgroundColor: "#fbf2f4",
      gradientFrom: "#fdf7f8", gradientVia: "#f9f0f2", gradientTo: "#f3e4e8",
      gradientAngle: 155, gradientType: "linear", useMidColor: true,
      textColor: "#3f2a30", mutedTextColor: "#7f676e", iconColor: "#7a5f67",
      activeBackground: "#c96f84", activeTextColor: "#ffffff",
      hoverBackground: "#c96f84", hoverOpacity: 7, accentColor: "#c96f84",
      borderColor: "#c96f84", borderOpacity: 11, presetId: "rose",
    },
  },
  {
    id: "graphite",
    name: "Graphite",
    dark: {
      mode: "gradient", backgroundColor: "#18181a",
      gradientFrom: "#18181a", gradientVia: "#202124", gradientTo: "#2b2d31",
      gradientAngle: 170, gradientType: "linear", useMidColor: true,
      textColor: "#ececea", mutedTextColor: "#a6a6a3", iconColor: "#c2c2be",
      activeBackground: "#d6d6d2", activeTextColor: "#1a1a1a",
      hoverBackground: "#ffffff", hoverOpacity: 6, accentColor: "#d0d0cc",
      borderColor: "#ffffff", borderOpacity: 9, presetId: "graphite",
    },
    light: {
      mode: "gradient", backgroundColor: "#f4f2ef",
      gradientFrom: "#f8f6f3", gradientVia: "#f2efeb", gradientTo: "#e8e4de",
      gradientAngle: 165, gradientType: "linear", useMidColor: true,
      textColor: "#2e2d2a", mutedTextColor: "#74706a", iconColor: "#66635d",
      activeBackground: "#4f4b46", activeTextColor: "#ffffff",
      hoverBackground: "#4f4b46", hoverOpacity: 6, accentColor: "#5f5a54",
      borderColor: "#5f5a54", borderOpacity: 12, presetId: "graphite",
    },
  },
  // Back-compat / extra presets (kept so existing saved IDs still resolve nicely)
  {
    id: "midnight",
    name: "Midnight",
    dark: {
      mode: "gradient", backgroundColor: "#0f1320",
      gradientFrom: "#0f1320", gradientVia: "#171c2f", gradientTo: "#232a45",
      gradientAngle: 160, gradientType: "linear", useMidColor: true,
      textColor: "#eceef3", mutedTextColor: "#9aa3b5", iconColor: "#b2bdd2",
      activeBackground: "#7c8fe0", activeTextColor: "#101525",
      hoverBackground: "#ffffff", hoverOpacity: 6, accentColor: "#9aaae8",
      borderColor: "#ffffff", borderOpacity: 10, presetId: "midnight",
    },
    light: {
      mode: "gradient", backgroundColor: "#f2f4f8",
      gradientFrom: "#f7f8fb", gradientVia: "#f0f2f7", gradientTo: "#e6e9f2",
      gradientAngle: 160, gradientType: "linear", useMidColor: true,
      textColor: "#252a36", mutedTextColor: "#6b7282", iconColor: "#5d667a",
      activeBackground: "#5568b8", activeTextColor: "#ffffff",
      hoverBackground: "#5568b8", hoverOpacity: 7, accentColor: "#6274bf",
      borderColor: "#6274bf", borderOpacity: 12, presetId: "midnight",
    },
  },
  {
    id: "sunset",
    name: "Sunset",
    dark: {
      mode: "gradient", backgroundColor: "#221614",
      gradientFrom: "#221614", gradientVia: "#3a2420", gradientTo: "#5a3430",
      gradientAngle: 150, gradientType: "linear", useMidColor: true,
      textColor: "#f5eeeb", mutedTextColor: "#c9b4ac", iconColor: "#ddc8bf",
      activeBackground: "#d9a07a", activeTextColor: "#2a1712",
      hoverBackground: "#ffffff", hoverOpacity: 6, accentColor: "#e6b894",
      borderColor: "#ffffff", borderOpacity: 10, presetId: "sunset",
    },
    light: {
      mode: "gradient", backgroundColor: "#fbf4ef",
      gradientFrom: "#fdf8f5", gradientVia: "#f9f0ea", gradientTo: "#f2e4d9",
      gradientAngle: 155, gradientType: "linear", useMidColor: true,
      textColor: "#3d2d26", mutedTextColor: "#7f6a60", iconColor: "#766055",
      activeBackground: "#c97d58", activeTextColor: "#ffffff",
      hoverBackground: "#c97d58", hoverOpacity: 7, accentColor: "#c97d58",
      borderColor: "#c97d58", borderOpacity: 11, presetId: "sunset",
    },
  },
];

export const DEFAULT_SIDEBAR_CONFIG: SidebarThemeConfig = {
  v: 2,
  pinned: false,
  iconSizeCollapsed: 20,
  iconSizeExpanded: 18,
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
      iconSizeCollapsed: typeof r.iconSizeCollapsed === "number" ? Math.min(28, Math.max(16, r.iconSizeCollapsed)) : 20,
      iconSizeExpanded: typeof r.iconSizeExpanded === "number" ? Math.min(28, Math.max(16, r.iconSizeExpanded)) : 18,
      light: { ...DEFAULT_SIDEBAR_LIGHT, ...(r.light ?? {}) },
      dark: { ...DEFAULT_SIDEBAR_DARK, ...(r.dark ?? {}) },
    };
  }
  // legacy flat shape (v1) -> treat as dark, derive light from preset/default
  if (raw && typeof raw === "object" && "backgroundColor" in (raw as any)) {
    const legacy = { ...DEFAULT_SIDEBAR_DARK, ...(raw as any) } as SidebarPalette;
    // map old preset ids
    const presetId = legacy.presetId === "royal-purple" ? "royal-indigo" : legacy.presetId === "ocean" ? "ocean-blue" : legacy.presetId;
    const preset = SIDEBAR_PRESETS.find((p) => p.id === presetId);
    const light = preset ? { ...DEFAULT_SIDEBAR_LIGHT, ...preset.light } : { ...DEFAULT_SIDEBAR_LIGHT };
    const dark = preset ? { ...DEFAULT_SIDEBAR_DARK, ...preset.dark, ...legacy, presetId } : { ...legacy, presetId };
    return { v: 2, pinned: false, iconSizeCollapsed: 20, iconSizeExpanded: 18, light, dark };
  }
  return DEFAULT_SIDEBAR_CONFIG;
}
