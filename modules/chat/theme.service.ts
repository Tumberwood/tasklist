import prisma from "@/lib/prisma";
import { assertTaskAccess } from "@/modules/tasks/access";
import type { SessionUser } from "@/types/auth";
import { DEFAULT_THEME, type ChatThemeConfig } from "./schema";

export async function getThemes(user: SessionUser, taskId?: string | null) {
  if (taskId) await assertTaskAccess(user, taskId);

  const records = await prisma.chatTheme.findMany({
    where: {
      userId: user.id,
      scopeKey: taskId ? taskId : "global",
    },
  });

  const globalTheme = records.find((r) => r.scopeKey === "global");
  const taskTheme = taskId ? records.find((r) => r.scopeKey === taskId) : null;

  const globalConfig = {
    ...DEFAULT_THEME,
    ...((globalTheme?.config as Partial<ChatThemeConfig> | null) ?? {}),
  } as ChatThemeConfig;
  const taskConfig = taskTheme
    ? ({
        ...globalConfig,
        ...(taskTheme.config as Partial<ChatThemeConfig>),
      } as ChatThemeConfig)
    : null;

  return {
    global: globalTheme
      ? { id: globalTheme.id, name: globalTheme.name, config: globalConfig, updatedAt: globalTheme.updatedAt }
      : null,
    task: taskTheme
      ? { id: taskTheme.id, name: taskTheme.name, config: taskConfig, updatedAt: taskTheme.updatedAt }
      : null,
    effective: taskConfig ?? globalConfig,
  };
}

export async function saveTheme(
  user: SessionUser,
  input: { taskId?: string | null; name: string; config: ChatThemeConfig }
) {
  if (input.taskId) await assertTaskAccess(user, input.taskId);
  const scopeKey = input.taskId ?? "global";

  const theme = await prisma.chatTheme.upsert({
    where: { userId_scopeKey: { userId: user.id, scopeKey } },
    create: {
      userId: user.id,
      taskId: input.taskId ?? null,
      scopeKey,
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
    config: theme.config,
    updatedAt: theme.updatedAt,
  };
}

export async function resetTheme(user: SessionUser, taskId?: string | null) {
  if (taskId) await assertTaskAccess(user, taskId);
  await prisma.chatTheme.deleteMany({
    where: { userId: user.id, scopeKey: taskId ?? "global" },
  });
  return { reset: true };
}
