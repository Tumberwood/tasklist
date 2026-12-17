"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  Building2,
  CalendarClock,
  CheckCircle2,
  Flag,
  Hash,
  Plus,
  Tag as TagIcon,
  Trash2,
  UserPlus,
  Users,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { UserAvatar } from "@/components/ui/avatar";
import { StatusBadge } from "@/components/common/task-badges";
import { ActivityList } from "@/components/common/activity-list";
import { api, errorMessage } from "@/lib/client/api";
import { formatDate, formatRelative, toDateInput } from "@/lib/client/format";
import { TASK_PRIORITIES, TASK_PRIORITY_META, TASK_STATUSES, TASK_STATUS_META } from "@/lib/constants";
import type { OrgOptions, TaskDetail } from "@/lib/client/types";
import type { SessionUser } from "@/types/auth";
import { cn } from "@/lib/utils";

const NONE = "__none__";

function PropertyRow({
  label,
  icon: Icon,
  children,
}: {
  label: string;
  icon?: React.ComponentType<{ className?: string }>;
  children: React.ReactNode;
}) {
  return (
    <div className="grid grid-cols-[92px_minmax(0,1fr)] items-center gap-2 py-1.5">
      <span className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
        {Icon ? <Icon className="h-3.5 w-3.5" /> : null}
        {label}
      </span>
      <div className="min-w-0">{children}</div>
    </div>
  );
}

export function TaskDetailPanel({
  task,
  options,
  currentUser,
  onRefresh,
}: {
  task: TaskDetail;
  options: OrgOptions | null;
  currentUser: SessionUser;
  onRefresh: () => Promise<void>;
}) {
  const router = useRouter();
  const [busy, setBusy] = React.useState<string | null>(null);
  const [newTag, setNewTag] = React.useState("");
  const [collaboratorId, setCollaboratorId] = React.useState("");

  const can = (permission: string) => currentUser.permissions.includes(permission);
  const canUpdate = can("task.update");
  const canAssign = can("task.assign");
  const canDelete = can("task.delete");
  const canCollaborate = canUpdate;

  const run = async (key: string, action: () => Promise<unknown>, message: string) => {
    setBusy(key);
    try {
      await action();
      await onRefresh();
      toast.success(message);
    } catch (error) {
      toast.error(errorMessage(error));
    } finally {
      setBusy(null);
    }
  };

  const changeStatus = (status: string) =>
    run(
      "status",
      () => api.post(`/api/tasks/${task.id}/status`, { status }),
      "Status task diperbarui."
    );

  const changePriority = (priority: string) =>
    run(
      "priority",
      () => api.patch(`/api/tasks/${task.id}`, { priority }),
      "Prioritas task diperbarui."
    );

  const changeDeadline = (value: string) =>
    run(
      "deadline",
      () =>
        api.patch(`/api/tasks/${task.id}`, {
          deadline: value ? new Date(`${value}T23:59:00`).toISOString() : null,
        }),
      "Deadline task diperbarui."
    );

  const changeCategory = (categoryId: string) =>
    run(
      "category",
      () => api.patch(`/api/tasks/${task.id}`, { categoryId: categoryId === NONE ? null : categoryId }),
      "Kategori task diperbarui."
    );

  const changeDepartment = (departmentId: string) =>
    run(
      "department",
      () => api.patch(`/api/tasks/${task.id}`, { departmentId: departmentId === NONE ? null : departmentId }),
      "Departemen task diperbarui."
    );

  const changeAssignee = (assigneeId: string) =>
    run(
      "assignee",
      () => api.post(`/api/tasks/${task.id}/assign`, { assigneeId: assigneeId === NONE ? null : assigneeId }),
      "Assignee task diperbarui."
    );

  const addTag = async () => {
    const name = newTag.trim().toLowerCase();
    if (!name) return;
    const tags = [...new Set([...task.tags.map((tag) => tag.name), name])];
    setNewTag("");
    await run(
      "tags",
      () => api.patch(`/api/tasks/${task.id}`, { tags }),
      "Tag diperbarui."
    );
  };

  const removeTag = (name: string) =>
    run(
      "tags",
      () => api.patch(`/api/tasks/${task.id}`, { tags: task.tags.filter((tag) => tag.name !== name).map((tag) => tag.name) }),
      "Tag dihapus."
    );

  const addCollaborator = () => {
    if (!collaboratorId) return;
    const id = collaboratorId;
    setCollaboratorId("");
    void run(
      "collab",
      () => api.post(`/api/tasks/${task.id}/collaborators`, { userId: id }),
      "Collaborator ditambahkan."
    );
  };

  const removeCollaborator = (userId: string) =>
    run(
      "collab",
      () => api.delete(`/api/tasks/${task.id}/collaborators?userId=${encodeURIComponent(userId)}`),
      "Collaborator dihapus."
    );

  const removeTask = async () => {
    try {
      await api.delete(`/api/tasks/${task.id}`);
      toast.success("Task dihapus.");
      router.push("/tasks");
      router.refresh();
    } catch (error) {
      toast.error(errorMessage(error));
    }
  };

  const availableCollaborators = (options?.users ?? []).filter(
    (user) =>
      user.id !== task.reporter.id &&
      user.id !== task.assignee?.id &&
      !task.collaborators.some((collaborator) => collaborator.id === user.id)
  );

  return (
    <div className="flex h-full flex-col">
      <Tabs defaultValue="detail" className="flex h-full flex-col">
        <div className="flex items-center justify-between gap-2 border-b px-4 py-3">
          <TabsList>
            <TabsTrigger value="detail">Detail</TabsTrigger>
            <TabsTrigger value="activity">Aktivitas</TabsTrigger>
          </TabsList>
          {canDelete ? (
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button size="icon-sm" variant="ghost" className="text-muted-foreground hover:text-destructive" title="Hapus task">
                  <Trash2 className="h-4 w-4" />
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>Hapus task ini?</AlertDialogTitle>
                  <AlertDialogDescription>
                    Task {task.transactionNumber} akan dihapus (soft delete). Riwayat chat dan aktivitas tetap tersimpan
                    di database tetapi tidak dapat diakses lagi.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>Batal</AlertDialogCancel>
                  <AlertDialogAction
                    onClick={() => void removeTask()}
                    className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                  >
                    Hapus task
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          ) : null}
        </div>

        <TabsContent value="detail" className="scrollbar-thin mt-0 flex-1 overflow-y-auto px-4 py-4">
          <div className="mb-4">
            <p className="text-[10.5px] font-semibold uppercase tracking-wide text-muted-foreground">Deskripsi</p>
            {task.description ? (
              <p className="mt-1.5 whitespace-pre-wrap text-[12.5px] leading-relaxed text-foreground/90">
                {task.description}
              </p>
            ) : (
              <p className="mt-1.5 text-[12px] italic text-muted-foreground">Belum ada deskripsi.</p>
            )}
          </div>

          <div className="mb-4 rounded-xl border p-3">
            <PropertyRow label="Status" icon={CheckCircle2}>
              <Select value={task.status} onValueChange={(value) => void changeStatus(value)} disabled={!canUpdate || busy === "status"}>
                <SelectTrigger className="h-8 text-[12px]">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {TASK_STATUSES.map((status) => (
                    <SelectItem key={status} value={status}>
                      {TASK_STATUS_META[status].label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </PropertyRow>

            <PropertyRow label="Prioritas" icon={Flag}>
              <Select value={task.priority} onValueChange={(value) => void changePriority(value)} disabled={!canUpdate || busy === "priority"}>
                <SelectTrigger className="h-8 text-[12px]">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {TASK_PRIORITIES.map((priority) => (
                    <SelectItem key={priority} value={priority}>
                      {TASK_PRIORITY_META[priority].label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </PropertyRow>

            <PropertyRow label="Assignee" icon={Users}>
              <Select
                value={task.assignee?.id ?? NONE}
                onValueChange={(value) => void changeAssignee(value)}
                disabled={!canAssign || busy === "assignee"}
              >
                <SelectTrigger className="h-8 text-[12px]">
                  <SelectValue placeholder="Belum ditugaskan" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={NONE}>Belum ditugaskan</SelectItem>
                  {options?.users
                    .filter((user) => user.id !== currentUser.id)
                    .map((user) => (
                      <SelectItem key={user.id} value={user.id}>
                        {user.name}
                      </SelectItem>
                    ))}
                </SelectContent>
              </Select>
            </PropertyRow>

            <PropertyRow label="Deadline" icon={CalendarClock}>
              <Input
                type="date"
                value={toDateInput(task.deadline)}
                onChange={(event) => void changeDeadline(event.target.value)}
                disabled={!canUpdate || busy === "deadline"}
                className="h-8 text-[12px]"
              />
            </PropertyRow>

            <PropertyRow label="Kategori" icon={Hash}>
              <Select
                value={task.category?.id ?? NONE}
                onValueChange={(value) => void changeCategory(value)}
                disabled={!canUpdate || busy === "category"}
              >
                <SelectTrigger className="h-8 text-[12px]">
                  <SelectValue placeholder="Tanpa kategori" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={NONE}>Tanpa kategori</SelectItem>
                  {options?.categories.map((category) => (
                    <SelectItem key={category.id} value={category.id}>
                      <span className="flex items-center gap-2">
                        <span className="h-2 w-2 rounded-full" style={{ backgroundColor: category.color }} />
                        {category.name}
                      </span>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </PropertyRow>

            <PropertyRow label="Departemen" icon={Building2}>
              <Select
                value={task.department?.id ?? NONE}
                onValueChange={(value) => void changeDepartment(value)}
                disabled={!canUpdate || busy === "department"}
              >
                <SelectTrigger className="h-8 text-[12px]">
                  <SelectValue placeholder="Tanpa departemen" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={NONE}>Tanpa departemen</SelectItem>
                  {options?.departments.map((department) => (
                    <SelectItem key={department.id} value={department.id}>
                      {department.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </PropertyRow>

            <PropertyRow label="Reporter">
              <span className="flex items-center gap-2">
                <UserAvatar user={task.reporter} className="h-5 w-5" />
                <span className="truncate text-[12px] font-medium">{task.reporter.name}</span>
              </span>
            </PropertyRow>
          </div>

          <div className="mb-4">
            <p className="mb-1.5 flex items-center gap-1.5 text-[10.5px] font-semibold uppercase tracking-wide text-muted-foreground">
              <TagIcon className="h-3 w-3" /> Tags
            </p>
            <div className="flex flex-wrap gap-1">
              {task.tags.map((tag) => (
                <span
                  key={tag.id}
                  className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[10.5px] font-medium"
                  style={{ backgroundColor: `${tag.color}18`, color: tag.color }}
                >
                  #{tag.name}
                  {canUpdate ? (
                    <button onClick={() => void removeTag(tag.name)} className="hover:text-destructive">
                      <X className="h-2.5 w-2.5" />
                    </button>
                  ) : null}
                </span>
              ))}
              {task.tags.length === 0 ? <span className="text-[11px] text-muted-foreground">Belum ada tag.</span> : null}
            </div>
            {canUpdate ? (
              <div className="mt-1.5 flex gap-1">
                <Input
                  value={newTag}
                  onChange={(event) => setNewTag(event.target.value)}
                  onKeyDown={(event) => {
                    if (event.key === "Enter") {
                      event.preventDefault();
                      void addTag();
                    }
                  }}
                  placeholder="tambah tag"
                  className="h-7 text-[11.5px]"
                />
                <Button size="icon-sm" variant="outline" onClick={() => void addTag()} disabled={!newTag.trim() || busy === "tags"}>
                  <Plus className="h-3.5 w-3.5" />
                </Button>
              </div>
            ) : null}
          </div>

          <div className="mb-4">
            <p className="mb-1.5 text-[10.5px] font-semibold uppercase tracking-wide text-muted-foreground">
              Collaborators ({task.collaborators.length})
            </p>
            <div className="space-y-1.5">
              {task.collaborators.map((collaborator) => (
                <div key={collaborator.id} className="flex items-center gap-2 rounded-lg border px-2 py-1.5">
                  <UserAvatar user={collaborator} className="h-6 w-6" />
                  <span className="min-w-0 flex-1 truncate text-[12px]">{collaborator.name}</span>
                  {canCollaborate ? (
                    <button
                      onClick={() => void removeCollaborator(collaborator.id)}
                      className="rounded p-1 text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                      title="Hapus collaborator"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  ) : null}
                </div>
              ))}
              {task.collaborators.length === 0 ? (
                <p className="text-[11px] text-muted-foreground">Belum ada collaborator.</p>
              ) : null}
            </div>
            {canCollaborate && availableCollaborators.length > 0 ? (
              <div className="mt-1.5 flex gap-1">
                <Select value={collaboratorId} onValueChange={setCollaboratorId}>
                  <SelectTrigger className="h-8 text-[11.5px]">
                    <SelectValue placeholder="Tambah collaborator" />
                  </SelectTrigger>
                  <SelectContent>
                    {availableCollaborators.map((user) => (
                      <SelectItem key={user.id} value={user.id}>
                        {user.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <Button size="icon-sm" variant="outline" onClick={addCollaborator} disabled={!collaboratorId || busy === "collab"}>
                  <UserPlus className="h-3.5 w-3.5" />
                </Button>
              </div>
            ) : null}
          </div>

          <div>
            <p className="mb-1.5 text-[10.5px] font-semibold uppercase tracking-wide text-muted-foreground">
              Riwayat assignment
            </p>
            <div className="space-y-1.5">
              {task.assignmentHistory.slice(0, 6).map((item) => (
                <div key={item.id} className="flex items-center gap-2 text-[11px]">
                  <UserAvatar user={item.user} className="h-5 w-5" />
                  <span className={cn("flex-1 truncate", !item.isActive && "text-muted-foreground line-through")}>
                    {item.user.name}
                  </span>
                  <span className="shrink-0 text-[10px] text-muted-foreground">
                    {formatRelative(item.assignedAt)}
                  </span>
                </div>
              ))}
              {task.assignmentHistory.length === 0 ? (
                <p className="text-[11px] text-muted-foreground">Belum ada riwayat assignment.</p>
              ) : null}
            </div>
          </div>

          <div className="mt-5 grid grid-cols-2 gap-2 text-[10.5px] text-muted-foreground">
            <div>
              <p className="uppercase tracking-wide">Dibuat</p>
              <p className="mt-0.5 font-medium text-foreground">{formatDate(task.createdAt)}</p>
            </div>
            <div>
              <p className="uppercase tracking-wide">Aktivitas terakhir</p>
              <p className="mt-0.5 font-medium text-foreground">{formatRelative(task.lastActivityAt)}</p>
            </div>
          </div>
        </TabsContent>

        <TabsContent value="activity" className="scrollbar-thin mt-0 flex-1 overflow-y-auto px-4 py-4">
          <ActivityList items={task.activities} />
        </TabsContent>
      </Tabs>
    </div>
  );
}
