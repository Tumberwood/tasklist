"use client";

import * as React from "react";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "sonner";
import { Plus, Sparkles } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { api, errorMessage } from "@/lib/client/api";
import { TASK_PRIORITIES, TASK_PRIORITY_META } from "@/lib/constants";
import type { ApiTask, OrgOptions } from "@/lib/client/types";

const formSchema = z.object({
  title: z.string().trim().min(2, "Judul minimal 2 karakter").max(200),
  description: z.string().max(20000).optional(),
  categoryId: z.string().optional(),
  departmentId: z.string().optional(),
  assigneeId: z.string().optional(),
  priority: z.enum(TASK_PRIORITIES),
  deadline: z.string().optional(),
  tags: z.string().max(300).optional(),
});

type FormValues = z.infer<typeof formSchema>;

const NONE = "__none__";

export function TaskCreateDialog({
  open,
  onOpenChange,
  options,
  onCreated,
  currentUserId,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  options: OrgOptions | null;
  onCreated?: (task: ApiTask) => void;
  currentUserId?: string;
}) {
  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      title: "",
      description: "",
      categoryId: "",
      departmentId: "",
      assigneeId: "",
      priority: "NORMAL",
      deadline: "",
      tags: "",
    },
  });

  React.useEffect(() => {
    if (open) {
      form.reset({
        title: "",
        description: "",
        categoryId: "",
        departmentId: "",
        assigneeId: "",
        priority: "NORMAL",
        deadline: "",
        tags: "",
      });
    }
  }, [open, form]);

  const onSubmit = form.handleSubmit(async (values) => {
    try {
      const tags = (values.tags ?? "")
        .split(",")
        .map((tag) => tag.trim())
        .filter(Boolean);

      const task = await api.post<ApiTask>("/api/tasks", {
        title: values.title,
        description: values.description || null,
        categoryId: values.categoryId || null,
        departmentId: values.departmentId || null,
        assigneeId: values.assigneeId || null,
        priority: values.priority,
        deadline: values.deadline ? new Date(`${values.deadline}T23:59:00`).toISOString() : null,
        tags,
      });

      toast.success(`Task ${task.transactionNumber} berhasil dibuat.`);
      onOpenChange(false);
      onCreated?.(task);
    } catch (error) {
      toast.error(errorMessage(error));
    }
  });

  const errors = form.formState.errors;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary/10 text-primary">
              <Plus className="h-4 w-4" />
            </span>
            Buat task baru
          </DialogTitle>
          <DialogDescription>
            Nomor transaksi TASK-YYYY-NNNNNN dibuat otomatis oleh sistem.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={onSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="task-title">Judul task</Label>
            <Input
              id="task-title"
              placeholder="Contoh: Perbaikan Modul Payroll"
              autoFocus
              {...form.register("title")}
            />
            {errors.title ? <p className="text-[11.5px] text-destructive">{errors.title.message}</p> : null}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="task-description">Deskripsi</Label>
            <Textarea
              id="task-description"
              rows={4}
              placeholder="Konteks pekerjaan, langkah reproduksi, atau ekspektasi hasil…"
              {...form.register("description")}
            />
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label>Kategori</Label>
              <Controller
                control={form.control}
                name="categoryId"
                render={({ field }) => (
                  <Select
                    value={field.value || NONE}
                    onValueChange={(value) => field.onChange(value === NONE ? "" : value)}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Pilih kategori" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value={NONE}>Tanpa kategori</SelectItem>
                      {options?.categories.map((category) => (
                        <SelectItem key={category.id} value={category.id}>
                          <span className="flex items-center gap-2">
                            <span
                              className="h-2 w-2 rounded-full"
                              style={{ backgroundColor: category.color }}
                            />
                            {category.name}
                          </span>
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              />
            </div>

            <div className="space-y-1.5">
              <Label>Departemen</Label>
              <Controller
                control={form.control}
                name="departmentId"
                render={({ field }) => (
                  <Select
                    value={field.value || NONE}
                    onValueChange={(value) => field.onChange(value === NONE ? "" : value)}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Pilih departemen" />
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
                )}
              />
            </div>

            <div className="space-y-1.5">
              <Label>Assignee</Label>
              <Controller
                control={form.control}
                name="assigneeId"
                render={({ field }) => (
                  <Select
                    value={field.value || NONE}
                    onValueChange={(value) => field.onChange(value === NONE ? "" : value)}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Belum ditugaskan" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value={NONE}>Belum ditugaskan</SelectItem>
                      {options?.users
                        .filter((user) => user.id !== currentUserId)
                        .map((user) => (
                          <SelectItem key={user.id} value={user.id}>
                            {user.name}
                          </SelectItem>
                        ))}
                    </SelectContent>
                  </Select>
                )}
              />
            </div>

            <div className="space-y-1.5">
              <Label>Prioritas</Label>
              <Controller
                control={form.control}
                name="priority"
                render={({ field }) => (
                  <Select value={field.value} onValueChange={field.onChange}>
                    <SelectTrigger>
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
                )}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="task-deadline">Deadline</Label>
              <Input id="task-deadline" type="date" {...form.register("deadline")} />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="task-tags">Tags</Label>
              <Input id="task-tags" placeholder="backend, urgent" {...form.register("tags")} />
              <p className="text-[10.5px] text-muted-foreground">Pisahkan dengan koma.</p>
            </div>
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Batal
            </Button>
            <Button type="submit" loading={form.formState.isSubmitting}>
              {form.formState.isSubmitting ? null : <Sparkles className="h-4 w-4" />}
              Buat task
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
