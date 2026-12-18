"use client";

import Link from "next/link";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  Activity,
  ArrowRight,
  ArrowUpRight,
  CalendarClock,
  CheckCircle2,
  CircleDot,
  ListTodo,
  Plus,
  Timer,
  Users,
} from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { UserAvatar } from "@/components/ui/avatar";
import { PriorityBadge, StatusBadge } from "@/components/common/task-badges";
import { AvatarStack } from "@/components/common/user-chip";
import { EmptyState } from "@/components/common/page-header";
import { formatDate, formatRelative, dueMeta } from "@/lib/client/format";
import { TASK_STATUS_META, type TaskStatusValue } from "@/lib/constants";
import { ActivityList } from "@/components/common/activity-list";
import type { DashboardData } from "@/lib/client/types";
import type { SessionUser } from "@/types/auth";

const STATUS_COLORS: Record<string, string> = {
  OPEN: "#94a3b8",
  ASSIGNED: "#0ea5e9",
  IN_PROGRESS: "#6366f1",
  PENDING: "#f59e0b",
  ON_REVIEW: "#8b5cf6",
  REVISION: "#f43f5e",
  COMPLETED: "#10b981",
  CANCELLED: "#a1a1aa",
};

function greeting() {
  const hour = new Date().getHours();
  if (hour < 11) return "Selamat pagi";
  if (hour < 15) return "Selamat siang";
  if (hour < 18) return "Selamat sore";
  return "Selamat malam";
}

function StatCard({
  label,
  value,
  hint,
  icon: Icon,
  tone,
  href,
}: {
  label: string;
  value: number | string;
  hint: string;
  icon: React.ComponentType<{ className?: string }>;
  tone: string;
  href: string;
}) {
  return (
    <Link
      href={href}
      className="group relative overflow-hidden rounded-xl border bg-card p-4 shadow-soft transition-all hover:-translate-y-0.5 hover:shadow-float"
    >
      <div className="flex items-start justify-between">
        <p className="text-[11.5px] font-medium uppercase tracking-wide text-muted-foreground">{label}</p>
        <span className={`flex h-8 w-8 items-center justify-center rounded-lg ${tone}`}>
          <Icon className="h-4 w-4" />
        </span>
      </div>
      <p className="mt-3 text-[26px] font-semibold leading-none tracking-tight">{value}</p>
      <p className="mt-2 text-[11.5px] text-muted-foreground">{hint}</p>
      <ArrowUpRight className="absolute bottom-3 right-3 h-4 w-4 text-muted-foreground/0 transition-colors group-hover:text-muted-foreground/60" />
    </Link>
  );
}

export function DashboardContent({ data, user }: { data: DashboardData; user: SessionUser }) {
  const { stats } = data;
  const statusData = Object.entries(data.statusCounts)
    .filter(([, count]) => count > 0)
    .map(([status, count]) => ({
      name: TASK_STATUS_META[status as TaskStatusValue]?.label ?? status,
      status,
      value: count,
    }));

  const totalTracked = statusData.reduce((sum, item) => sum + item.value, 0);
  const completionRate = totalTracked ? Math.round((stats.completed / totalTracked) * 100) : 0;
  const teamPeak = Math.max(1, ...data.team.map((t) => t.count));
  const firstName = user.name.split(" ")[0];

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-muted-foreground">
            {greeting()}, {firstName}
          </p>
          <h1 className="mt-1 text-[24px] font-semibold tracking-tight">Ringkasan pekerjaan tim</h1>
          <p className="mt-1 text-[13px] text-muted-foreground">
            {formatDate(new Date())} · {stats.myTasks} task aktif terkait Anda
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" asChild>
            <Link href="/tasks?scope=assigned">
              <ListTodo className="h-4 w-4" /> Task saya
            </Link>
          </Button>
          <Button asChild>
            <Link href="/tasks?new=1">
              <Plus className="h-4 w-4" /> Task baru
            </Link>
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard
          label="Total Task"
          value={stats.total}
          hint={`${stats.open + stats.inProgress} sedang berjalan`}
          icon={ListTodo}
          tone="bg-violet-50 text-violet-600 dark:bg-violet-950/40 dark:text-violet-300"
          href="/tasks"
        />
        <StatCard
          label="In Progress"
          value={stats.inProgress}
          hint={`${stats.pending} menunggu · ${stats.onReview} review`}
          icon={Timer}
          tone="bg-sky-50 text-sky-600 dark:bg-sky-950 dark:text-sky-300"
          href="/tasks?status=IN_PROGRESS,ASSIGNED"
        />
        <StatCard
          label="Overdue"
          value={stats.overdue}
          hint={stats.overdue ? "Perlu perhatian segera" : "Semua deadline aman"}
          icon={CalendarClock}
          tone="bg-red-50 text-red-600 dark:bg-red-950 dark:text-red-300"
          href="/tasks?overdue=true"
        />
        <StatCard
          label="Selesai Hari Ini"
          value={stats.completedToday}
          hint={`${stats.completed} total selesai`}
          icon={CheckCircle2}
          tone="bg-emerald-50 text-emerald-600 dark:bg-emerald-950 dark:text-emerald-300"
          href="/tasks?status=COMPLETED"
        />
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader className="flex-row items-center justify-between space-y-0">
            <div>
              <CardTitle className="text-[15px]">Aktivitas 14 hari</CardTitle>
              <CardDescription className="text-[12px]">Task dibuat vs diselesaikan</CardDescription>
            </div>
            <div className="flex items-center gap-3 text-[11px] text-muted-foreground">
              <span className="flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-indigo-500" /> Dibuat
              </span>
              <span className="flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-emerald-500" /> Selesai
              </span>
            </div>
          </CardHeader>
          <CardContent className="pt-1">
            <div className="h-[230px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={data.trend} margin={{ left: -22, right: 6, top: 8 }}>
                  <defs>
                    <linearGradient id="createdFill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#6366f1" stopOpacity={0.32} />
                      <stop offset="100%" stopColor="#6366f1" stopOpacity={0.02} />
                    </linearGradient>
                    <linearGradient id="completedFill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#10b981" stopOpacity={0.32} />
                      <stop offset="100%" stopColor="#10b981" stopOpacity={0.02} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--border))" />
                  <XAxis
                    dataKey="date"
                    tick={{ fontSize: 10, fill: "hsl(var(--muted-foreground))" }}
                    axisLine={false}
                    tickLine={false}
                    interval="preserveStartEnd"
                  />
                  <YAxis
                    allowDecimals={false}
                    tick={{ fontSize: 10, fill: "hsl(var(--muted-foreground))" }}
                    axisLine={false}
                    tickLine={false}
                    width={38}
                  />
                  <Tooltip
                    contentStyle={{
                      background: "hsl(var(--card))",
                      border: "1px solid hsl(var(--border))",
                      borderRadius: 10,
                      fontSize: 12,
                      boxShadow: "0 12px 40px -16px rgba(15,23,42,.35)",
                    }}
                    labelStyle={{ color: "hsl(var(--foreground))", fontWeight: 600 }}
                  />
                  <Area
                    type="monotone"
                    dataKey="created"
                    name="Dibuat"
                    stroke="#6366f1"
                    strokeWidth={2}
                    fill="url(#createdFill)"
                  />
                  <Area
                    type="monotone"
                    dataKey="completed"
                    name="Selesai"
                    stroke="#10b981"
                    strokeWidth={2}
                    fill="url(#completedFill)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-[15px]">Distribusi status</CardTitle>
            <CardDescription className="text-[12px]">{totalTracked} task dalam workspace</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="relative h-[150px]">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={statusData}
                    dataKey="value"
                    nameKey="name"
                    innerRadius={46}
                    outerRadius={68}
                    paddingAngle={2}
                    strokeWidth={0}
                  >
                    {statusData.map((entry) => (
                      <Cell key={entry.status} fill={STATUS_COLORS[entry.status] ?? "#94a3b8"} />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{
                      background: "hsl(var(--card))",
                      border: "1px solid hsl(var(--border))",
                      borderRadius: 10,
                      fontSize: 12,
                    }}
                  />
                </PieChart>
              </ResponsiveContainer>
              <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-[22px] font-semibold leading-none">{completionRate}%</span>
                <span className="mt-1 text-[10px] uppercase tracking-wide text-muted-foreground">selesai</span>
              </div>
            </div>
            <div className="mt-3 grid grid-cols-1 gap-1.5">
              {statusData.slice(0, 5).map((entry) => (
                <div key={entry.status} className="flex items-center gap-2 text-[11.5px]">
                  <span
                    className="h-2 w-2 shrink-0 rounded-full"
                    style={{ backgroundColor: STATUS_COLORS[entry.status] }}
                  />
                  <span className="flex-1 truncate text-muted-foreground">{entry.name}</span>
                  <span className="font-medium">{entry.value}</span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader className="flex-row items-center justify-between space-y-0">
            <CardTitle className="text-[15px]">Task terbaru</CardTitle>
            <Button variant="ghost" size="sm" asChild className="h-7 text-[11.5px]">
              <Link href="/tasks">
                Lihat semua <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </Button>
          </CardHeader>
          <CardContent className="pt-0">
            {data.recentTasks.length === 0 ? (
              <EmptyState title="Belum ada task" description="Task baru akan tampil di sini." className="border-0 py-8" />
            ) : (
              <div className="divide-y">
                {data.recentTasks.map((task) => (
                  <Link
                    key={task.id}
                    href={`/tasks/${task.id}`}
                    className="-mx-2 flex items-center gap-3 rounded-lg px-2 py-2.5 transition-colors hover:bg-accent/60"
                  >
                    <span
                      className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-[11px] font-bold"
                      style={{
                        backgroundColor: `${task.category?.color ?? "#6366f1"}18`,
                        color: task.category?.color ?? "#6366f1",
                      }}
                    >
                      {(task.category?.name ?? "T").slice(0, 2).toUpperCase()}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[12.5px] font-medium">{task.title}</p>
                      <p className="truncate text-[10.5px] text-muted-foreground">
                        {task.transactionNumber} · {task.category?.name ?? "Tanpa kategori"}
                      </p>
                    </div>
                    <StatusBadge status={task.status} dot={false} className="hidden shrink-0 sm:inline-flex" />
                    {task.assignee ? (
                      <UserAvatar user={task.assignee} className="h-6 w-6 shrink-0" />
                    ) : (
                      <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-dashed text-[9px] text-muted-foreground">
                        —
                      </span>
                    )}
                  </Link>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex-row items-center justify-between space-y-0">
            <div>
              <CardTitle className="text-[15px]">Deadline mendatang</CardTitle>
              <CardDescription className="text-[12px]">6 task terdekat</CardDescription>
            </div>
            <CalendarClock className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent className="pt-0">
            {data.upcoming.length === 0 ? (
              <EmptyState
                title="Tidak ada deadline"
                description="Semua task memiliki waktu yang longgar."
                className="border-0 py-8"
              />
            ) : (
              <div className="space-y-2">
                {data.upcoming.map((task) => {
                  const due = dueMeta(task.deadline, "IN_PROGRESS");
                  return (
                    <Link
                      key={task.id}
                      href={`/tasks/${task.id}`}
                      className="-mx-2 flex items-center gap-3 rounded-lg px-2 py-2 transition-colors hover:bg-accent/60"
                    >
                      <div className="flex h-9 w-9 shrink-0 flex-col items-center justify-center rounded-lg border bg-muted/50">
                        <span className="text-[13px] font-semibold leading-none">
                          {task.deadline ? new Date(task.deadline).getDate() : "—"}
                        </span>
                        <span className="mt-0.5 text-[8.5px] uppercase leading-none text-muted-foreground">
                          {task.deadline
                            ? new Date(task.deadline).toLocaleDateString("id-ID", { month: "short" })
                            : ""}
                        </span>
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-[12.5px] font-medium">{task.title}</p>
                        <p className={`truncate text-[10.5px] ${due.tone}`}>{due.label}</p>
                      </div>
                      <PriorityBadge priority={task.priority} className="hidden shrink-0 sm:inline-flex" />
                    </Link>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-[15px]">
              <Users className="h-4 w-4 text-muted-foreground" /> Beban tim
            </CardTitle>
            <CardDescription className="text-[12px]">Task aktif per assignee</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3.5">
            {data.team.length === 0 ? (
              <p className="text-[12px] text-muted-foreground">Belum ada assignee.</p>
            ) : (
              data.team.map((member) => (
                <div key={member.id} className="space-y-1.5">
                  <div className="flex items-center gap-2">
                    <UserAvatar
                      user={{ id: member.id ?? "", name: member.name, avatarPath: member.avatarPath }}
                      className="h-6 w-6"
                    />
                    <span className="flex-1 truncate text-[12px] font-medium">{member.name}</span>
                    <span className="text-[11px] text-muted-foreground">{member.count}</span>
                  </div>
                  <Progress value={(member.count / teamPeak) * 100} className="h-1.5" />
                </div>
              ))
            )}
          </CardContent>
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader className="flex-row items-center justify-between space-y-0">
            <CardTitle className="flex items-center gap-2 text-[15px]">
              <Activity className="h-4 w-4 text-muted-foreground" /> Aktivitas terbaru
            </CardTitle>
            <Button variant="ghost" size="sm" asChild className="h-7 text-[11.5px]">
              <Link href="/activity">
                Semua <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </Button>
          </CardHeader>
          <CardContent className="pt-0">
            <ActivityList items={data.activities} compact />
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
