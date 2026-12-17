import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth/session";
import { getTaskDetail, listTasks } from "@/modules/tasks/service";
import { listMessages } from "@/modules/chat/service";
import { getThemes } from "@/modules/chat/theme.service";
import { getOrgOptions } from "@/modules/admin/orgs.service";
import { getUserOptions } from "@/modules/admin/users.service";
import { TasksChatLayout } from "@/components/tasks/tasks-chat-layout";
import { AppError } from "@/lib/errors";
import type { ChatThemeConfig, MessagesResponse, OrgOptions, TaskDetail, TaskListResponse } from "@/lib/client/types";

export const metadata: Metadata = { title: "Tasks" };
export const dynamic = "force-dynamic";

type SP = Record<string, string | string[] | undefined>;
const str = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

export default async function TasksPage({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams;
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const q = str(sp.q);
  const scope = (str(sp.scope) as "all" | "mine" | "assigned" | "collaborating" | undefined) ?? "all";
  const status = str(sp.status);
  const selectedId = str(sp.taskId);

  const list = (await listTasks(user, {
    q: q || undefined,
    scope,
    status: status || undefined,
    sort: "updated",
    page: 1,
    pageSize: 50,
  })) as unknown as TaskListResponse;

  let selectedTask: TaskDetail | null = null;
  let selectedMessages: MessagesResponse | null = null;
  let selectedTheme: ChatThemeConfig | null = null;

  if (selectedId) {
    try {
      const [detail, msgs, themes] = await Promise.all([
        getTaskDetail(user, selectedId),
        listMessages(user, selectedId, { limit: 40 }),
        getThemes(user, selectedId).catch(() => null),
      ]);
      selectedTask = JSON.parse(JSON.stringify(detail)) as TaskDetail;
      selectedMessages = JSON.parse(JSON.stringify(msgs)) as MessagesResponse;
      selectedTheme = JSON.parse(JSON.stringify(themes?.effective ?? null)) as ChatThemeConfig | null;
    } catch (error) {
      // If task not found/forbidden, just show list without selection.
      if (!(error instanceof AppError && (error.status === 404 || error.status === 403))) throw error;
    }
  }

  const [org, users] = await Promise.all([
    getOrgOptions().catch(() => null),
    getUserOptions().catch(() => []),
  ]);
  const options = JSON.parse(JSON.stringify(org ? { ...org, users } : null)) as OrgOptions | null;

  // Normalize list (dates) for client
  const safeList = JSON.parse(JSON.stringify(list)) as TaskListResponse;

  return (
    <TasksChatLayout
      initialList={safeList}
      selectedTask={selectedTask}
      selectedMessages={selectedMessages}
      selectedTheme={selectedTheme}
      options={options}
      currentUser={user}
    />
  );
}
