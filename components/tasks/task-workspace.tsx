"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  ArrowDown,
  ArrowLeft,
  ChevronLeft,
  Info,
  MessageSquare,
  Palette,
  Pin,
  PinOff,
  Search,
  Settings2,
  WifiOff,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { UserAvatar } from "@/components/ui/avatar";
import { PriorityBadge, StatusBadge } from "@/components/common/task-badges";
import { MessageBubble } from "./message-bubble";
import { ChatComposer } from "./chat-composer";
import { TaskDetailPanel } from "./task-detail-panel";
import { ThemeEditor } from "@/components/chat/theme-editor";
import { chatSurfaceStyle, resolveChatTheme, wallpaperStyle } from "@/components/chat/theme-style";
import { useTheme } from "@/components/theme-provider";
import { useTaskRoom } from "@/hooks/use-socket";
import { api, errorMessage } from "@/lib/client/api";
import { formatDayLabel, formatRelative, formatTime, isSameDay } from "@/lib/client/format";
import { cn } from "@/lib/utils";
import type {
  ChatMessage,
  ChatThemeConfig,
  MessagesResponse,
  OrgOptions,
  TaskDetail,
} from "@/lib/client/types";
import type { SessionUser } from "@/types/auth";

function makeClientId() {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

function normalizeReactionFlags(message: ChatMessage, userName: string): ChatMessage {
  return {
    ...message,
    reactions: (message.reactions ?? []).map((reaction) => ({
      ...reaction,
      reacted: reaction.users.includes(userName),
    })),
  };
}

function withReader(
  message: ChatMessage,
  userId: string,
  patch: { readAt?: string | null; deliveredAt?: string | null },
  myId: string
): ChatMessage {
  const reads = [...(message.reads ?? [])];
  const index = reads.findIndex((r) => r.userId === userId);
  const current = index >= 0 ? reads[index] : { userId, readAt: null, deliveredAt: null };
  const next = {
    userId,
    readAt: patch.readAt ?? current.readAt ?? null,
    deliveredAt: patch.deliveredAt ?? current.deliveredAt ?? null,
  };
  if (index >= 0) reads[index] = next;
  else reads.push(next);

  const otherReads = reads.filter((r) => r.userId !== myId && r.readAt).length;
  const otherDelivered = reads.filter((r) => r.userId !== myId && (r.deliveredAt || r.readAt)).length;
  let status = message.status;
  if (message.sender?.id === myId) {
    status =
      message.otherParticipantCount > 0 && otherReads >= message.otherParticipantCount
        ? "read"
        : message.otherParticipantCount > 0 && otherDelivered >= message.otherParticipantCount
          ? "delivered"
          : "sent";
  }
  return {
    ...message,
    reads,
    readCount: reads.filter((r) => r.readAt).length,
    deliveredCount: reads.filter((r) => r.deliveredAt || r.readAt).length,
    status,
  };
}

function Avatar({ name, avatarPath, className }: { name: string; avatarPath: string | null; className?: string }) {
  return <UserAvatar user={{ id: "", name, avatarPath }} className={className} />;
}

function TypingDots() {
  return (
    <span className="inline-flex items-center gap-1">
      <span className="typing-dot h-1.5 w-1.5 rounded-full bg-current" />
      <span className="typing-dot h-1.5 w-1.5 rounded-full bg-current [animation-delay:.15s]" />
      <span className="typing-dot h-1.5 w-1.5 rounded-full bg-current [animation-delay:.3s]" />
    </span>
  );
}

export function TaskWorkspace({
  initialTask,
  initialMessages,
  initialTheme,
  options,
  currentUser,
  embedded = false,
}: {
  initialTask: TaskDetail;
  initialMessages: MessagesResponse;
  initialTheme: ChatThemeConfig;
  options: OrgOptions | null;
  currentUser: SessionUser;
  embedded?: boolean;
}) {
  const router = useRouter();
  const { socket, presence, typingUsers, connected, setTyping } = useTaskRoom(initialTask.id);

  const [task, setTask] = React.useState<TaskDetail>(initialTask);
  const [messages, setMessages] = React.useState<ChatMessage[]>(initialMessages.messages);
  const [hasMore, setHasMore] = React.useState(initialMessages.hasMore);
  const [theme, setTheme] = React.useState<ChatThemeConfig>(initialTheme);
  const { theme: appTheme } = useTheme();
  const effectiveTheme = React.useMemo(
    () => resolveChatTheme(theme, appTheme),
    [theme, appTheme]
  );
  const [replyTo, setReplyTo] = React.useState<ChatMessage | null>(null);
  const [editing, setEditing] = React.useState<ChatMessage | null>(null);
  const [loadingOlder, setLoadingOlder] = React.useState(false);
  const [newBelow, setNewBelow] = React.useState(false);
  const [highlightId, setHighlightId] = React.useState<string | null>(null);
  const [pinned, setPinned] = React.useState<ChatMessage[]>([]);
  const [themeOpen, setThemeOpen] = React.useState(false);
  const [detailOpen, setDetailOpen] = React.useState(false);
  const [searchOpen, setSearchOpen] = React.useState(false);
  const [searchQuery, setSearchQuery] = React.useState("");
  const [searchResults, setSearchResults] = React.useState<ChatMessage[] | null>(null);
  const [searching, setSearching] = React.useState(false);

  const scrollRef = React.useRef<HTMLDivElement>(null);
  const atBottomRef = React.useRef(true);
  const restoreRef = React.useRef<{ height: number; top: number } | null>(null);
  const lastIdRef = React.useRef<string | null>(
    initialMessages.messages[initialMessages.messages.length - 1]?.id ?? null
  );
  const initialMessageIds = React.useRef(
    new Set(initialMessages.messages.map((message) => message.id))
  );
  const highlightTimer = React.useRef<ReturnType<typeof setTimeout> | null>(null);

  const canSend = currentUser.permissions.includes("chat.send");
  const canUpload = currentUser.permissions.includes("attachment.upload");
  const canDelete = currentUser.permissions.includes("chat.delete");

  const refreshTask = React.useCallback(async () => {
    try {
      const fresh = await api.get<TaskDetail>(`/api/tasks/${initialTask.id}`);
      setTask(fresh);
    } catch (error) {
      toast.error(errorMessage(error));
    }
  }, [initialTask.id]);

  const loadPinned = React.useCallback(async () => {
    try {
      const result = await api.get<MessagesResponse>(
        `/api/tasks/${initialTask.id}/messages?pinned=true&limit=50`
      );
      setPinned(result.messages);
    } catch {
      // Non-critical.
    }
  }, [initialTask.id]);

  const markRead = React.useCallback(
    (lastMessageId?: string) => {
      void api
        .post(`/api/tasks/${initialTask.id}/read`, { lastMessageId: lastMessageId ?? null })
        .catch(() => undefined);
    },
    [initialTask.id]
  );

  const upsertMessage = React.useCallback((incoming: ChatMessage) => {
    setMessages((prev) => {
      const index = prev.findIndex((m) => m.id === incoming.id);
      if (index >= 0) {
        const next = [...prev];
        next[index] = { ...next[index], ...incoming };
        return next;
      }
      if (incoming.clientId && prev.some((m) => m.clientId === incoming.clientId)) {
        return prev;
      }
      return [...prev, incoming].sort(
        (a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
      );
    });
  }, []);

  const jumpToMessage = React.useCallback((messageId: string) => {
    const element = document.getElementById(`message-${messageId}`);
    if (!element) {
      toast.info("Pesan berada di luar riwayat yang sedang dimuat.");
      return;
    }
    element.scrollIntoView({ behavior: "smooth", block: "center" });
    setHighlightId(messageId);
    if (highlightTimer.current) clearTimeout(highlightTimer.current);
    highlightTimer.current = setTimeout(() => setHighlightId(null), 2400);
  }, []);

  // Initial scroll to bottom.
  React.useLayoutEffect(() => {
    const el = scrollRef.current;
    if (el) el.scrollTop = el.scrollHeight;
    atBottomRef.current = true;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Keep scroll position when loading older messages, otherwise follow new messages.
  React.useLayoutEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    if (restoreRef.current) {
      el.scrollTop = el.scrollHeight - restoreRef.current.height + restoreRef.current.top;
      restoreRef.current = null;
      return;
    }
    const last = messages[messages.length - 1];
    const lastId = last?.id ?? null;
    if (lastId !== lastIdRef.current) {
      lastIdRef.current = lastId;
      if (!last) return;
      if (atBottomRef.current || last.sender?.id === currentUser.id) {
        setNewBelow(false);
        el.scrollTo({
          top: el.scrollHeight,
          behavior: last.sender?.id === currentUser.id ? "smooth" : "auto",
        });
      }
    }
  }, [messages, currentUser.id]);

  // Mark visible conversation as read on mount and when the tab becomes visible.
  React.useEffect(() => {
    const last = messages[messages.length - 1];
    if (last) markRead(last.id);
    const onVisible = () => {
      if (document.visibilityState !== "visible") return;
      const current = scrollRef.current;
      const isAtBottom =
        !current || current.scrollHeight - current.scrollTop - current.clientHeight < 120;
      setMessages((prev) => {
        const latest = prev[prev.length - 1];
        if (latest && isAtBottom) markRead(latest.id);
        return prev;
      });
    };
    document.addEventListener("visibilitychange", onVisible);
    window.addEventListener("focus", onVisible);
    return () => {
      document.removeEventListener("visibilitychange", onVisible);
      window.removeEventListener("focus", onVisible);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [markRead]);

  React.useEffect(() => {
    void loadPinned();
  }, [loadPinned]);

  React.useEffect(() => {
    return () => {
      if (highlightTimer.current) clearTimeout(highlightTimer.current);
    };
  }, []);

  // Realtime events.
  React.useEffect(() => {
    if (!socket) return;
    const taskId = initialTask.id;

    const onNew = (payload: { taskId: string; message: ChatMessage }) => {
      if (!payload || payload.taskId !== taskId) return;
      const incoming = normalizeReactionFlags(payload.message, currentUser.name);
      upsertMessage(incoming);
      if (incoming.type === "SYSTEM") return;
      if (incoming.sender?.id !== currentUser.id) {
        if (!atBottomRef.current && document.visibilityState === "visible") setNewBelow(true);
        if (document.visibilityState === "visible") markRead(incoming.id);
      }
    };

    const onUpdated = (payload: { taskId: string; message: ChatMessage }) => {
      if (!payload || payload.taskId !== taskId) return;
      upsertMessage(normalizeReactionFlags(payload.message, currentUser.name));
    };

    const onPinned = (payload: { taskId: string; message: ChatMessage }) => {
      if (!payload || payload.taskId !== taskId) return;
      upsertMessage(normalizeReactionFlags(payload.message, currentUser.name));
      void loadPinned();
    };

    const onRead = (payload: {
      taskId: string;
      userId: string;
      messageIds: string[];
      readAt: string;
    }) => {
      if (!payload || payload.taskId !== taskId || !payload.messageIds?.length) return;
      const ids = new Set(payload.messageIds);
      setMessages((prev) =>
        prev.map((m) =>
          ids.has(m.id) ? withReader(m, payload.userId, { readAt: payload.readAt }, currentUser.id) : m
        )
      );
    };

    const onDelivered = (payload: {
      taskId: string;
      userId: string;
      messageIds: string[];
      deliveredAt: string;
    }) => {
      if (!payload || payload.taskId !== taskId || !payload.messageIds?.length) return;
      const ids = new Set(payload.messageIds);
      setMessages((prev) =>
        prev.map((m) =>
          ids.has(m.id)
            ? withReader(m, payload.userId, { deliveredAt: payload.deliveredAt }, currentUser.id)
            : m
        )
      );
    };

    const onTaskUpdated = (payload: { task?: { id?: string } }) => {
      if (payload?.task?.id && payload.task.id !== taskId) return;
      void refreshTask();
    };

    const onDeleted = (payload: { taskId: string }) => {
      if (payload?.taskId !== taskId) return;
      toast.info("Task ini telah dihapus.");
      router.push("/tasks");
    };

    socket.on("message:new", onNew);
    socket.on("message:updated", onUpdated);
    socket.on("message:pinned", onPinned);
    socket.on("message:reaction", onUpdated);
    socket.on("messages:read", onRead);
    socket.on("messages:delivered", onDelivered);
    socket.on("task:updated", onTaskUpdated);
    socket.on("task:deleted", onDeleted);
    return () => {
      socket.off("message:new", onNew);
      socket.off("message:updated", onUpdated);
      socket.off("message:pinned", onPinned);
      socket.off("message:reaction", onUpdated);
      socket.off("messages:read", onRead);
      socket.off("messages:delivered", onDelivered);
      socket.off("task:updated", onTaskUpdated);
      socket.off("task:deleted", onDeleted);
    };
  }, [
    socket,
    initialTask.id,
    currentUser.id,
    currentUser.name,
    upsertMessage,
    refreshTask,
    loadPinned,
    markRead,
    router,
  ]);

  const onScroll = () => {
    const el = scrollRef.current;
    if (!el) return;
    const atBottom = el.scrollHeight - el.scrollTop - el.clientHeight < 100;
    atBottomRef.current = atBottom;
    if (atBottom && newBelow) setNewBelow(false);
  };

  const loadOlder = async () => {
    const el = scrollRef.current;
    const first = messages[0];
    if (!el || !first || loadingOlder || !hasMore) return;
    setLoadingOlder(true);
    try {
      const result = await api.get<MessagesResponse>(
        `/api/tasks/${initialTask.id}/messages?before=${encodeURIComponent(first.id)}&limit=40`
      );
      if (result.messages.length === 0) {
        setHasMore(false);
        return;
      }
      restoreRef.current = { height: el.scrollHeight, top: el.scrollTop };
      setMessages((prev) => {
        const existing = new Set(prev.map((m) => m.id));
        return [...result.messages.filter((m) => !existing.has(m.id)), ...prev];
      });
      setHasMore(result.hasMore);
    } catch (error) {
      toast.error(errorMessage(error));
    } finally {
      setLoadingOlder(false);
    }
  };

  const send = async (payload: { body: string; attachmentIds: string[] }): Promise<boolean> => {
    try {
      const created = await api.post<ChatMessage>(`/api/tasks/${initialTask.id}/messages`, {
        body: payload.body || null,
        replyToId: replyTo?.id ?? null,
        clientId: makeClientId(),
        attachmentIds: payload.attachmentIds.length ? payload.attachmentIds : undefined,
      });
      upsertMessage(normalizeReactionFlags(created, currentUser.name));
      atBottomRef.current = true;
      requestAnimationFrame(() => {
        const el = scrollRef.current;
        if (el) el.scrollTo({ top: el.scrollHeight, behavior: "smooth" });
      });
      // Instant left-list update (same page) without waiting for socket round-trip.
      window.dispatchEvent(
        new CustomEvent("taskhub:task-activity", {
          detail: {
            taskId: initialTask.id,
            at: created.createdAt ?? new Date().toISOString(),
            body: created.body ?? payload.body ?? null,
            type: created.type ?? "TEXT",
            hasAttachment: (created.attachments?.length ?? payload.attachmentIds.length) > 0,
          },
        })
      );
      return true;
    } catch (error) {
      toast.error(errorMessage(error));
      return false;
    }
  };

  const update = async (payload: { body: string }): Promise<boolean> => {
    if (!editing) return false;
    try {
      const updated = await api.patch<ChatMessage>(
        `/api/tasks/${initialTask.id}/messages/${editing.id}`,
        payload
      );
      upsertMessage(normalizeReactionFlags(updated, currentUser.name));
      setEditing(null);
      return true;
    } catch (error) {
      toast.error(errorMessage(error));
      return false;
    }
  };

  const remove = async (message: ChatMessage) => {
    if (!window.confirm("Hapus pesan ini untuk semua orang?")) return;
    try {
      const updated = await api.delete<ChatMessage>(
        `/api/tasks/${initialTask.id}/messages/${message.id}`
      );
      upsertMessage(updated);
      if (editing?.id === message.id) setEditing(null);
      if (pinned.some((p) => p.id === message.id)) void loadPinned();
      toast.success("Pesan dihapus.");
    } catch (error) {
      toast.error(errorMessage(error));
    }
  };

  const togglePin = async (message: ChatMessage) => {
    try {
      const updated = await api.post<ChatMessage>(
        `/api/tasks/${initialTask.id}/messages/${message.id}/pin`
      );
      upsertMessage(normalizeReactionFlags(updated, currentUser.name));
      void loadPinned();
      toast.success(updated.isPinned ? "Pesan disematkan." : "Sematan pesan dilepas.");
    } catch (error) {
      toast.error(errorMessage(error));
    }
  };

  const react = async (message: ChatMessage, emoji: string) => {
    try {
      const updated = await api.post<ChatMessage>(
        `/api/tasks/${initialTask.id}/messages/${message.id}/reactions`,
        { emoji }
      );
      upsertMessage(normalizeReactionFlags(updated, currentUser.name));
    } catch (error) {
      toast.error(errorMessage(error));
    }
  };

  const runSearch = async (event?: React.FormEvent) => {
    event?.preventDefault();
    const q = searchQuery.trim();
    if (!q) {
      setSearchResults(null);
      return;
    }
    setSearching(true);
    try {
      const result = await api.get<MessagesResponse>(
        `/api/tasks/${initialTask.id}/messages?q=${encodeURIComponent(q)}&limit=50`
      );
      setSearchResults(result.messages);
    } catch (error) {
      toast.error(errorMessage(error));
    } finally {
      setSearching(false);
    }
  };

  const closeSearch = () => {
    setSearchOpen(false);
    setSearchQuery("");
    setSearchResults(null);
  };

  const onlineUsers = presence.filter((user) => user.id !== currentUser.id);
  const typingNames = Object.values(typingUsers).filter((name) => name !== currentUser.name);
  const otherCount = messages[0]?.otherParticipantCount ?? initialMessages.otherParticipantCount;
  const participantCount = otherCount + 1;
  const pinnedLatest = pinned.length > 0 ? pinned[pinned.length - 1] : null;
  const wallpaper = wallpaperStyle(effectiveTheme);

  return (
    <div className={cn("flex min-h-0 flex-col", embedded ? "h-full" : "h-[calc(100dvh-8.5rem)] min-h-[420px]")}>
      {!embedded ? (
        <div className="mb-3 flex shrink-0 flex-wrap items-center gap-x-3 gap-y-2">
          <Button variant="ghost" size="icon-sm" asChild aria-label="Kembali ke daftar task">
            <Link href="/tasks">
              <ArrowLeft className="h-4 w-4" />
            </Link>
          </Button>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-mono text-[11px] font-medium text-muted-foreground">
                {task.transactionNumber}
              </span>
              <StatusBadge status={task.status} />
              <PriorityBadge priority={task.priority} />
              {task.category ? (
                <Badge variant="secondary" className="gap-1.5">
                  <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: task.category.color }} />
                  {task.category.name}
                </Badge>
              ) : null}
            </div>
            <h1 className="mt-1 truncate text-[19px] font-semibold tracking-tight">{task.title}</h1>
          </div>
          <Button variant="outline" size="sm" className="xl:hidden" onClick={() => setDetailOpen(true)}>
            <Settings2 className="h-4 w-4" /> Detail task
          </Button>
        </div>
      ) : null}

      <div className={cn("flex min-h-0 flex-1", embedded ? "gap-0" : "gap-4")}>
        <section className={cn("flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden bg-card", embedded ? "" : "rounded-2xl border shadow-soft")}>
          <header className="flex shrink-0 items-center gap-3 border-b bg-card/90 px-4 py-3 backdrop-blur">
            {embedded ? (
              <Button variant="ghost" size="icon-sm" className="lg:hidden shrink-0" asChild aria-label="Kembali">
                <Link href="/tasks"><ArrowLeft className="h-4 w-4" /></Link>
              </Button>
            ) : null}
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
              <MessageSquare className="h-4 w-4" />
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-[13.5px] font-semibold">{embedded ? task.title : "Ruang diskusi task"}</p>
              <div className="mt-0.5 flex min-w-0 items-center gap-1.5 text-[11px] text-muted-foreground">
                {!connected ? (
                  <span className="flex items-center gap-1 text-amber-600 dark:text-amber-400">
                    <WifiOff className="h-3 w-3" /> Menyambungkan…
                  </span>
                ) : typingNames.length > 0 ? (
                  <span className="flex items-center gap-1.5 text-primary">
                    <TypingDots />
                    <span className="truncate">{typingNames.slice(0, 2).join(", ")} sedang mengetik…</span>
                  </span>
                ) : onlineUsers.length > 0 ? (
                  <>
                    <span className="relative flex -space-x-1.5">
                      {onlineUsers.slice(0, 3).map((user) => (
                        <Avatar
                          key={user.id}
                          name={user.name}
                          avatarPath={user.avatarPath}
                          className="h-4 w-4 ring-2 ring-card transition-transform duration-200 hover:z-10 hover:scale-110"
                        />
                      ))}
                      <span className="absolute -bottom-0.5 right-0 h-2 w-2 rounded-full bg-emerald-500 ring-2 ring-card motion-safe:animate-presence-pulse" />
                    </span>
                    <span className="truncate">
                      {onlineUsers.slice(0, 2).map((u) => u.name.split(" ")[0]).join(", ")}
                      {onlineUsers.length > 2 ? ` +${onlineUsers.length - 2}` : ""} online
                    </span>
                  </>
                ) : (
                  <span>{participantCount} peserta ruang</span>
                )}
                <span className="text-muted-foreground/50">·</span>
                <span>{messages.length} pesan dimuat</span>
              </div>
            </div>

            <div className="flex items-center gap-0.5">
              <Button
                variant="ghost"
                size="icon-sm"
                title="Cari pesan"
                aria-label="Cari pesan"
                onClick={() => (searchOpen ? closeSearch() : setSearchOpen(true))}
                className={cn(searchOpen && "bg-accent text-foreground")}
              >
                <Search className="h-4 w-4" />
              </Button>
              <Popover>
                <PopoverTrigger asChild>
                  <Button variant="ghost" size="icon-sm" title="Pesan disematkan" aria-label="Pesan disematkan">
                    <Pin className="h-4 w-4" />
                  </Button>
                </PopoverTrigger>
                <PopoverContent align="end" className="w-[340px] p-0">
                  <div className="flex items-center justify-between border-b px-3 py-2.5">
                    <p className="text-[12.5px] font-semibold">Pesan disematkan</p>
                    <span className="text-[10.5px] text-muted-foreground">{pinned.length}</span>
                  </div>
                  <div className="scrollbar-thin max-h-[320px] overflow-y-auto p-1.5">
                    {pinned.length === 0 ? (
                      <p className="px-2 py-6 text-center text-[11.5px] text-muted-foreground">
                        Belum ada pesan yang disematkan.
                      </p>
                    ) : (
                      pinned
                        .slice()
                        .reverse()
                        .map((message) => (
                          <button
                            key={message.id}
                            onClick={() => jumpToMessage(message.id)}
                            className="block w-full rounded-lg px-2 py-2 text-left transition-colors hover:bg-accent"
                          >
                            <p className="text-[10.5px] font-semibold text-primary">
                              {message.sender?.name ?? "Sistem"}
                            </p>
                            <p className="line-clamp-2 text-[11.5px] text-muted-foreground">
                              {message.body || "Attachment"}
                            </p>
                            <p className="mt-0.5 text-[9.5px] text-muted-foreground/70">
                              {formatRelative(message.createdAt)}
                            </p>
                          </button>
                        ))
                    )}
                  </div>
                </PopoverContent>
              </Popover>
              <Button
                variant="ghost"
                size="icon-sm"
                title="Tema chat saya"
                aria-label="Tema chat saya"
                onClick={() => setThemeOpen(true)}
              >
                <Palette className="h-4 w-4" />
              </Button>
              <Button variant="ghost" size="icon-sm" title="Detail / Aktivitas" aria-label="Detail task" onClick={() => setDetailOpen(true)}>
                <Info className="h-4 w-4" />
              </Button>
            </div>
          </header>

          {searchOpen ? (
            <div className="border-b bg-muted/30 px-3 py-2.5">
              <form onSubmit={runSearch} className="flex items-center gap-2">
                <div className="relative flex-1">
                  <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
                  <input
                    autoFocus
                    value={searchQuery}
                    onChange={(event) => setSearchQuery(event.target.value)}
                    placeholder="Cari isi pesan di ruang ini…"
                    className="h-8 w-full rounded-lg border border-input bg-background pl-8 pr-3 text-[12.5px] outline-none focus:border-ring focus:ring-2 focus:ring-ring/30"
                  />
                </div>
                <Button type="submit" size="sm" loading={searching}>
                  Cari
                </Button>
                <Button type="button" size="icon-sm" variant="ghost" onClick={closeSearch} aria-label="Tutup pencarian">
                  <X className="h-4 w-4" />
                </Button>
              </form>
              {searchResults ? (
                <div className="scrollbar-thin mt-2 max-h-[170px] space-y-1 overflow-y-auto">
                  {searchResults.length === 0 ? (
                    <p className="px-1 py-2 text-[11.5px] text-muted-foreground">
                      Tidak ada pesan yang cocok dengan “{searchQuery.trim()}”.
                    </p>
                  ) : (
                    searchResults
                      .slice()
                      .reverse()
                      .map((message) => (
                        <button
                          key={message.id}
                          onClick={() => {
                            closeSearch();
                            setTimeout(() => jumpToMessage(message.id), 60);
                          }}
                          className="flex w-full items-start gap-2 rounded-lg px-2 py-1.5 text-left transition-colors hover:bg-accent"
                        >
                          <div className="min-w-0 flex-1">
                            <p className="text-[10.5px] font-semibold text-primary">
                              {message.sender?.name ?? "Sistem"}{" "}
                              <span className="font-normal text-muted-foreground">
                                · {formatRelative(message.createdAt)}
                              </span>
                            </p>
                            <p className="line-clamp-2 text-[11.5px] text-muted-foreground">
                              {message.body || "Attachment"}
                            </p>
                          </div>
                        </button>
                      ))
                  )}
                </div>
              ) : null}
            </div>
          ) : null}

          {pinnedLatest ? (
            <div className="flex items-center gap-2 border-b bg-amber-50/70 px-4 py-2 motion-safe:animate-slide-in dark:bg-amber-950/25">
              <Pin className="h-3.5 w-3.5 shrink-0 text-amber-600 dark:text-amber-400" />
              <button
                onClick={() => jumpToMessage(pinnedLatest.id)}
                className="min-w-0 flex-1 truncate text-left text-[11.5px] text-amber-800 hover:underline dark:text-amber-200"
              >
                <span className="font-semibold">{pinnedLatest.sender?.name ?? "Sistem"}:</span>{" "}
                {pinnedLatest.body || "Attachment"}
              </button>
              {pinned.length > 1 ? (
                <span className="shrink-0 rounded-full bg-amber-200/70 px-1.5 py-0.5 text-[9.5px] font-semibold text-amber-800 dark:bg-amber-900/60 dark:text-amber-200">
                  +{pinned.length - 1}
                </span>
              ) : null}
              <button
                onClick={() => void togglePin(pinnedLatest)}
                className="shrink-0 rounded p-0.5 text-amber-700/70 hover:text-amber-900 dark:text-amber-300/70 dark:hover:text-amber-100"
                title="Lepas sematan"
              >
                <PinOff className="h-3.5 w-3.5" />
              </button>
            </div>
          ) : null}

          <div
            ref={scrollRef}
            onScroll={onScroll}
            className="scrollbar-thin relative min-h-0 flex-1 overflow-y-auto"
            style={chatSurfaceStyle(effectiveTheme)}
          >
            {wallpaper ? (
              <div className="pointer-events-none absolute inset-0" style={wallpaper} />
            ) : null}
            <div className="relative z-10 flex flex-col gap-2 px-3 py-4 sm:px-5">
              {hasMore ? (
                <div className="flex justify-center pb-1">
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => void loadOlder()}
                    loading={loadingOlder}
                    className="h-7 rounded-full text-[11px]"
                  >
                    {loadingOlder ? null : <ChevronLeft className="h-3.5 w-3.5 rotate-90" />}
                    Muat pesan sebelumnya
                  </Button>
                </div>
              ) : (
                <div className="pb-1 text-center text-[10px] uppercase tracking-wide text-foreground/40">
                  Awal percakapan
                </div>
              )}

              {messages.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-14 text-center">
                  <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-black/[0.06] text-foreground/60">
                    <MessageSquare className="h-5 w-5" />
                  </div>
                  <p className="text-[13px] font-medium text-foreground/80">Belum ada pesan</p>
                  <p className="mt-1 max-w-xs text-[11.5px] text-foreground/55">
                    Mulai diskusi tentang task ini. Semua peserta akan menerima pesan secara real-time.
                  </p>
                </div>
              ) : (
                messages.map((message, index) => {
                  const previous = messages[index - 1];
                  const showDate =
                    !previous || !isSameDay(previous.createdAt, message.createdAt);
                  return (
                    <React.Fragment key={message.id}>
                      {showDate ? (
                        <div className="my-2 flex items-center justify-center">
                          <span className="rounded-full bg-black/[0.08] px-3 py-1 text-[10px] font-medium text-foreground/60 backdrop-blur-sm">
                            {formatDayLabel(message.createdAt)}
                          </span>
                        </div>
                      ) : null}
                      <MessageBubble
                        message={message}
                        mine={message.sender?.id === currentUser.id}
                        theme={effectiveTheme}
                        canDelete={canDelete}
                        onReply={(target) => {
                          setEditing(null);
                          setReplyTo(target);
                        }}
                        onEdit={(target) => {
                          setReplyTo(null);
                          setEditing(target);
                        }}
                        onDelete={(target) => void remove(target)}
                        onPin={(target) => void togglePin(target)}
                        onReact={(target, emoji) => void react(target, emoji)}
                        highlighted={highlightId === message.id}
                        entering={!initialMessageIds.current.has(message.id)}
                      />
                    </React.Fragment>
                  );
                })
              )}
            </div>

            {newBelow ? (
              <button
                onClick={() => {
                  const el = scrollRef.current;
                  if (el) el.scrollTo({ top: el.scrollHeight, behavior: "smooth" });
                  setNewBelow(false);
                }}
                className="sticky bottom-3 left-1/2 z-20 mx-auto flex -translate-x-1/2 items-center gap-1.5 rounded-full bg-primary px-3 py-1.5 text-[11px] font-medium text-primary-foreground shadow-float transition-transform hover:scale-[1.03] active:scale-95 motion-safe:animate-pop-in"
              >
                <ArrowDown className="h-3.5 w-3.5" /> Pesan baru
              </button>
            ) : null}
          </div>

          {typingNames.length > 0 && connected ? (
            <div className="flex items-center gap-2 border-t bg-card/80 px-4 py-1.5 text-[11px] text-muted-foreground motion-safe:animate-fade-in">
              <TypingDots />
              <span className="truncate">{typingNames.slice(0, 2).join(", ")} sedang mengetik…</span>
            </div>
          ) : null}

          <div className="shrink-0">
            <ChatComposer
              taskId={task.id}
              canSend={canSend}
              canUpload={canUpload}
              replyTo={replyTo}
              editing={editing}
              onCancelReply={() => setReplyTo(null)}
              onCancelEdit={() => setEditing(null)}
              onSend={send}
              onUpdate={update}
              setTyping={setTyping}
            />
          </div>
        </section>


      </div>

      <Sheet open={detailOpen} onOpenChange={setDetailOpen}>
        <SheetContent side="right" className="w-full max-w-[420px] p-0 sm:max-w-[420px]">
          <SheetTitle className="sr-only">Detail task</SheetTitle>
          <div className="h-full pt-12">
            <TaskDetailPanel
              task={task}
              options={options}
              currentUser={currentUser}
              onRefresh={refreshTask}
            />
          </div>
        </SheetContent>
      </Sheet>

      <Dialog open={themeOpen} onOpenChange={setThemeOpen}>
        <DialogContent className="max-w-6xl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Palette className="h-4 w-4 text-primary" /> Tema chat pribadi
            </DialogTitle>
            <DialogDescription>
              Kustomisasi tampilan chat untuk task ini. Tema hanya berlaku untuk akun Anda dan tidak
              memengaruhi peserta lain.
            </DialogDescription>
          </DialogHeader>
          <ThemeEditor
            taskId={task.id}
            onSaved={(config) => setTheme(config)}
          />
        </DialogContent>
      </Dialog>
    </div>
  );
}
