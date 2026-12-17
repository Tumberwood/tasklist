"use client";

import * as React from "react";
import { toast } from "sonner";
import { Activity, ChevronLeft, ChevronRight } from "lucide-react";
import { PageHeader, EmptyState } from "@/components/common/page-header";
import { ActivityList } from "@/components/common/activity-list";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { api, errorMessage } from "@/lib/client/api";
import type { ActivityLog } from "@/lib/client/types";

const ALL = "__all__";

const ACTIONS: Array<{ value: string; label: string }> = [
  { value: "task.created", label: "Task dibuat" },
  { value: "task.updated", label: "Task diperbarui" },
  { value: "task.assigned", label: "Task ditugaskan" },
  { value: "task.reassigned", label: "Assignee diganti" },
  { value: "task.unassigned", label: "Assignee dilepas" },
  { value: "task.status_changed", label: "Status berubah" },
  { value: "task.completed", label: "Task selesai" },
  { value: "task.cancelled", label: "Task dibatalkan" },
  { value: "task.priority_changed", label: "Prioritas berubah" },
  { value: "task.deadline_changed", label: "Deadline berubah" },
  { value: "task.tags_updated", label: "Tag diperbarui" },
  { value: "task.collaborator_added", label: "Collaborator ditambah" },
  { value: "task.collaborator_removed", label: "Collaborator dihapus" },
  { value: "task.deleted", label: "Task dihapus" },
  { value: "message.created", label: "Pesan terkirim" },
  { value: "message.attachment", label: "Attachment terkirim" },
  { value: "message.pinned", label: "Pesan disematkan" },
  { value: "message.unpinned", label: "Sematan dilepas" },
  { value: "message.deleted", label: "Pesan dihapus" },
];

type ActivityFeed = {
  items: ActivityLog[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
};

export function ActivityView() {
  const [action, setAction] = React.useState("");
  const [page, setPage] = React.useState(1);
  const [data, setData] = React.useState<ActivityFeed | null>(null);
  const [loading, setLoading] = React.useState(true);

  React.useEffect(() => {
    let cancelled = false;
    setLoading(true);
    const params = new URLSearchParams({ page: String(page), pageSize: "25" });
    if (action) params.set("action", action);
    api
      .get<ActivityFeed>(`/api/activity?${params.toString()}`)
      .then((result) => {
        if (!cancelled) setData(result);
      })
      .catch((error) => {
        if (!cancelled) toast.error(errorMessage(error));
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [action, page]);

  return (
    <div>
      <PageHeader
        title="Activity"
        description="Jejak audit seluruh perubahan task dan percakapan yang dapat Anda akses."
        actions={
          <Select
            value={action || ALL}
            onValueChange={(value) => {
              setAction(value === ALL ? "" : value);
              setPage(1);
            }}
          >
            <SelectTrigger className="w-[210px]">
              <SelectValue placeholder="Semua aktivitas" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL}>Semua aktivitas</SelectItem>
              {ACTIONS.map((item) => (
                <SelectItem key={item.value} value={item.value}>
                  {item.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        }
      />

      {loading && !data ? (
        <Card className="space-y-4 p-5">
          {Array.from({ length: 6 }).map((_, index) => (
            <div key={index} className="flex gap-3">
              <Skeleton className="h-7 w-7 rounded-full" />
              <div className="flex-1 space-y-1.5">
                <Skeleton className="h-3.5 w-1/2" />
                <Skeleton className="h-3 w-1/4" />
              </div>
            </div>
          ))}
        </Card>
      ) : !data || data.items.length === 0 ? (
        <EmptyState
          icon={Activity}
          title="Belum ada aktivitas"
          description="Aktivitas pembuatan task, perubahan status, dan diskusi akan tercatat di sini."
        />
      ) : (
        <Card className={loading ? "p-5 opacity-60" : "p-5"}>
          <ActivityList items={data.items} showTask />
        </Card>
      )}

      {data && data.totalPages > 1 ? (
        <div className="mt-4 flex items-center justify-between">
          <p className="text-[11.5px] text-muted-foreground">
            Halaman {data.page} dari {data.totalPages} · {data.total} aktivitas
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
