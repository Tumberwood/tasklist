"use client";

import * as React from "react";
import { toast } from "sonner";
import { Check, Lock, Pencil, Plus, ShieldCheck, Trash2, Users } from "lucide-react";
import { PageHeader, EmptyState } from "@/components/common/page-header";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { api, errorMessage } from "@/lib/client/api";
import { cn } from "@/lib/utils";
import type { PermissionRecord, RoleRecord } from "@/lib/client/types";

export function AdminRolesView() {
  const [roles, setRoles] = React.useState<RoleRecord[]>([]);
  const [permissions, setPermissions] = React.useState<PermissionRecord[]>([]);
  const [loading, setLoading] = React.useState(true);

  const [dialogOpen, setDialogOpen] = React.useState(false);
  const [editing, setEditing] = React.useState<RoleRecord | null>(null);
  const [name, setName] = React.useState("");
  const [description, setDescription] = React.useState("");
  const [selected, setSelected] = React.useState<Set<string>>(new Set());
  const [saving, setSaving] = React.useState(false);

  const load = React.useCallback(async () => {
    setLoading(true);
    try {
      const [roleList, permissionList] = await Promise.all([
        api.get<RoleRecord[]>("/api/admin/roles"),
        api.get<PermissionRecord[]>("/api/admin/permissions"),
      ]);
      setRoles(roleList);
      setPermissions(permissionList);
    } catch (error) {
      toast.error(errorMessage(error));
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    void load();
  }, [load]);

  const groups = React.useMemo(() => {
    const map = new Map<string, PermissionRecord[]>();
    for (const permission of permissions) {
      const list = map.get(permission.group) ?? [];
      list.push(permission);
      map.set(permission.group, list);
    }
    return [...map.entries()];
  }, [permissions]);

  const openCreate = () => {
    setEditing(null);
    setName("");
    setDescription("");
    setSelected(new Set());
    setDialogOpen(true);
  };

  const openEdit = (role: RoleRecord) => {
    setEditing(role);
    setName(role.name);
    setDescription(role.description ?? "");
    setSelected(new Set(role.permissions.map((permission) => permission.key)));
    setDialogOpen(true);
  };

  const toggle = (key: string) => {
    setSelected((current) => {
      const next = new Set(current);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  };

  const toggleGroup = (list: PermissionRecord[], enable: boolean) => {
    setSelected((current) => {
      const next = new Set(current);
      for (const permission of list) {
        if (enable) next.add(permission.key);
        else next.delete(permission.key);
      }
      return next;
    });
  };

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (name.trim().length < 2) {
      toast.error("Nama role minimal 2 karakter.");
      return;
    }
    setSaving(true);
    try {
      const payload = {
        name: name.trim(),
        description: description.trim() || null,
        permissionKeys: [...selected],
      };
      if (editing) {
        await api.patch(`/api/admin/roles/${editing.id}`, payload);
        toast.success("Role berhasil diperbarui.");
      } else {
        await api.post("/api/admin/roles", payload);
        toast.success("Role baru berhasil dibuat.");
      }
      setDialogOpen(false);
      await load();
    } catch (error) {
      toast.error(errorMessage(error));
    } finally {
      setSaving(false);
    }
  };

  const remove = async (role: RoleRecord) => {
    if (!window.confirm(`Hapus role ${role.name}? Tindakan ini tidak dapat dibatalkan.`)) return;
    try {
      await api.delete(`/api/admin/roles/${role.id}`);
      toast.success("Role dihapus.");
      await load();
    } catch (error) {
      toast.error(errorMessage(error));
    }
  };

  return (
    <div>
      <PageHeader
        title="Roles & Permissions"
        description="Atur role dinamis dan tentukan permission yang dimiliki setiap role. Perubahan berlaku untuk semua user dengan role tersebut."
        actions={
          <Button onClick={openCreate}>
            <Plus className="h-4 w-4" /> Tambah role
          </Button>
        }
      />

      {loading && roles.length === 0 ? (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 6 }).map((_, index) => (
            <Card key={index} className="space-y-3 p-4">
              <Skeleton className="h-5 w-1/2" />
              <Skeleton className="h-3 w-full" />
              <Skeleton className="h-3 w-2/3" />
              <div className="flex gap-1.5">
                <Skeleton className="h-5 w-16" />
                <Skeleton className="h-5 w-20" />
              </div>
            </Card>
          ))}
        </div>
      ) : roles.length === 0 ? (
        <EmptyState
          icon={ShieldCheck}
          title="Belum ada role"
          description="Buat role pertama untuk mengatur hak akses pengguna."
          action={
            <Button onClick={openCreate}>
              <Plus className="h-4 w-4" /> Tambah role
            </Button>
          }
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {roles.map((role) => (
            <Card key={role.id} className="flex flex-col p-4">
              <div className="flex items-start gap-3">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                  <ShieldCheck className="h-4 w-4" />
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <p className="truncate text-[14px] font-semibold">{role.name}</p>
                    {role.isSystem ? (
                      <Badge variant="secondary" className="gap-1 px-1.5 py-0 text-[9.5px]">
                        <Lock className="h-2.5 w-2.5" /> Sistem
                      </Badge>
                    ) : null}
                  </div>
                  <p className="font-mono text-[10.5px] text-muted-foreground">{role.slug}</p>
                </div>
                <div className="flex items-center gap-0.5">
                  <Button variant="ghost" size="icon-sm" onClick={() => openEdit(role)} aria-label={`Edit ${role.name}`}>
                    <Pencil className="h-3.5 w-3.5" />
                  </Button>
                  {!role.isSystem ? (
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      onClick={() => void remove(role)}
                      aria-label={`Hapus ${role.name}`}
                      className="text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  ) : null}
                </div>
              </div>

              <p className="mt-2.5 line-clamp-2 min-h-[34px] text-[12px] text-muted-foreground">
                {role.description || "Tanpa deskripsi."}
              </p>

              <div className="mt-3 flex flex-wrap gap-1">
                {role.permissions.slice(0, 6).map((permission) => (
                  <span
                    key={permission.id}
                    className="rounded-md border bg-muted/40 px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground"
                  >
                    {permission.name}
                  </span>
                ))}
                {role.permissions.length > 6 ? (
                  <span className="rounded-md border px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground">
                    +{role.permissions.length - 6} lainnya
                  </span>
                ) : null}
                {role.permissions.length === 0 ? (
                  <span className="text-[11px] italic text-muted-foreground">Belum ada permission</span>
                ) : null}
              </div>

              <div className="mt-4 flex items-center justify-between border-t pt-3 text-[11px] text-muted-foreground">
                <span className="flex items-center gap-1.5">
                  <Users className="h-3.5 w-3.5" /> {role.userCount} user
                </span>
                <span>{role.permissions.length} permission</span>
              </div>
            </Card>
          ))}
        </div>
      )}

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-3xl">
          <DialogHeader>
            <DialogTitle>{editing ? `Edit role ${editing.name}` : "Tambah role baru"}</DialogTitle>
            <DialogDescription>
              Centang permission yang boleh dilakukan oleh user dengan role ini. Perubahan langsung berlaku
              pada pemeriksaan authorization di backend.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={submit} className="space-y-4">
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="role-name">Nama role</Label>
                <Input
                  id="role-name"
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  placeholder="Contoh: Supervisor"
                  autoFocus
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="role-description">Deskripsi</Label>
                <Textarea
                  id="role-description"
                  rows={1}
                  value={description}
                  onChange={(event) => setDescription(event.target.value)}
                  placeholder="Opsional"
                  className="min-h-[38px] resize-none"
                />
              </div>
            </div>

            <div className="flex items-center justify-between rounded-lg border bg-muted/30 px-3 py-2">
              <p className="text-[12px] font-medium">
                Permission terpilih: <span className="text-primary">{selected.size}</span> / {permissions.length}
              </p>
              <div className="flex gap-1.5">
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="h-7 text-[11px]"
                  onClick={() => setSelected(new Set(permissions.map((permission) => permission.key)))}
                >
                  Pilih semua
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="h-7 text-[11px]"
                  onClick={() => setSelected(new Set())}
                >
                  Kosongkan
                </Button>
              </div>
            </div>

            <div className="scrollbar-thin max-h-[46vh] space-y-3 overflow-y-auto pr-1">
              {groups.map(([group, list]) => {
                const allSelected = list.every((permission) => selected.has(permission.key));
                return (
                  <div key={group} className="rounded-xl border p-3">
                    <div className="mb-2 flex items-center justify-between">
                      <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                        {group}
                      </p>
                      <button
                        type="button"
                        onClick={() => toggleGroup(list, !allSelected)}
                        className="text-[10.5px] font-medium text-primary hover:underline"
                      >
                        {allSelected ? "Lepas semua" : "Pilih semua"}
                      </button>
                    </div>
                    <div className="grid gap-1.5 sm:grid-cols-2">
                      {list.map((permission) => {
                        const active = selected.has(permission.key);
                        return (
                          <button
                            type="button"
                            key={permission.key}
                            onClick={() => toggle(permission.key)}
                            className={cn(
                              "flex items-start gap-2 rounded-lg border px-2.5 py-2 text-left transition-colors",
                              active
                                ? "border-primary/40 bg-primary/[0.06]"
                                : "border-transparent bg-muted/30 hover:bg-muted/60"
                            )}
                          >
                            <span
                              className={cn(
                                "mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded border",
                                active
                                  ? "border-primary bg-primary text-primary-foreground"
                                  : "border-input bg-background"
                              )}
                            >
                              {active ? <Check className="h-3 w-3" /> : null}
                            </span>
                            <span className="min-w-0">
                              <span className="block text-[12px] font-medium leading-tight">{permission.name}</span>
                              <span className="mt-0.5 block font-mono text-[9.5px] text-muted-foreground">
                                {permission.key}
                              </span>
                              {permission.description ? (
                                <span className="mt-0.5 block text-[10.5px] leading-snug text-muted-foreground">
                                  {permission.description}
                                </span>
                              ) : null}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>
                Batal
              </Button>
              <Button type="submit" loading={saving}>
                {saving ? null : <ShieldCheck className="h-4 w-4" />}
                {editing ? "Simpan perubahan" : "Buat role"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
