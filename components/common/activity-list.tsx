import Link from "next/link";
import {
  CheckCircle2,
  Circle,
  Clock,
  FileUp,
  MessageSquare,
  Pencil,
  Pin,
  Trash2,
  UserPlus,
  UserMinus,
  Repeat,
  Flag,
  Tag,
  XCircle,
  Activity,
} from "lucide-react";
import { UserAvatar } from "@/components/ui/avatar";
import { formatRelative } from "@/lib/client/format";
import { cn } from "@/lib/utils";
import type { ActivityLog } from "@/lib/client/types";

const ACTION_META: Record<
  string,
  { icon: React.ComponentType<{ className?: string }>; tone: string; verb: string }
> = {
  "task.created": { icon: Circle, tone: "text-sky-600 bg-sky-50 dark:bg-sky-950 dark:text-sky-300", verb: "membuat task" },
  "task.updated": { icon: Pencil, tone: "text-slate-600 bg-slate-100 dark:bg-neutral-800 dark:text-neutral-300", verb: "memperbarui task" },
  "task.assigned": { icon: UserPlus, tone: "text-violet-600 bg-violet-50 dark:bg-violet-950/40 dark:text-violet-300", verb: "menugaskan task" },
  "task.reassigned": { icon: Repeat, tone: "text-violet-600 bg-violet-50 dark:bg-violet-950/40 dark:text-violet-300", verb: "mengganti assignee" },
  "task.unassigned": { icon: UserMinus, tone: "text-amber-600 bg-amber-50 dark:bg-amber-950 dark:text-amber-300", verb: "melepas assignee" },
  "task.status_changed": { icon: Clock, tone: "text-amber-600 bg-amber-50 dark:bg-amber-950 dark:text-amber-300", verb: "mengubah status" },
  "task.completed": { icon: CheckCircle2, tone: "text-emerald-600 bg-emerald-50 dark:bg-emerald-950 dark:text-emerald-300", verb: "menyelesaikan task" },
  "task.cancelled": { icon: XCircle, tone: "text-zinc-600 bg-zinc-100 dark:bg-zinc-800 dark:text-zinc-300", verb: "membatalkan task" },
  "task.priority_changed": { icon: Flag, tone: "text-orange-600 bg-orange-50 dark:bg-orange-950 dark:text-orange-300", verb: "mengubah prioritas" },
  "task.deadline_changed": { icon: Clock, tone: "text-orange-600 bg-orange-50 dark:bg-orange-950 dark:text-orange-300", verb: "mengubah deadline" },
  "task.tags_updated": { icon: Tag, tone: "text-violet-600 bg-violet-50 dark:bg-violet-950 dark:text-violet-300", verb: "memperbarui tag" },
  "task.collaborator_added": { icon: UserPlus, tone: "text-teal-600 bg-teal-50 dark:bg-teal-950 dark:text-teal-300", verb: "menambah collaborator" },
  "task.collaborator_removed": { icon: UserMinus, tone: "text-rose-600 bg-rose-50 dark:bg-rose-950 dark:text-rose-300", verb: "menghapus collaborator" },
  "task.deleted": { icon: Trash2, tone: "text-red-600 bg-red-50 dark:bg-red-950 dark:text-red-300", verb: "menghapus task" },
  "message.created": { icon: MessageSquare, tone: "text-emerald-600 bg-emerald-50 dark:bg-emerald-950 dark:text-emerald-300", verb: "mengirim pesan" },
  "message.attachment": { icon: FileUp, tone: "text-sky-600 bg-sky-50 dark:bg-sky-950 dark:text-sky-300", verb: "mengirim attachment" },
  "message.deleted": { icon: Trash2, tone: "text-rose-600 bg-rose-50 dark:bg-rose-950 dark:text-rose-300", verb: "menghapus pesan" },
  "message.pinned": { icon: Pin, tone: "text-amber-600 bg-amber-50 dark:bg-amber-950 dark:text-amber-300", verb: "menyematkan pesan" },
  "message.unpinned": { icon: Pin, tone: "text-slate-600 bg-slate-100 dark:bg-neutral-800 dark:text-neutral-300", verb: "melepas pin pesan" },
};

export function ActivityList({
  items,
  compact = false,
  showTask = false,
}: {
  items: ActivityLog[];
  compact?: boolean;
  showTask?: boolean;
}) {
  if (items.length === 0) {
    return (
      <div className="flex flex-col items-center py-8 text-center">
        <Activity className="mb-2 h-6 w-6 text-muted-foreground/40" />
        <p className="text-[12.5px] font-medium">Belum ada aktivitas</p>
        <p className="text-[11.5px] text-muted-foreground">Riwayat perubahan akan muncul di sini.</p>
      </div>
    );
  }

  return (
    <div className={cn("relative", compact ? "space-y-3" : "space-y-4")}>
      {items.map((item) => {
        const meta =
          ACTION_META[item.action] ?? {
            icon: Activity,
            tone: "text-slate-600 bg-slate-100 dark:bg-neutral-800 dark:text-neutral-300",
            verb: item.action.replace(/[._]/g, " "),
          };
        const Icon = meta.icon;
        const actorName = item.actor?.name ?? "Sistem";

        return (
          <div key={item.id} className="flex gap-2.5">
            <div className="relative flex flex-col items-center">
              <div className={cn("flex h-7 w-7 shrink-0 items-center justify-center rounded-full", meta.tone)}>
                <Icon className="h-3.5 w-3.5" />
              </div>
              <div className="mt-1 w-px flex-1 bg-border last:hidden" />
            </div>
            <div className="min-w-0 flex-1 pb-0.5">
              <p className="text-[12px] leading-snug">
                <span className="font-medium">{actorName}</span>{" "}
                <span className="text-muted-foreground">{meta.verb}</span>
                {showTask && item.task ? (
                  <>
                    {" · "}
                    <Link href={`/tasks/${item.task.id}`} className="font-medium text-primary hover:underline">
                      {item.task.transactionNumber}
                    </Link>
                  </>
                ) : null}
              </p>
              {item.newValue && item.action !== "message.created" && item.action !== "task.assigned" && item.action !== "task.reassigned" ? (
                <p className="mt-0.5 line-clamp-2 text-[11px] text-muted-foreground">{item.newValue}</p>
              ) : null}
              <p className="mt-0.5 text-[10.5px] text-muted-foreground/70">{formatRelative(item.createdAt)}</p>
            </div>
          </div>
        );
      })}
    </div>
  );
}
