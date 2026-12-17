"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { MessageSquare, Plus, Search, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { StatusBadge } from "@/components/common/task-badges";
import { TaskWorkspace } from "@/components/tasks/task-workspace";
import { TaskCreateDialog } from "@/components/tasks/task-create-dialog";
import { api } from "@/lib/client/api";
import { formatRelative } from "@/lib/client/format";
import { cn } from "@/lib/utils";
import type {
  ApiTask,
  ChatThemeConfig,
  MessagesResponse,
  OrgOptions,
  TaskDetail,
  TaskListResponse,
} from "@/lib/client/types";
import type { SessionUser } from "@/types/auth";

const SCOPES = [
  { value: "all", label: "Semua" },
  { value: "mine", label: "Saya" },
  { value: "assigned", label: "Ditugaskan" },
] as const;

export function TasksChatLayout({
  initialList,
  selectedTask,
  selectedMessages,
  selectedTheme,
  options,
  currentUser,
}: {
  initialList: TaskListResponse;
  selectedTask: TaskDetail | null;
  selectedMessages: MessagesResponse | null;
  selectedTheme: ChatThemeConfig | null;
  options: OrgOptions | null;
  currentUser: SessionUser;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const selectedId = searchParams.get("taskId");
  const qParam = searchParams.get("q") ?? "";
  const scope = searchParams.get("scope") ?? "all";
  const status = searchParams.get("status") ?? "";

  const [q, setQ] = React.useState(qParam);
  const [list, setList] = React.useState<TaskListResponse>(initialList);
  const [loading, setLoading] = React.useState(false);
  const [createOpen, setCreateOpen] = React.useState(searchParams.get("new") === "1");
  const [mobileShowList, setMobileShowList] = React.useState(!selectedId);

  React.useEffect(() => { setQ(qParam); }, [qParam]);
  React.useEffect(() => { setMobileShowList(!selectedId); }, [selectedId]);

  const updateParams = React.useCallback((updates: Record<string, string | null>) => {
    const next = new URLSearchParams(searchParams.toString());
    for (const [k, v] of Object.entries(updates)) {
      if (!v) next.delete(k); else next.set(k, v);
    }
    const qs = next.toString();
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  }, [pathname, router, searchParams]);

  // debounce search
  React.useEffect(() => {
    const t = setTimeout(() => {
      if (q === qParam) return;
      updateParams({ q: q.trim() || null });
    }, 350);
    return () => clearTimeout(t);
  }, [q, qParam, updateParams]);

  // fetch list when filters change
  const queryString = React.useMemo(() => {
    const p = new URLSearchParams();
    if (qParam) p.set("q", qParam);
    if (scope && scope !== "all") p.set("scope", scope);
    if (status) p.set("status", status);
    p.set("page", "1");
    p.set("pageSize", "50");
    p.set("sort", "updated");
    return p.toString();
  }, [qParam, scope, status]);

  React.useEffect(() => {
    const ctrl = new AbortController();
    setLoading(true);
    api.get<TaskListResponse>(`/api/tasks?${queryString}`, { signal: ctrl.signal })
      .then(setList)
      .catch(() => {})
      .finally(() => { if (!ctrl.signal.aborted) setLoading(false); });
    return () => ctrl.abort();
  }, [queryString]);

  const openTask = (id: string) => {
    updateParams({ taskId: id });
    setMobileShowList(false);
  };

  const active = selectedTask && selectedMessages;

  return (
    <div className="flex h-full min-h-0 bg-background">
      {/* LEFT PANE */}
      <aside className={cn(
        "flex w-full shrink-0 flex-col border-r bg-card md:w-[340px] lg:w-[380px]",
        selectedId ? "hidden md:flex" : "flex"
      )}>
        <div className="border-b px-4 py-3">
          <div className="mb-3 flex items-center justify-between gap-2">
            <div>
              <h1 className="text-[17px] font-semibold tracking-tight">Tasks</h1>
              <p className="text-[11px] text-muted-foreground">{list.total} percakapan task</p>
            </div>
            <Button size="sm" onClick={() => setCreateOpen(true)}>
              <Plus className="h-4 w-4" /> Baru
            </Button>
          </div>
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Cari task / nomor..."
              className="h-9 pl-9 pr-8"
            />
            {q ? (
              <button onClick={() => { setQ(""); updateParams({ q: null }); }} className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1 text-muted-foreground hover:text-foreground">
                <X className="h-3.5 w-3.5" />
              </button>
            ) : null}
          </div>
          <div className="mt-2 flex items-center gap-1">
            {SCOPES.map((s) => (
              <button
                key={s.value}
                onClick={() => updateParams({ scope: s.value === "all" ? null : s.value })}
                className={cn(
                  "rounded-md px-2.5 py-1 text-[11px] font-medium transition-colors",
                  scope === s.value ? "bg-primary/10 text-primary" : "text-muted-foreground hover:bg-accent hover:text-foreground"
                )}
              >
                {s.label}
              </button>
            ))}
            <div className="ml-auto">
              <select
                value={status}
                onChange={(e) => updateParams({ status: e.target.value || null })}
                className="h-7 rounded-md border bg-transparent px-1.5 text-[11px] text-muted-foreground outline-none"
              >
                <option value="">Status</option>
                <option value="OPEN">Open</option>
                <option value="IN_PROGRESS">In Progress</option>
                <option value="PENDING">Pending</option>
                <option value="ON_REVIEW">On Review</option>
                <option value="COMPLETED">Completed</option>
              </select>
            </div>
          </div>
        </div>

        <div className={cn("scrollbar-thin min-h-0 flex-1 overflow-y-auto", loading && "opacity-60")}> 
          {list.items.length === 0 ? (
            <div className="flex flex-col items-center justify-center px-6 py-16 text-center">
              <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-2xl bg-muted text-muted-foreground">
                <MessageSquare className="h-5 w-5" />
              </div>
              <p className="text-[13px] font-medium">Tidak ada task</p>
              <p className="mt-1 text-[11.5px] text-muted-foreground">Buat task baru atau ubah filter.</p>
            </div>
          ) : (
            <ul className="divide-y divide-border/60">
              {list.items.map((task) => (
                <li key={task.id}>
                  <button
                    onClick={() => openTask(task.id)}
                    className={cn(
                      "flex w-full items-start gap-3 px-4 py-3 text-left transition-colors hover:bg-accent/50",
                      selectedId === task.id && "bg-primary/[0.06] hover:bg-primary/[0.08]"
                    )}
                  >
                    <span
                      className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-[11px] font-bold uppercase"
                      style={{ backgroundColor: `${task.category?.color ?? "#6366f1"}18`, color: task.category?.color ?? "#6366f1" }}
                    >
                      {(task.category?.name ?? task.title).slice(0, 2)}
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-baseline justify-between gap-2">
                        <p className={cn("truncate text-[13px] font-medium", selectedId === task.id && "text-primary")}>{task.title}</p>
                        <span className="shrink-0 text-[10px] text-muted-foreground">{formatRelative(task.lastActivityAt)}</span>
                      </div>
                      <div className="mt-0.5 flex items-center gap-1.5">
                        <span className="truncate font-mono text-[10px] text-muted-foreground">{task.transactionNumber}</span>
                        <span className="text-muted-foreground/40">?</span>
                        <span className="truncate text-[10.5px] text-muted-foreground">{task.assignee?.name ?? "Unassigned"}</span>
                      </div>
                      <div className="mt-1.5 flex items-center gap-1.5">
                        <StatusBadge status={task.status} dot={false} className="px-1.5 py-0 text-[9px]" />
                        {task.messageCount > 0 ? (
                          <span className="ml-auto inline-flex items-center gap-1 text-[10px] text-muted-foreground">
                            <MessageSquare className="h-3 w-3" />{task.messageCount}
                          </span>
                        ) : null}
                      </div>
                    </div>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </aside>

      {/* RIGHT PANE */}
      <section className={cn(
        "min-w-0 flex-1 flex-col bg-muted/20",
        selectedId ? "flex" : "hidden md:flex"
      )}>
        {active ? (
          <TaskWorkspace
            key={selectedTask.id}
            initialTask={selectedTask}
            initialMessages={selectedMessages}
            initialTheme={selectedTheme ?? {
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
            }}
            options={options}
            currentUser={currentUser}
            embedded
          />
        ) : (
          <div className="flex h-full flex-col items-center justify-center px-6 text-center">
            <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-3xl bg-primary/10 text-primary">
              <MessageSquare className="h-7 w-7" />
            </div>
            <h2 className="text-[20px] font-semibold tracking-tight">TaskHub Chat</h2>
            <p className="mt-2 max-w-sm text-[13px] text-muted-foreground">
              Pilih task di panel kiri untuk membuka ruang diskusi. Semua pesan real-time, dengan tema pribadi seperti WhatsApp/Telegram/Discord.
            </p>
            <p className="mt-6 text-[11px] text-muted-foreground/70">
              Default tema: <span className="font-medium text-muted-foreground">WhatsApp</span> ? bisa diganti dari ikon palet di dalam chat.
            </p>
          </div>
        )}
      </section>

      <TaskCreateDialog
        open={createOpen}
        onOpenChange={(open) => { setCreateOpen(open); if (!open) updateParams({ new: null }); }}
        options={options}
        currentUserId={currentUser.id}
        onCreated={(task) => { setCreateOpen(false); router.push(`/tasks?taskId=${task.id}`); router.refresh(); }}
      />
    </div>
  );
}
