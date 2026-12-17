"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { toast } from "sonner";
import { CheckCircle2, MoreHorizontal, MessageSquare, Plus, Search, Trash2, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { StatusBadge } from "@/components/common/task-badges";
import { TaskWorkspace } from "@/components/tasks/task-workspace";
import { TaskCreateDialog } from "@/components/tasks/task-create-dialog";
import { api, errorMessage } from "@/lib/client/api";
import { formatRelative } from "@/lib/client/format";
import { TASK_STATUS_META, TASK_STATUSES } from "@/lib/constants";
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
import { useSocket } from "@/hooks/use-socket";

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
  const [pendingDelete, setPendingDelete] = React.useState<ApiTask | null>(null);
  const [deletingId, setDeletingId] = React.useState<string | null>(null);
  const [statusBusyId, setStatusBusyId] = React.useState<string | null>(null);

  const canDelete = currentUser.permissions.includes("task.delete");
  const canUpdate = currentUser.permissions.includes("task.update");
  const socket = useSocket();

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

  const upsertTaskInList = React.useCallback((task: ApiTask) => {
    setList((current) => {
      const exists = current.items.some((item) => item.id === task.id);
      const nextItems = exists
        ? current.items.map((item) => (item.id === task.id ? { ...item, ...task } : item))
        : [task, ...current.items];
      nextItems.sort((a, b) => new Date(b.lastActivityAt).getTime() - new Date(a.lastActivityAt).getTime());
      return {
        ...current,
        items: nextItems,
        total: exists ? current.total : current.total + 1,
      };
    });
  }, []);

  const patchTaskInList = React.useCallback((taskId: string, patch: Partial<ApiTask>) => {
    setList((current) => {
      const items = current.items.map((item) => (item.id === taskId ? { ...item, ...patch } : item));
      items.sort((a, b) => new Date(b.lastActivityAt).getTime() - new Date(a.lastActivityAt).getTime());
      return { ...current, items };
    });
  }, []);

  React.useEffect(() => {
    const ctrl = new AbortController();
    setLoading(true);
    api.get<TaskListResponse>(`/api/tasks?${queryString}`, { signal: ctrl.signal })
      .then(setList)
      .catch(() => {})
      .finally(() => { if (!ctrl.signal.aborted) setLoading(false); });
    return () => ctrl.abort();
  }, [queryString]);

  // Realtime: keep left list in sync (status/assignment/delete/message preview) without reload.
  React.useEffect(() => {
    if (!socket) return;

    const onCreated = (payload: { task?: ApiTask }) => {
      const task = payload?.task;
      if (!task) return;
      // Refetch so scope/status filters remain authoritative.
      void api.get<TaskListResponse>(`/api/tasks?${queryString}`).then(setList).catch(() => {});
    };
    const onUpdated = (payload: { task?: Partial<ApiTask> & { id: string } }) => {
      const task = payload?.task;
      if (!task?.id) return;
      patchTaskInList(task.id, task as Partial<ApiTask>);
      // ensure ordering/visibility stays correct for filtered views
      void api.get<TaskListResponse>(`/api/tasks?${queryString}`).then(setList).catch(() => {});
    };
    const onDeleted = (payload: { taskId?: string }) => {
      const taskId = payload?.taskId;
      if (!taskId) return;
      setList((current) => ({
        ...current,
        total: Math.max(0, current.total - (current.items.some((t) => t.id === taskId) ? 1 : 0)),
        items: current.items.filter((t) => t.id !== taskId),
      }));
      if (selectedId === taskId) updateParams({ taskId: null });
    };
    const onMessage = (payload: { taskId?: string; message?: { createdAt?: string; body?: string | null; type?: string; sender?: { id?: string; name?: string } | null; attachments?: unknown[] } }) => {
      const taskId = payload?.taskId;
      if (!taskId) return;
      setList((current) => {
        const exists = current.items.some((t) => t.id === taskId);
        if (!exists) return current;
        const nowIso = payload.message?.createdAt ?? new Date().toISOString();
        const fromSelf = payload.message?.sender?.id === currentUser.id;
        const isOpen = selectedId === taskId;
        const items = current.items.map((t) => {
          if (t.id !== taskId) return t;
          const nextUnread = fromSelf || isOpen ? 0 : ((t.unreadCount ?? 0) + 1);
          return {
            ...t,
            lastActivityAt: nowIso,
            messageCount: (t.messageCount ?? 0) + 1,
            unreadCount: nextUnread,
            lastMessage: {
              body: payload.message?.body ?? null,
              type: (payload.message?.type as ApiTask["lastMessage"] extends infer LM ? (LM extends { type: infer T } ? T : never) : never) ?? "TEXT",
              createdAt: nowIso,
              sender: payload.message?.sender?.id && payload.message?.sender?.name
                ? { id: payload.message.sender.id, name: payload.message.sender.name }
                : null,
              hasAttachment: Array.isArray(payload.message?.attachments) && payload.message!.attachments!.length > 0,
            } as NonNullable<ApiTask["lastMessage"]>,
          };
        });
        items.sort((a, b) => new Date(b.lastActivityAt).getTime() - new Date(a.lastActivityAt).getTime());
        return { ...current, items };
      });
      // if user is viewing this task, mark read server-side so unread stays accurate after refresh
      if (selectedId === taskId) {
        void api.post(`/api/tasks/${taskId}/read`, {}).catch(() => undefined);
      }
    };

    socket.on("task:created", onCreated);
    socket.on("task:updated", onUpdated);
    socket.on("task:deleted", onDeleted);
    socket.on("message:new", onMessage);
    return () => {
      socket.off("task:created", onCreated);
      socket.off("task:updated", onUpdated);
      socket.off("task:deleted", onDeleted);
      socket.off("message:new", onMessage);
    };
  }, [socket, queryString, patchTaskInList, selectedId, updateParams]);

  // Instant local update when user sends a chat message in the open workspace.
  React.useEffect(() => {
    const onLocalActivity = (event: Event) => {
      const detail = (event as CustomEvent<{ taskId?: string; at?: string; body?: string | null; type?: string; hasAttachment?: boolean }>).detail;
      const taskId = detail?.taskId;
      if (!taskId) return;
      const nowIso = detail.at ?? new Date().toISOString();
      setList((current) => {
        const exists = current.items.some((t) => t.id === taskId);
        if (!exists) return current;
        const items = current.items.map((t) =>
          t.id === taskId
            ? {
                ...t,
                lastActivityAt: nowIso,
                unreadCount: 0,
                lastMessage: {
                  body: detail.body ?? null,
                  type: (detail.type as any) ?? "TEXT",
                  createdAt: nowIso,
                  sender: { id: currentUser.id, name: currentUser.name },
                  hasAttachment: Boolean(detail.hasAttachment),
                },
              }
            : t
        );
        items.sort((a, b) => new Date(b.lastActivityAt).getTime() - new Date(a.lastActivityAt).getTime());
        return { ...current, items };
      });
    };
    window.addEventListener("taskhub:task-activity", onLocalActivity as EventListener);
    return () => window.removeEventListener("taskhub:task-activity", onLocalActivity as EventListener);
  }, [currentUser.id, currentUser.name]);

  const openTask = (id: string) => {
    updateParams({ taskId: id });
    setMobileShowList(false);
    setList((current) => ({
      ...current,
      items: current.items.map((t) => (t.id === id ? { ...t, unreadCount: 0 } : t)),
    }));
  };

  const changeTaskStatus = async (task: ApiTask, nextStatus: string) => {
    if (task.status === nextStatus || statusBusyId) return;
    setStatusBusyId(task.id);
    try {
      const updated = await api.post<ApiTask>(`/api/tasks/${task.id}/status`, { status: nextStatus });
      patchTaskInList(task.id, { status: updated.status, updatedAt: updated.updatedAt, lastActivityAt: updated.lastActivityAt });
      toast.success("Status task diperbarui.", {
        description: `${task.transactionNumber} → ${TASK_STATUS_META[updated.status as keyof typeof TASK_STATUS_META]?.label ?? updated.status}`,
      });
      router.refresh();
    } catch (error) {
      toast.error(errorMessage(error));
    } finally {
      setStatusBusyId(null);
    }
  };

  const removeTask = async () => {
    const target = pendingDelete;
    if (!target) return;
    setDeletingId(target.id);
    setPendingDelete(null);
    try {
      await api.delete(`/api/tasks/${target.id}`);
      window.setTimeout(() => {
        setList((current) => ({
          ...current,
          total: Math.max(0, current.total - 1),
          items: current.items.filter((task) => task.id !== target.id),
        }));
      }, 180);
      if (selectedId === target.id) updateParams({ taskId: null });
      toast.success("Task dihapus.", {
        description: `${target.transactionNumber} disembunyikan dari daftar.`,
      });
      router.refresh();
    } catch (error) {
      toast.error(errorMessage(error));
    } finally {
      window.setTimeout(() => setDeletingId(null), 220);
    }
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
          {loading && list.items.length === 0 ? (
            <div className="space-y-px" aria-busy="true" aria-label="Memuat task">
              {[0, 1, 2, 3, 4].map((item) => (
                <div key={item} className="flex items-start gap-3 px-4 py-3">
                  <div className="h-10 w-10 shrink-0 animate-pulse rounded-full bg-muted" />
                  <div className="flex-1 space-y-2">
                    <div className="h-3 w-3/4 animate-pulse rounded bg-muted" />
                    <div className="h-2.5 w-1/2 animate-pulse rounded bg-muted/70" />
                    <div className="h-4 w-20 animate-pulse rounded bg-muted/60" />
                  </div>
                </div>
              ))}
            </div>
          ) : list.items.length === 0 ? (
            <div className="flex flex-col items-center justify-center px-6 py-16 text-center">
              <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-2xl bg-muted text-muted-foreground">
                <MessageSquare className="h-5 w-5" />
              </div>
              <p className="text-[13px] font-medium">Tidak ada task</p>
              <p className="mt-1 text-[11.5px] text-muted-foreground">Buat task baru atau ubah filter.</p>
            </div>
          ) : (
            <ul className="divide-y divide-border/60">
              {list.items.map((task) => {
                const selected = selectedId === task.id;
                return (
                  <li
                    key={task.id}
                    className={cn(
                      "group relative overflow-hidden transition-all duration-200",
                      deletingId === task.id && "max-h-0 -translate-x-3 opacity-0"
                    )}
                  >
                    <button
                      onClick={() => openTask(task.id)}
                      className={cn(
                        "relative flex w-full items-start gap-3 py-3 pl-4 pr-11 text-left transition-colors hover:bg-accent/50",
                        selected && "bg-primary/[0.06] hover:bg-primary/[0.08]"
                      )}
                    >
                      <span
                        className={cn(
                          "absolute inset-y-2 left-0 w-0.5 rounded-full bg-primary transition-transform duration-200",
                          selected ? "scale-y-100" : "scale-y-0 group-hover:scale-y-100"
                        )}
                      />
                      <span
                        className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-[11px] font-bold uppercase transition-transform duration-200 group-hover:scale-105"
                        style={{ backgroundColor: `${task.category?.color ?? "#6366f1"}18`, color: task.category?.color ?? "#6366f1" }}
                      >
                        {(task.category?.name ?? task.title).slice(0, 2)}
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-baseline justify-between gap-2">
                          <p className={cn("truncate text-[13px] font-medium", selected && "text-primary")}>{task.title}</p>
                          <span className="shrink-0 text-[10px] text-muted-foreground">{formatRelative(task.lastActivityAt)}</span>
                        </div>
                        <div className="mt-0.5 flex items-center gap-1.5">
                          <span className="truncate font-mono text-[10px] text-muted-foreground">{task.transactionNumber}</span>
                          <span className="text-muted-foreground/40">·</span>
                          <span className="truncate text-[10.5px] text-muted-foreground">{task.assignee?.name ?? "Unassigned"}</span>
                        </div>
                        <div className="mt-1 flex items-center gap-2">
                          <p className={cn(
                            "min-w-0 flex-1 truncate text-[11.5px]",
                            (task.unreadCount ?? 0) > 0 ? "font-medium text-foreground" : "text-muted-foreground"
                          )}>
                            {(() => {
                              const m = (task as ApiTask & { lastMessage?: { body: string | null; type: string; sender?: { id: string; name: string } | null; hasAttachment?: boolean } | null }).lastMessage;
                              if (!m) return "Belum ada pesan";
                              const who = m.sender?.id === currentUser.id ? "Anda" : (m.sender?.name?.split(" ")[0] ?? "Sistem");
                              const body = m.body?.trim() || (m.hasAttachment ? "Mengirim lampiran" : m.type === "IMAGE" ? "Mengirim gambar" : m.type === "FILE" ? "Mengirim file" : "Pesan");
                              return `${who}: ${body}`;
                            })()}
                          </p>
                          {(task.unreadCount ?? 0) > 0 ? (
                            <span className="inline-flex h-[18px] min-w-[18px] shrink-0 items-center justify-center rounded-full bg-primary px-1 text-[10px] font-semibold leading-none text-primary-foreground">
                              {(task.unreadCount ?? 0) > 99 ? "99+" : task.unreadCount}
                            </span>
                          ) : task.messageCount > 0 ? (
                            <span className="ml-auto inline-flex shrink-0 items-center gap-1 text-[10px] text-muted-foreground">
                              <MessageSquare className="h-3 w-3" />{task.messageCount}
                            </span>
                          ) : null}
                        </div>
                        <div className="mt-1.5 flex items-center gap-1.5">
                          <StatusBadge status={task.status} dot={false} className="px-1.5 py-0 text-[9px]" />
                        </div>
                      </div>
                    </button>
                    {(canUpdate || canDelete) ? (
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button
                            variant="ghost"
                            size="icon-sm"
                            aria-label={`Aksi task ${task.transactionNumber}`}
                            className="absolute right-2 top-2.5 h-7 w-7 opacity-0 transition-opacity duration-150 focus-visible:opacity-100 group-hover:opacity-100 data-[state=open]:opacity-100"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <MoreHorizontal className="h-4 w-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end" className="w-52">
                          {canUpdate ? (
                            <DropdownMenuSub>
                              <DropdownMenuSubTrigger disabled={statusBusyId === task.id}>
                                <CheckCircle2 className="h-3.5 w-3.5" /> Ubah status
                              </DropdownMenuSubTrigger>
                              <DropdownMenuSubContent className="w-44">
                                <DropdownMenuLabel className="text-[11px]">Status task</DropdownMenuLabel>
                                <DropdownMenuSeparator />
                                {TASK_STATUSES.map((statusValue) => (
                                  <DropdownMenuItem
                                    key={statusValue}
                                    disabled={statusBusyId === task.id || task.status === statusValue}
                                    onSelect={() => void changeTaskStatus(task, statusValue)}
                                  >
                                    <span className={cn("mr-2 inline-block h-1.5 w-1.5 rounded-full", task.status === statusValue ? "bg-primary" : "bg-muted-foreground/30")} />
                                    {TASK_STATUS_META[statusValue].label}
                                  </DropdownMenuItem>
                                ))}
                              </DropdownMenuSubContent>
                            </DropdownMenuSub>
                          ) : null}
                          {canUpdate && canDelete ? <DropdownMenuSeparator /> : null}
                          {canDelete ? (
                            <DropdownMenuItem
                              className="text-destructive focus:text-destructive"
                              onSelect={() => setPendingDelete(task)}
                            >
                              <Trash2 className="h-3.5 w-3.5" /> Hapus task
                            </DropdownMenuItem>
                          ) : null}
                        </DropdownMenuContent>
                      </DropdownMenu>
                    ) : null}
                  </li>
                );
              })}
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

      <AlertDialog
        open={Boolean(pendingDelete)}
        onOpenChange={(open) => { if (!open) setPendingDelete(null); }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Hapus task ini?</AlertDialogTitle>
            <AlertDialogDescription>
              <span className="font-medium text-foreground">{pendingDelete?.transactionNumber}</span> akan
              disembunyikan dari daftar dan ruang diskusi. Data tetap tersimpan sebagai arsip.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Batal</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => void removeTask()}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              <Trash2 className="h-4 w-4" /> Hapus task
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <TaskCreateDialog
        open={createOpen}
        onOpenChange={(open) => { setCreateOpen(open); if (!open) updateParams({ new: null }); }}
        options={options}
        currentUserId={currentUser.id}
        onCreated={(task) => {
          setCreateOpen(false);
          upsertTaskInList(task);
          updateParams({ taskId: task.id, new: null });
          setMobileShowList(false);
          router.refresh();
        }}
      />
    </div>
  );
}
