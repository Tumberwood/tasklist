import { z } from "zod";

export const messageSchema = z.object({
  body: z.string().max(8000, "Pesan maksimal 8000 karakter").optional().nullable(),
  replyToId: z.string().max(40).optional().nullable(),
  clientId: z.string().max(64).optional().nullable(),
  attachmentIds: z.array(z.string().max(40)).max(10).optional(),
});

export const editMessageSchema = z.object({
  body: z.string().trim().min(1, "Pesan tidak boleh kosong").max(8000),
});

export const reactionSchema = z.object({
  emoji: z.string().min(1).max(8),
});

export const readSchema = z.object({
  lastMessageId: z.string().max(40).optional(),
});

export const themeConfigSchema = z.object({
  bubbleSelfColor: z.string().regex(/^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/).default("#4f46e5"),
  bubbleOtherColor: z.string().regex(/^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/).default("#ffffff"),
  selfTextColor: z.string().regex(/^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/).default("#ffffff"),
  otherTextColor: z.string().regex(/^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/).default("#0f172a"),
  backgroundColor: z.string().regex(/^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/).default("#eef1f6"),
  wallpaperUrl: z.string().max(500).optional().nullable(),
  wallpaperOpacity: z.number().min(0).max(100).default(100),
  borderRadius: z.number().min(0).max(28).default(14),
  fontSize: z.number().min(12).max(20).default(14),
  bubbleStyle: z.enum(["rounded", "bubble", "flat"]).default("bubble"),
  fontFamily: z.enum(["system", "round", "serif"]).default("system"),
  density: z.enum(["compact", "comfortable"]).default("comfortable"),
});

export type ChatThemeConfig = z.infer<typeof themeConfigSchema>;

export const DEFAULT_THEME: ChatThemeConfig = {
  // Default: WhatsApp-like (per product request)
  bubbleSelfColor: "#d9fdd3",
  bubbleOtherColor: "#ffffff",
  selfTextColor: "#111b21",
  otherTextColor: "#111b21",
  backgroundColor: "#efeae2",
  wallpaperUrl: null,
  wallpaperOpacity: 100,
  borderRadius: 10,
  fontSize: 14,
  bubbleStyle: "bubble",
  fontFamily: "system",
  density: "comfortable",
};

export const THEME_PRESETS: Array<{ id: string; name: string; config: Partial<ChatThemeConfig> }> = [
  {
    id: "whatsapp",
    name: "WhatsApp",
    config: {
      bubbleSelfColor: "#d9fdd3",
      bubbleOtherColor: "#ffffff",
      selfTextColor: "#111b21",
      otherTextColor: "#111b21",
      backgroundColor: "#efeae2",
      borderRadius: 10,
      bubbleStyle: "bubble",
      fontFamily: "system",
    },
  },
  {
    id: "telegram",
    name: "Telegram",
    config: {
      bubbleSelfColor: "#effdde",
      bubbleOtherColor: "#ffffff",
      selfTextColor: "#111b21",
      otherTextColor: "#111b21",
      backgroundColor: "#8fb7d6",
      borderRadius: 16,
      bubbleStyle: "bubble",
      fontFamily: "system",
    },
  },
  {
    id: "discord",
    name: "Discord",
    config: {
      bubbleSelfColor: "#5865f2",
      bubbleOtherColor: "#383a40",
      selfTextColor: "#ffffff",
      otherTextColor: "#dbdee1",
      backgroundColor: "#313338",
      borderRadius: 8,
      bubbleStyle: "rounded",
      fontFamily: "system",
    },
  },
  {
    id: "taskhub",
    name: "TaskHub Indigo",
    config: {
      bubbleSelfColor: "#4f46e5",
      bubbleOtherColor: "#ffffff",
      selfTextColor: "#ffffff",
      otherTextColor: "#0f172a",
      backgroundColor: "#eef1f6",
      borderRadius: 16,
      bubbleStyle: "bubble",
      fontFamily: "system",
    },
  },
  {
    id: "midnight",
    name: "Midnight",
    config: {
      bubbleSelfColor: "#6366f1",
      bubbleOtherColor: "#1e293b",
      selfTextColor: "#ffffff",
      otherTextColor: "#e2e8f0",
      backgroundColor: "#0f172a",
      borderRadius: 18,
      bubbleStyle: "rounded",
      fontFamily: "system",
    },
  },
];

export const themeSaveSchema = z.object({
  taskId: z.string().max(40).optional().nullable(),
  name: z.string().max(80).default("Custom"),
  config: themeConfigSchema,
});
