import prisma from "@/lib/prisma";
import type { SessionUser } from "@/types/auth";
import {
  DEFAULT_SIDEBAR_CONFIG,
  normalizeSidebarConfig,
  type SidebarThemeConfig,
} from "./schema";

const SCOPE_KEY = "sidebar";

export async function getSidebarTheme(user: SessionUser) {
  const record = await prisma.chatTheme.findUnique({
    where: { userId_scopeKey: { userId: user.id, scopeKey: SCOPE_KEY } },
  });

  const config = normalizeSidebarConfig(record?.config ?? null);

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
  const config = normalizeSidebarConfig(input.config);
  const theme = await prisma.chatTheme.upsert({
    where: { userId_scopeKey: { userId: user.id, scopeKey: SCOPE_KEY } },
    create: {
      userId: user.id,
      taskId: null,
      scopeKey: SCOPE_KEY,
      name: input.name,
      config,
    },
    update: {
      name: input.name,
      config,
    },
  });

  return {
    id: theme.id,
    name: theme.name,
    config: normalizeSidebarConfig(theme.config),
    updatedAt: theme.updatedAt,
  };
}

export async function resetSidebarTheme(user: SessionUser) {
  await prisma.chatTheme.deleteMany({
    where: { userId: user.id, scopeKey: SCOPE_KEY },
  });
  return { reset: true, effective: DEFAULT_SIDEBAR_CONFIG };
}
