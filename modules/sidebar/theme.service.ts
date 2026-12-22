import prisma from "@/lib/prisma";
import type { SessionUser } from "@/types/auth";
import { DEFAULT_SIDEBAR_THEME, type SidebarThemeConfig } from "./schema";

const SCOPE_KEY = "sidebar";

export async function getSidebarTheme(user: SessionUser) {
  const record = await prisma.chatTheme.findUnique({
    where: { userId_scopeKey: { userId: user.id, scopeKey: SCOPE_KEY } },
  });

  const config = {
    ...DEFAULT_SIDEBAR_THEME,
    ...((record?.config as Partial<SidebarThemeConfig> | null) ?? {}),
  } as SidebarThemeConfig;

  return {
    theme: record
      ? { id: record.id, name: record.name, config, updatedAt: record.updatedAt }
      : null,
    effective: config,
  };
}

export async function saveSidebarTheme(
  user: SessionUser,
  input: { name: string; config: SidebarThemeConfig }
) {
  const theme = await prisma.chatTheme.upsert({
    where: { userId_scopeKey: { userId: user.id, scopeKey: SCOPE_KEY } },
    create: {
      userId: user.id,
      taskId: null,
      scopeKey: SCOPE_KEY,
      name: input.name,
      config: input.config,
    },
    update: {
      name: input.name,
      config: input.config,
    },
  });

  return {
    id: theme.id,
    name: theme.name,
    config: theme.config as SidebarThemeConfig,
    updatedAt: theme.updatedAt,
  };
}

export async function resetSidebarTheme(user: SessionUser) {
  await prisma.chatTheme.deleteMany({
    where: { userId: user.id, scopeKey: SCOPE_KEY },
  });
  return { reset: true };
}
