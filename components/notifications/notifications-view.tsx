"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  AtSign,
  Bell,
  CalendarClock,
  CheckCheck,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  MessageSquare,
  UserPlus,
  ArrowUpRight,
} from "lucide-react";
import { PageHeader, EmptyState } from "@/components/common/page-header";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { api, errorMessage } from "@/lib/client/api";
import { formatRelative } from "@/lib/client/format";
import { cn } from "@/lib/utils";
import type { NotificationItem, NotificationListResponse } from "@/lib/client/types";

const ICONS: Record<string, React.ComponentType<{ className?: string }>> = {
  TASK_ASSIGNED: UserPlus,
  MESSAGE: MessageSquare,
  MENTION: AtSign,
  DEADLINE: CalendarClock,
  TASK_COMPLETED: CheckCircle2,
  SYSTEM: Bell,
};

export function NotificationsView() {
  const router = useRouter();
  const [data, setData] = React.useState<NotificationListResponse | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [unreadOnly, setUnreadOnly] = React.useState(false);
  const [page, setPage] = React.useState(1);
  const [busy, setBusy] = React.useState(false);

  const load = React.useCallback(async () => {
    setLoading(true);
    try {
      const result = await api.get<NotificationListResponse>(
        `/api/notifications?page=${page}&pageSize=15${unreadOnly ? "&unread=true" : ""}`
      );
      setData(result);
    } catch (error) {
      toast.error(errorMessage(error));
    } finally {
      setLoading(false);
    }
  }, [page, unreadOnly]);

  React.useEffect(() => {
    void load();
  }, [load]);

  const markAll = async () => {
    setBusy(true);
    try {
      await api.post("/api/notifications/read", { all: true });
      toast.success("Semua notifikasi ditandai sudah dibaca.");
      await load();
    } catch (error) {
      toast.error(errorMessage(error));
    } finally {
      setBusy(false);
    }
  };

  const openItem = async (item: NotificationItem) => {
    if (!item.isRead) {
      try {
        await api.post("/api/notifications/read", { ids: [item.id] });
        setData((current) =>
          current
            ? {
                ...current,
                unread: Math.max(0, current.unread - 1),
                items: unreadOnly
                  ? current.items.filter((entry) => entry.id !== item.id)
                  : current.items.map((entry) =>
                      entry.id === item.id ? { ...entry, isRead: true } : entry
                    ),
              }
            : current
        );
      } catch {
        // Navigation still proceeds even if the read flag fails.
      }
    }
    if (item.link) router.push(item.link);
  };

  return (
    <div>
      <PageHeader
        title="Notifications"
        description="Semua pemberitahuan tentang task, pesan, mention, dan deadline Anda."
        actions={
          <Button variant="outline" onClick={() => void markAll()} loading={busy} disabled={!data || data.unread === 0}>
            {busy ? null : <CheckCheck className="h-4 w-4" />}
            Tandai semua dibaca
          </Button>
        }
      />

      <div className="mb-4 flex items-center gap-2">
        <div className="flex rounded-lg border bg-card p-0.5">
          <button
            onClick={() => {
              setUnreadOnly(false);
              setPage(1);
            }}
            className={cn(
              "rounded-md px-3 py-1.5 text-[12px] font-medium transition-colors",
              !unreadOnly ? "bg-primary text-primary-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"
            )}
          >
            Semua
          </button>
          <button
            onClick={() => {
              setUnreadOnly(true);
              setPage(1);
            }}
            className={cn(
              "flex items-center gap-1.5 rounded-md px-3 py-1.5 text-[12px] font-medium transition-colors",
              unreadOnly ? "bg-primary text-primary-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"
            )}
          >
            Belum dibaca
            {data && data.unread > 0 ? (
              <span
                className={cn(
                  "rounded-full px-1.5 text-[10px] font-semibold",
                  unreadOnly ? "bg-white/20" : "bg-primary/10 text-primary"
                )}
              >
                {data.unread}
              </span>
            ) : null}
          </button>
        </div>
        <span className="ml-auto text-[11.5px] text-muted-foreground">
          {data ? `${data.total} notifikasi` : "Memuat…"}
        </span>
      </div>

      {loading && !data ? (
        <Card className="space-y-3 p-4">
          {Array.from({ length: 5 }).map((_, index) => (
            <div key={index} className="flex gap-3">
              <Skeleton className="h-9 w-9 rounded-full" />
              <div className="flex-1 space-y-1.5">
                <Skeleton className="h-3.5 w-2/3" />
                <Skeleton className="h-3 w-1/2" />
              </div>
            </div>
          ))}
        </Card>
      ) : !data || data.items.length === 0 ? (
        <EmptyState
          icon={Bell}
          title={unreadOnly ? "Tidak ada notifikasi belum dibaca" : "Belum ada notifikasi"}
          description="Anda akan menerima notifikasi saat ada task yang ditugaskan, pesan baru, mention, atau deadline mendekat."
        />
      ) : (
        <Card className={cn("overflow-hidden", loading && "opacity-60")}>
          <div className="divide-y">
            {data.items.map((item) => {
              const Icon = ICONS[item.type] ?? Bell;
              return (
                <button
                  key={item.id}
                  onClick={() => void openItem(item)}
                  className={cn(
                    "group flex w-full items-start gap-3 px-4 py-3.5 text-left transition-colors hover:bg-accent/50",
                    !item.isRead && "bg-primary/[0.035]"
                  )}
                >
                  <span
                    className={cn(
                      "mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full",
                      item.isRead ? "bg-muted text-muted-foreground" : "bg-primary/10 text-primary"
                    )}
                  >
                    <Icon className="h-4 w-4" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="flex items-start gap-2">
                      <span className="flex-1 text-[13px] font-medium leading-snug">{item.title}</span>
                      {!item.isRead ? (
                        <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-primary" />
                      ) : null}
                    </span>
                    {item.body ? (
                      <span className="mt-0.5 block text-[12px] text-muted-foreground">{item.body}</span>
                    ) : null}
                    <span className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-[10.5px] text-muted-foreground/80">
                      <span>{formatRelative(item.createdAt)}</span>
                      {item.actor ? <span>· oleh {item.actor.name}</span> : null}
                      {item.task ? (
                        <span className="font-mono">· {item.task.transactionNumber}</span>
                      ) : null}
                    </span>
                  </span>
                  {item.taskId ? (
                    <Link
                      href={`/tasks/${item.taskId}`}
                      onClick={(event) => event.stopPropagation()}
                      className="mt-0.5 hidden shrink-0 items-center gap-1 rounded-md px-2 py-1 text-[11px] font-medium text-primary hover:bg-primary/10 sm:inline-flex"
                    >
                      Buka task <ArrowUpRight className="h-3 w-3" />
                    </Link>
                  ) : null}
                </button>
              );
            })}
          </div>
        </Card>
      )}

      {data && data.totalPages > 1 ? (
        <div className="mt-4 flex items-center justify-between">
          <p className="text-[11.5px] text-muted-foreground">
            Halaman {data.page} dari {data.totalPages}
          </p>
          <div className="flex items-center gap-1">
            <Button
              variant="outline"
              size="icon-sm"
              disabled={page <= 1}
              onClick={() => setPage((value) => Math.max(1, value - 1))}
              aria-label="Halaman sebelumnya"
            >
              <ChevronLeft className="h-4 w-4" />
            </Button>
            <Button
              variant="outline"
              size="icon-sm"
              disabled={page >= data.totalPages}
              onClick={() => setPage((value) => value + 1)}
              aria-label="Halaman berikutnya"
            >
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
