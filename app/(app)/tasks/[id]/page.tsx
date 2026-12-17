import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth/session";
import { getTaskDetail } from "@/modules/tasks/service";
import { listMessages } from "@/modules/chat/service";
import { getThemes } from "@/modules/chat/theme.service";
import { getOrgOptions } from "@/modules/admin/orgs.service";
import { getUserOptions } from "@/modules/admin/users.service";
import { TaskWorkspace } from "@/components/tasks/task-workspace";
import { AppError } from "@/lib/errors";
import type {
  ChatThemeConfig,
  MessagesResponse,
  OrgOptions,
  TaskDetail,
} from "@/lib/client/types";

export const metadata: Metadata = { title: "Task Detail" };
export const dynamic = "force-dynamic";

export default async function TaskDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  let task: TaskDetail;
  let messages: MessagesResponse;
  try {
    const [detail, messageResult] = await Promise.all([
      getTaskDetail(user, id),
      listMessages(user, id, { limit: 40 }),
    ]);
    task = JSON.parse(JSON.stringify(detail)) as TaskDetail;
    messages = JSON.parse(JSON.stringify(messageResult)) as MessagesResponse;
  } catch (error) {
    if (error instanceof AppError && (error.status === 404 || error.status === 403)) {
      notFound();
    }
    throw error;
  }

  const [themes, org, users] = await Promise.all([
    getThemes(user, id).catch(() => null),
    getOrgOptions().catch(() => null),
    getUserOptions().catch(() => []),
  ]);

  const theme = JSON.parse(
    JSON.stringify(themes?.effective ?? null)
  ) as ChatThemeConfig | null;

  const options = JSON.parse(
    JSON.stringify(org ? { ...org, users } : null)
  ) as OrgOptions | null;

  return (
    <TaskWorkspace
      initialTask={task}
      initialMessages={messages}
      initialTheme={
        theme ?? {
          // WhatsApp-like default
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
        }
      }
      options={options}
      currentUser={user}
    />
  );
}
