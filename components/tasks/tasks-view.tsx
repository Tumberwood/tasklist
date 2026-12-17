"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import {
  CalendarClock,
  ChevronLeft,
  ChevronRight,
  Filter,
  ListTodo,
  MessageSquare,
  Plus,
  Search,
  SlidersHorizontal,
  X,
} from "lucide-react";
import { PageHeader, EmptyState } from "@/components/common/page-header";
import { PriorityBadge, StatusBadge } from "@/components/common/task-badges";
import { AvatarStack } from "@/components/common/user-chip";
import { UserAvatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { TaskCreateDialog } from "./task-create-dialog";
import { api, errorMessage } from "@/lib/client/api";
import { dueMeta } from "@/lib/client/format";
import { TASK_PRIORITIES, TASK_PRIORITY_META, TASK_STATUSES, TASK_STATUS_META } from "@/lib/constants";
import { cn } from "@/lib/utils";
import type { ApiTask, OrgOptions, TaskListResponse } from "@/lib/client/types";

const ALL = "__all__";

const SCOPES = [
  { value: "all", label: "Semua" },
  { value: "mine", label: "Terkait saya" },
  { value: "assigned", label: "Ditugaskan" },
  { value: "collaborating", label: "Kolaborasi" },
] as const;

const SORTS = [
  { value: "newest", label: "Terbaru" },
  { value: "updated", label: "Aktivitas terakhir" },
  { value: "priority", label: "Prioritas" },
  { value: "deadline", label: "Deadline" },
  { value: "oldest", label: "Terlama" },
] as const;

export function TasksView({ currentUserId }: { currentUserId?: string } = {}) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const q = searchParams.get("q") ?? "";
  const status = searchParams.get("status") ?? "";
  const priority = searchParams.get("priority") ?? "";
  const scope = searchParams.get("scope") ?? "all";
  const sort = searchParams.get("sort") ?? "newest";
  const overdue = searchParams.get("overdue") === "true";
  const page = Math.max(1, Number(searchParams.get("page") ?? 1));
  const newParam = searchParams.get("new") === "1";

  const [search, setSearch] = React.useState(q);
  const [data, setData] = React.useState<TaskListResponse | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [options, setOptions] = React.useState<OrgOptions | null>(null);
  const [createOpen, setCreateOpen] = React.useState(newParam);

  React.useEffect(() => {
    setSearch(q);
  }, [q]);

  React.useEffect(() => {
    if (newParam) setCreateOpen(true);
  }, [newParam]);

  const updateParams = React.useCallback(
    (updates: Record<string, string | null>) => {
      const next = new URLSearchParams(searchParams.toString());
      for (const [key, value] of Object.entries(updates)) {
        if (!value) next.delete(key);
        else next.set(key, value);
      }
      if (!("page" in updates)) next.delete("page");
      const query = next.toString();
      router.replace(query ? `${pathname}?${query}` : pathname, { scroll: false });
    },
    [pathname, router, searchParams]
  );

  React.useEffect(() => {
    const timer = setTimeout(() => {
      if (search === q) return;
      updateParams({ q: search.trim() || null });
    }, 350);
    return () => clearTimeout(timer);
  }, [search, q, updateParams]);

  React.useEffect(() => {
    void api
      .get<OrgOptions>("/api/admin/options")
      .then(setOptions)
      .catch(() => undefined);
  }, []);

  const queryString = React.useMemo(() => {
    const params = new URLSearchParams();
    if (q) params.set("q", q);
    if (status) params.set("status", status);
    if (priority) params.set("priority", priority);
    if (scope && scope !== "all") params.set("scope", scope);
    if (sort) params.set("sort", sort);
    if (overdue) params.set("overdue", "true");
    params.set("page", String(page));
    params.set("pageSize", "20");
    return params.toString();
  }, [q, status, priority, scope, sort, overdue, page]);

  React.useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    api
      .get<TaskListResponse>(`/api/tasks?${queryString}`, { signal: controller.signal })
      .then(setData)
      .catch((error) => {
        if ((error as Error).name !== "AbortError") {
          // Keep previous data on transient errors.
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [queryString]);

  const activeFilterCount =
    (status ? 1 : 0) + (priority ? 1 : 0) + (overdue ? 1 : 0) + (scope !== "all" ? 1 : 0);

  const closeCreate = (open: boolean) => {
    setCreateOpen(open);
    if (!open && newParam) updateParams({ new: null });
  };

  return (
    <div>
      <PageHeader
        title="Tasks"
        description="Kelola seluruh pekerjaan, pantau status, dan masuk ke ruang diskusi setiap task."
        actions={
          <Button onClick={() => setCreateOpen(true)}>
            <Plus className="h-4 w-4" /> Task baru
          </Button>
        }
      />

      <div className="mb-4 flex flex-wrap items-center gap-2">
        <div className="flex rounded-lg border bg-card p-0.5">
          {SCOPES.map((item) => (
            <button
              key={item.value}
              onClick={() => updateParams({ scope: item.value === "all" ? null : item.value })}
              className={cn(
                "rounded-md px-3 py-1.5 text-[12px] font-medium transition-colors",
                scope === item.value
                  ? "bg-primary text-primary-foreground shadow-sm"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              {item.label}
            </button>
          ))}
        </div>
        <button
          onClick={() => updateParams({ overdue: overdue ? null : "true" })}
          className={cn(
            "inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-[12px] font-medium transition-colors",
            overdue
              ? "border-red-200 bg-red-50 text-red-600 dark:border-red-900 dark:bg-red-950 dark:text-red-300"
              : "bg-card text-muted-foreground hover:text-foreground"
          )}
        >
          <CalendarClock className="h-3.5 w-3.5" /> Overdue
        </button>
        {activeFilterCount > 0 ? (
          <button
            onClick={() =>
              updateParams({ status: null, priority: null, overdue: null, scope: null })
            }
            className="inline-flex items-center gap-1 rounded-lg px-2 py-1.5 text-[11.5px] text-muted-foreground hover:text-foreground"
          >
            <X className="h-3.5 w-3.5" /> Reset filter
          </button>
        ) : null}
        <div className="ml-auto flex items-center gap-2">
          <span className="hidden text-[11.5px] text-muted-foreground sm:inline">
            {data ? `${data.total} task` : "Memuat…"}
          </span>
        </div>
      </div>

      <Card className="mb-4 p-3">
        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-[1fr_auto_auto_auto]">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Cari judul, nomor transaksi, deskripsi…"
              className="pl-9"
            />
          </div>

          <Select
            value={status || ALL}
            onValueChange={(value) => updateParams({ status: value === ALL ? null : value })}
          >
            <SelectTrigger className="lg:w-[150px]">
              <span className="flex items-center gap-1.5 truncate">
                <Filter className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                <SelectValue placeholder="Status" />
              </span>
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL}>Semua status</SelectItem>
              {TASK_STATUSES.map((value) => (
                <SelectItem key={value} value={value}>
                  {TASK_STATUS_META[value].label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Select
            value={priority || ALL}
            onValueChange={(value) => updateParams({ priority: value === ALL ? null : value })}
          >
            <SelectTrigger className="lg:w-[140px]">
              <SelectValue placeholder="Prioritas" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL}>Semua prioritas</SelectItem>
              {TASK_PRIORITIES.map((value) => (
                <SelectItem key={value} value={value}>
                  {TASK_PRIORITY_META[value].label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Select value={sort} onValueChange={(value) => updateParams({ sort: value })}>
            <SelectTrigger className="lg:w-[170px]">
              <span className="flex items-center gap-1.5 truncate">
                <SlidersHorizontal className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                <SelectValue placeholder="Urutkan" />
              </span>
            </SelectTrigger>
            <SelectContent>
              {SORTS.map((item) => (
                <SelectItem key={item.value} value={item.value}>
                  {item.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </Card>

      {loading && !data ? (
        <div className="space-y-2">
          {Array.from({ length: 6 }).map((_, index) => (
            <Card key={index} className="flex items-center gap-3 p-4">
              <Skeleton className="h-9 w-9 rounded-lg" />
              <div className="flex-1 space-y-1.5">
                <Skeleton className="h-3.5 w-1/2" />
                <Skeleton className="h-2.5 w-1/4" />
              </div>
              <Skeleton className="h-5 w-20" />
            </Card>
          ))}
        </div>
      ) : !data || data.items.length === 0 ? (
        <EmptyState
          icon={ListTodo}
          title={q || activeFilterCount ? "Tidak ada task yang cocok" : "Belum ada task"}
          description={
            q || activeFilterCount
              ? "Coba ubah kata kunci atau reset filter yang aktif."
              : "Buat task pertama untuk mulai berkolaborasi dengan tim."
          }
          action={
            <Button onClick={() => setCreateOpen(true)}>
              <Plus className="h-4 w-4" /> Buat task
            </Button>
          }
        />
      ) : (
        <Card className={cn("overflow-hidden", loading && "opacity-60 transition-opacity")}>
          <div className="hidden grid-cols-[minmax(0,1fr)_120px_110px_150px_90px] gap-3 border-b bg-muted/40 px-4 py-2 text-[10.5px] font-semibold uppercase tracking-wide text-muted-foreground lg:grid">
            <span>Task</span>
            <span>Status</span>
            <span>Prioritas</span>
            <span>Team</span>
            <span className="text-right">Aktivitas</span>
          </div>

          <div className="divide-y">
            {data.items.map((task) => (
              <TaskRow key={task.id} task={task} />
            ))}
          </div>
        </Card>
      )}

      {data && data.totalPages > 1 ? (
        <div className="mt-4 flex items-center justify-between">
          <p className="text-[11.5px] text-muted-foreground">
            Halaman {data.page} dari {data.totalPages} · {data.total} task
          </p>
          <div className="flex items-center gap-1">
            <Button
              variant="outline"
              size="icon-sm"
              disabled={page <= 1}
              onClick={() => updateParams({ page: String(page - 1) })}
              aria-label="Halaman sebelumnya"
            >
              <ChevronLeft className="h-4 w-4" />
            </Button>
            <Button
              variant="outline"
              size="icon-sm"
              disabled={page >= data.totalPages}
              onClick={() => updateParams({ page: String(page + 1) })}
              aria-label="Halaman berikutnya"
            >
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        </div>
      ) : null}

      <TaskCreateDialog
        open={createOpen}
        onOpenChange={closeCreate}
        options={options}
        currentUserId={currentUserId}
        onCreated={(task) => router.push(`/tasks/${task.id}`)}
      />
    </div>
  );
}

function TaskRow({ task }: { task: ApiTask }) {
  const due = dueMeta(task.deadline, task.status);
  const people = [task.reporter, ...(task.assignee ? [task.assignee] : []), ...task.collaborators];

  return (
    <Link
      href={`/tasks/${task.id}`}
      className="group grid gap-2 px-4 py-3 transition-colors hover:bg-accent/40 lg:grid-cols-[minmax(0,1fr)_120px_110px_150px_90px] lg:items-center lg:gap-3"
    >
      <div className="flex min-w-0 items-start gap-3">
        <span
          className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-[10px] font-bold uppercase"
          style={{
            backgroundColor: `${task.category?.color ?? "#6366f1"}18`,
            color: task.category?.color ?? "#6366f1",
          }}
        >
          {(task.category?.name ?? "Task").slice(0, 2)}
        </span>
        <div className="min-w-0">
          <p className="truncate text-[13.5px] font-medium leading-snug group-hover:text-primary">
            {task.title}
          </p>
          <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[10.5px] text-muted-foreground">
            <span className="font-mono">{task.transactionNumber}</span>
            {task.category ? <span>· {task.category.name}</span> : null}
            {task.department ? <span>· {task.department.name}</span> : null}
            <span className={cn("flex items-center gap-1", due.tone)}>
              · <CalendarClock className="h-3 w-3" /> {due.label}
            </span>
          </div>
          {task.tags.length > 0 ? (
            <div className="mt-1 flex flex-wrap gap-1">
              {task.tags.slice(0, 4).map((tag) => (
                <span
                  key={tag.id}
                  className="rounded px-1.5 py-0.5 text-[9.5px] font-medium"
                  style={{ backgroundColor: `${tag.color}18`, color: tag.color }}
                >
                  #{tag.name}
                </span>
              ))}
            </div>
          ) : null}
        </div>
      </div>

      <div className="flex items-center gap-2 lg:block">
        <span className="text-[10px] font-semibold uppercase tracking-wide text-muted-foreground lg:hidden">
          Status
        </span>
        <StatusBadge status={task.status} dot={false} />
      </div>

      <div className="flex items-center gap-2 lg:block">
        <span className="text-[10px] font-semibold uppercase tracking-wide text-muted-foreground lg:hidden">
          Prioritas
        </span>
        <PriorityBadge priority={task.priority} />
      </div>

      <div className="flex items-center gap-2">
        <AvatarStack users={people} max={3} />
        {task.assignee ? (
          <span className="truncate text-[11px] text-muted-foreground">{task.assignee.name.split(" ")[0]}</span>
        ) : (
          <span className="text-[11px] text-muted-foreground">Unassigned</span>
        )}
      </div>

      <div className="flex items-center justify-between lg:justify-end">
        <span className="flex items-center gap-1 text-[11px] text-muted-foreground">
          <MessageSquare className="h-3.5 w-3.5" />
          {task.messageCount}
        </span>
        {task.assignee ? (
          <UserAvatar user={task.assignee} className="h-6 w-6 lg:hidden" />
        ) : null}
        <ChevronRight className="hidden h-3.5 w-3.5 text-muted-foreground/50 group-hover:text-primary lg:block" />
      </div>
    </Link>
  );
}
