"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  AlertCircle,
  CalendarDays,
  CheckCircle2,
  Download,
  ListChecks,
  Loader2,
  RefreshCw,
  Sparkles,
  UsersRound,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { UserAvatar } from "@/components/ui/avatar";
import { PriorityBadge, StatusBadge } from "@/components/common/task-badges";
import { api, errorMessage } from "@/lib/client/api";
import { formatDate } from "@/lib/client/format";
import { cn } from "@/lib/utils";
import type { UserPerformanceReport } from "@/lib/client/types";

type UserOption = {
  id: string;
  name: string;
  username: string;
  avatarPath: string | null;
  jobTitle: string | null;
  department: { id: string; name: string } | null;
  role: { id: string; name: string } | null;
};

function MetricCard({
  label,
  value,
  hint,
  icon: Icon,
  tone,
  index,
}: {
  label: string;
  value: string | number;
  hint: string;
  icon: React.ComponentType<{ className?: string }>;
  tone: string;
  index: number;
}) {
  return (
    <div
      className="group rounded-xl border bg-card p-4 shadow-soft transition-all duration-200 hover:-translate-y-0.5 hover:border-primary/30 hover:shadow-float motion-safe:animate-pop-in"
      style={{ animationDelay: `${index * 45}ms` }}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[11.5px] font-medium uppercase tracking-[0.08em] text-muted-foreground">
            {label}
          </p>
          <p className="mt-2 text-[28px] font-semibold leading-none tracking-tight tabular-nums">
            {value}
          </p>
        </div>
        <span className={cn("flex h-9 w-9 shrink-0 items-center justify-center rounded-lg", tone)}>
          <Icon className="h-4 w-4" />
        </span>
      </div>
      <p className="mt-3 truncate text-[11.5px] text-muted-foreground">{hint}</p>
    </div>
  );
}

function ReportSkeleton() {
  return (
    <div className="space-y-4" aria-busy="true" aria-label="Memuat evaluasi">
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {[0, 1, 2, 3].map((item) => (
          <div key={item} className="h-[124px] rounded-xl border bg-card p-4">
            <div className="h-3 w-24 animate-pulse rounded bg-muted" />
            <div className="mt-4 h-8 w-16 animate-pulse rounded bg-muted" />
            <div className="mt-4 h-3 w-32 animate-pulse rounded bg-muted/70" />
          </div>
        ))}
      </div>
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,.85fr)]">
        <div className="h-[280px] rounded-xl border bg-card p-5">
          <div className="h-4 w-36 animate-pulse rounded bg-muted" />
          <div className="mt-6 space-y-4">
            {[70, 45, 30, 20].map((width) => (
              <div key={width}>
                <div className="h-3 w-24 animate-pulse rounded bg-muted/70" />
                <div className="mt-2 h-2 w-full animate-pulse rounded-full bg-muted/60" style={{ width: `${width}%` }} />
              </div>
            ))}
          </div>
        </div>
        <div className="h-[280px] rounded-xl border bg-card p-5">
          <div className="h-4 w-28 animate-pulse rounded bg-muted" />
          <div className="mx-auto mt-8 h-24 w-24 animate-pulse rounded-full bg-muted/70" />
        </div>
      </div>
    </div>
  );
}

function downloadCsv(report: UserPerformanceReport) {
  const rows = [
    ["No", "Nomor Task", "Judul", "Status", "Prioritas", "Dibuat", "Selesai", "Deadline"],
    ...report.tasks.map((task, index) => [
      String(index + 1),
      task.transactionNumber,
      task.title,
      task.status,
      task.priority,
      formatDate(task.createdAt),
      task.completedAt ? formatDate(task.completedAt) : "-",
      task.deadline ? formatDate(task.deadline) : "-",
    ]),
  ];
  const csv = rows
    .map((row) => row.map((cell) => `"${cell.replace(/"/g, '""')}"`).join(","))
    .join("\r\n");
  const blob = new Blob([`\uFEFF${csv}`], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = `kpi-${report.target.username}-${report.period.month}.csv`;
  anchor.click();
  URL.revokeObjectURL(url);
}

export function UserPerformanceView({
  users,
  initialUserId,
  initialMonth,
}: {
  users: UserOption[];
  initialUserId: string;
  initialMonth: string;
}) {
  const router = useRouter();
  const [userId, setUserId] = React.useState(initialUserId);
  const [month, setMonth] = React.useState(initialMonth);
  const [report, setReport] = React.useState<UserPerformanceReport | null>(null);
  const [loading, setLoading] = React.useState(false);

  const load = React.useCallback(
    async (signal?: AbortSignal) => {
      setLoading(true);
      try {
        const params = new URLSearchParams({ userId, month });
        const data = await api.get<UserPerformanceReport>(
          `/api/reports/user-performance?${params.toString()}`,
          { signal }
        );
        setReport(data);
      } catch (error) {
        if (signal?.aborted) return;
        setReport(null);
        toast.error(errorMessage(error));
      } finally {
        if (!signal?.aborted) setLoading(false);
      }
    },
    [userId, month]
  );

  React.useEffect(() => {
    const controller = new AbortController();
    void load(controller.signal);
    return () => controller.abort();
  }, [load]);

  const applyFilters = (nextUserId: string, nextMonth: string) => {
    setUserId(nextUserId);
    setMonth(nextMonth);
    const params = new URLSearchParams({ userId: nextUserId, month: nextMonth });
    router.replace(`/reports/performance?${params.toString()}`, { scroll: false });
  };

  const summary = report?.summary;
  const selected = users.find((user) => user.id === userId);

  return (
    <div className="mx-auto max-w-6xl space-y-5 px-4 py-6 lg:px-8 lg:py-8">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0">
          <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-primary">
            <Sparkles className="h-3.5 w-3.5" /> People analytics
          </p>
          <h1 className="mt-1.5 text-[26px] font-semibold tracking-tight">Evaluasi KPI</h1>
          <p className="mt-1 max-w-2xl text-[13px] text-muted-foreground">
            Lihat beban tugas dan tingkat penyelesaian tiap pengguna untuk periode tertentu.
          </p>
        </div>
        <Button
          variant="outline"
          size="sm"
          disabled={!report || report.tasks.length === 0}
          onClick={() => report && downloadCsv(report)}
          className="transition-transform hover:-translate-y-0.5 active:translate-y-0"
        >
          <Download className="h-4 w-4" /> Ekspor CSV
        </Button>
      </header>

      <section className="rounded-xl border bg-card p-4 shadow-soft">
        <div className="grid gap-3 md:grid-cols-[minmax(0,1fr)_210px_auto] md:items-end">
          <label className="block">
            <span className="mb-1.5 block text-[11.5px] font-medium text-muted-foreground">Karyawan</span>
            <div className="relative">
              <UsersRound className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <select
                value={userId}
                onChange={(event) => applyFilters(event.target.value, month)}
                className="h-10 w-full appearance-none rounded-lg border border-input bg-background pl-9 pr-3 text-[13px] outline-none transition-colors focus:border-ring focus:ring-2 focus:ring-ring/20"
              >
                {users.map((user) => (
                  <option key={user.id} value={user.id}>
                    {user.name} · {user.username}
                  </option>
                ))}
              </select>
            </div>
          </label>
          <label className="block">
            <span className="mb-1.5 block text-[11.5px] font-medium text-muted-foreground">Bulan</span>
            <div className="relative">
              <CalendarDays className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <input
                type="month"
                value={month}
                onChange={(event) => applyFilters(userId, event.target.value)}
                className="h-10 w-full rounded-lg border border-input bg-background pl-9 pr-2 text-[13px] outline-none transition-colors focus:border-ring focus:ring-2 focus:ring-ring/20"
              />
            </div>
          </label>
          <Button
            variant="secondary"
            size="default"
            onClick={() => void load()}
            disabled={loading}
            className="h-10 transition-transform hover:-translate-y-0.5 active:translate-y-0"
          >
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <RefreshCw className="h-4 w-4" />}
            Muat ulang
          </Button>
        </div>
      </section>

      {loading && !report ? (
        <ReportSkeleton />
      ) : report && summary ? (
        <>
          <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            <MetricCard
              label="Tugas diberikan"
              value={summary.assigned}
              hint={`Dibuat pada ${report.period.label}`}
              icon={ListChecks}
              tone="bg-violet-50 text-violet-600 dark:bg-violet-950/40 dark:text-violet-300"
              index={0}
            />
            <MetricCard
              label="Selesai"
              value={summary.completed}
              hint={`${summary.completionRate}% dari tugas aktif`}
              icon={CheckCircle2}
              tone="bg-emerald-50 text-emerald-600 dark:bg-emerald-950 dark:text-emerald-300"
              index={1}
            />
            <MetricCard
              label="Belum selesai"
              value={summary.notCompleted}
              hint="Masih berjalan / review"
              icon={Loader2}
              tone="bg-amber-50 text-amber-600 dark:bg-amber-950 dark:text-amber-300"
              index={2}
            />
            <MetricCard
              label="Terlambat"
              value={summary.overdueOpen}
              hint="Deadline lewat, belum selesai"
              icon={AlertCircle}
              tone="bg-rose-50 text-rose-600 dark:bg-rose-950 dark:text-rose-300"
              index={3}
            />
          </section>

          <section className="grid gap-4 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,.85fr)]">
            <div className="rounded-xl border bg-card p-5 shadow-soft">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <h2 className="text-[15px] font-semibold tracking-tight">Distribusi status</h2>
                  <p className="mt-0.5 text-[11.5px] text-muted-foreground">
                    {summary.assigned} task pada {report.period.label}
                  </p>
                </div>
                <span className="rounded-md bg-muted px-2 py-1 text-[10.5px] font-medium text-muted-foreground">
                  {report.period.month}
                </span>
              </div>
              <div className="mt-5 space-y-3.5">
                {report.breakdown.map((item, index) => (
                  <div key={item.status} className="group">
                    <div className="mb-1 flex items-center justify-between gap-2 text-[11.5px]">
                      <StatusBadge status={item.status} className="px-1.5 py-0 text-[9.5px]" />
                      <span className="tabular-nums text-muted-foreground">
                        <span className="font-semibold text-foreground">{item.count}</span> · {item.percentage}%
                      </span>
                    </div>
                    <div className="h-1.5 overflow-hidden rounded-full bg-muted">
                      <div
                        className="h-full origin-left rounded-full bg-primary/80 transition-[width] duration-300 group-hover:bg-primary motion-safe:animate-progress-grow"
                        style={{ width: `${item.percentage}%`, animationDelay: `${index * 35}ms` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-xl border bg-card p-5 shadow-soft">
              <p className="text-[11.5px] font-medium uppercase tracking-[0.08em] text-muted-foreground">
                Ringkasan individu
              </p>
              <div className="mt-4 flex items-center gap-3">
                <UserAvatar user={report.target} className="h-12 w-12" />
                <div className="min-w-0">
                  <p className="truncate text-[15px] font-semibold">{report.target.name}</p>
                  <p className="truncate text-[11.5px] text-muted-foreground">
                    @{report.target.username} · {report.target.role?.name ?? "-"}
                  </p>
                  <p className="truncate text-[11px] text-muted-foreground">
                    {report.target.jobTitle ?? "-"}
                    {report.target.department ? ` · ${report.target.department.name}` : ""}
                  </p>
                </div>
              </div>

              <div className="mt-5 rounded-lg bg-muted/45 p-3.5">
                <div className="flex items-baseline justify-between">
                  <span className="text-[11.5px] font-medium text-muted-foreground">Completion rate</span>
                  <span className="text-[22px] font-semibold tracking-tight tabular-nums">
                    {summary.completionRate}%
                  </span>
                </div>
                <div className="mt-2 h-2 overflow-hidden rounded-full bg-background">
                  <div
                    className="h-full origin-left rounded-full bg-emerald-500 motion-safe:animate-progress-grow"
                    style={{ width: `${summary.completionRate}%` }}
                  />
                </div>
                <p className="mt-2 text-[10.5px] leading-relaxed text-muted-foreground">
                  {summary.completed} selesai dari {summary.active} tugas aktif.{" "}
                  {summary.cancelled} tugas dibatalkan tidak dihitung dalam denominator.
                </p>
              </div>
            </div>
          </section>

          <section className="overflow-hidden rounded-xl border bg-card shadow-soft">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b px-5 py-3.5">
              <div>
                <h2 className="text-[15px] font-semibold tracking-tight">Daftar task periode ini</h2>
                <p className="mt-0.5 text-[11.5px] text-muted-foreground">
                  Diurutkan dari yang terbaru. Klik task untuk membuka ruang diskusi.
                </p>
              </div>
              <span className="rounded-md bg-muted px-2 py-1 text-[10.5px] font-medium text-muted-foreground">
                {report.tasks.length} baris
              </span>
            </div>
            {report.tasks.length === 0 ? (
              <div className="flex flex-col items-center justify-center px-6 py-14 text-center">
                <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-xl bg-muted text-muted-foreground">
                  <ListChecks className="h-5 w-5" />
                </div>
                <p className="text-[13px] font-medium">Belum ada task</p>
                <p className="mt-1 text-[11.5px] text-muted-foreground">
                  Tidak ada task yang dibuat untuk {selected?.name ?? "pengguna ini"} pada {report.period.label}.
                </p>
              </div>
            ) : (
              <div className="scrollbar-thin overflow-x-auto">
                <table className="w-full min-w-[760px] text-left text-[12px]">
                  <thead className="bg-muted/35 text-[10.5px] uppercase tracking-wide text-muted-foreground">
                    <tr>
                      <th className="px-5 py-2.5 font-medium">Task</th>
                      <th className="px-3 py-2.5 font-medium">Status</th>
                      <th className="px-3 py-2.5 font-medium">Prioritas</th>
                      <th className="px-3 py-2.5 font-medium">Dibuat</th>
                      <th className="px-3 py-2.5 font-medium">Selesai</th>
                      <th className="px-5 py-2.5 font-medium">Deadline</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border/70">
                    {report.tasks.map((task) => (
                      <tr key={task.id} className="transition-colors hover:bg-accent/40">
                        <td className="px-5 py-3">
                          <Link
                            href={`/tasks?taskId=${task.id}`}
                            className="group inline-flex min-w-0 max-w-[320px] flex-col transition-colors hover:text-primary"
                          >
                            <span className="truncate font-medium">{task.title}</span>
                            <span className="mt-0.5 font-mono text-[10px] text-muted-foreground">
                              {task.transactionNumber}
                            </span>
                          </Link>
                        </td>
                        <td className="px-3 py-3">
                          <StatusBadge status={task.status} className="px-1.5 py-0 text-[9.5px]" />
                        </td>
                        <td className="px-3 py-3">
                          <PriorityBadge priority={task.priority} className="px-1.5 py-0 text-[9.5px]" />
                        </td>
                        <td className="px-3 py-3 text-muted-foreground">{formatDate(task.createdAt)}</td>
                        <td className="px-3 py-3 text-muted-foreground">
                          {task.completedAt ? formatDate(task.completedAt) : "—"}
                        </td>
                        <td className="px-5 py-3 text-muted-foreground">
                          {task.deadline ? formatDate(task.deadline) : "—"}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </>
      ) : null}
    </div>
  );
}
