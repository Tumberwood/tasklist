"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Bell,
  CheckCheck,
  MessageSquare,
  UserPlus,
  CalendarClock,
  ArrowRight,
} from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import { id as localeId } from "date-fns/locale";
import { api } from "@/lib/client/api";
import { useSocket } from "@/hooks/use-socket";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { ScrollArea } from "@/components/ui/scroll-area";

type NotificationItem = {
  id: string;
  type: string;
  title: string;
  body: string | null;
  link: string | null;
  taskId: string | null;
  isRead: boolean;
  createdAt: string;
  actor?: { id: string; name: string; avatarPath: string | null } | null;
};

const ICONS: Record<string, React.ComponentType<{ className?: string }>> = {
  TASK_ASSIGNED: UserPlus,
  MESSAGE: MessageSquare,
  DEADLINE: CalendarClock,
  TASK_COMPLETED: CheckCheck,
};

export function NotificationBell({ initialUnread = 0 }: { initialUnread?: number }) {
  const [open, setOpen] = React.useState(false);
  const [items, setItems] = React.useState<NotificationItem[]>([]);
  const [unread, setUnread] = React.useState(initialUnread);
  const [loading, setLoading] = React.useState(false);
  const socket = useSocket();
  const router = useRouter();

  const load = React.useCallback(async () => {
    setLoading(true);
    try {
      const data = await api.get<{ items: NotificationItem[]; unread: number }>(
        "/api/notifications?pageSize=12"
      );
      setItems(data.items);
      setUnread(data.unread);
    } catch {
      // Keep previous list on failure.
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    if (open) void load();
  }, [open, load]);

  React.useEffect(() => {
    if (!socket) return;
    const handler = (payload: { count: number }) => {
      setUnread((value) => value + (payload?.count ?? 1));
      if (open) void load();
    };
    socket.on("notification:new", handler);
    return () => {
      socket.off("notification:new", handler);
    };
  }, [socket, open, load]);

  const markAll = async () => {
    await api.post("/api/notifications/read", { all: true });
    setUnread(0);
    setItems((current) => current.map((item) => ({ ...item, isRead: true })));
  };

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button variant="ghost" size="icon" className="relative" aria-label="Notifikasi">
          <Bell className="h-[18px] w-[18px]" />
          {unread > 0 ? (
            <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-red-500 px-1 text-[9px] font-bold text-white ring-2 ring-background">
              {unread > 9 ? "9+" : unread}
            </span>
          ) : null}
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-[360px] p-0">
        <div className="flex items-center justify-between border-b px-4 py-3">
          <div className="flex items-center gap-2">
            <p className="text-sm font-semibold">Notifications</p>
            {unread > 0 ? (
              <span className="rounded-full bg-primary/10 px-1.5 py-0.5 text-[10px] font-semibold text-primary">
                {unread} baru
              </span>
            ) : null}
          </div>
          {unread > 0 ? (
            <button
              onClick={() => void markAll()}
              className="text-[11px] font-medium text-primary hover:underline"
            >
              Tandai semua dibaca
            </button>
          ) : null}
        </div>

        <ScrollArea className="max-h-[380px]">
          {loading && items.length === 0 ? (
            <div className="space-y-3 p-4">
              {[0, 1, 2].map((i) => (
                <div key={i} className="flex gap-3">
                  <div className="h-8 w-8 animate-pulse rounded-full bg-muted" />
                  <div className="flex-1 space-y-1.5">
                    <div className="h-3 w-3/4 animate-pulse rounded bg-muted" />
                    <div className="h-2.5 w-1/2 animate-pulse rounded bg-muted" />
                  </div>
                </div>
              ))}
            </div>
          ) : items.length === 0 ? (
            <div className="flex flex-col items-center justify-center px-4 py-10 text-center">
              <Bell className="mb-2 h-7 w-7 text-muted-foreground/40" />
              <p className="text-sm font-medium">Belum ada notifikasi</p>
              <p className="text-xs text-muted-foreground">Aktivitas task akan muncul di sini.</p>
            </div>
          ) : (
            <div className="divide-y">
              {items.map((item) => {
                const Icon = ICONS[item.type] ?? Bell;
                return (
                  <Link
                    key={item.id}
                    href={item.link ?? "/notifications"}
                    onClick={() => setOpen(false)}
                    className={cn(
                      "flex gap-3 px-4 py-3 transition-colors hover:bg-accent/60",
                      !item.isRead && "bg-primary/[0.035]"
                    )}
                  >
                    <div
                      className={cn(
                        "flex h-8 w-8 shrink-0 items-center justify-center rounded-full",
                        item.isRead ? "bg-muted text-muted-foreground" : "bg-primary/10 text-primary"
                      )}
                    >
                      <Icon className="h-4 w-4" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-[12.5px] font-medium leading-snug">{item.title}</p>
                      {item.body ? (
                        <p className="mt-0.5 line-clamp-2 text-[11.5px] text-muted-foreground">{item.body}</p>
                      ) : null}
                      <p className="mt-1 text-[10.5px] text-muted-foreground/70">
                        {formatDistanceToNow(new Date(item.createdAt), { addSuffix: true, locale: localeId })}
                      </p>
                    </div>
                    {!item.isRead ? <span className="mt-1.5 h-1.5 w-1.5 rounded-full bg-primary" /> : null}
                  </Link>
                );
              })}
            </div>
          )}
        </ScrollArea>

        <div className="border-t p-2">
          <Button
            variant="ghost"
            size="sm"
            className="w-full text-xs"
            onClick={() => {
              setOpen(false);
              router.push("/notifications");
            }}
          >
            Lihat semua notifikasi <ArrowRight className="h-3.5 w-3.5" />
          </Button>
        </div>
      </PopoverContent>
    </Popover>
  );
}
