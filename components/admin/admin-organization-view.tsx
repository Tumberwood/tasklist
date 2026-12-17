"use client";

import * as React from "react";
import { toast } from "sonner";
import { Building2, Briefcase, Hash, Pencil, Plus, Tags, Trash2 } from "lucide-react";
import { PageHeader, EmptyState } from "@/components/common/page-header";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { api, errorMessage } from "@/lib/client/api";
import { cn } from "@/lib/utils";
import type {
  CategoryRecord,
  DepartmentRecord,
  OrgOptions,
  PositionRecord,
} from "@/lib/client/types";

const NONE = "__none__";

type TabKey = "departments" | "positions" | "categories";
type EntityKey = "department" | "position" | "category";

type OrgForm = {
  name: string;
  code: string;
  description: string;
  isActive: boolean;
  level: string;
  departmentId: string;
  color: string;
};

const EMPTY_FORM: OrgForm = {
  name: "",
  code: "",
  description: "",
  isActive: true,
  level: "1",
  departmentId: "",
  color: "#6366f1",
};

const TABS: Array<{ key: TabKey; label: string; icon: React.ComponentType<{ className?: string }> }> = [
  { key: "departments", label: "Departemen", icon: Building2 },
  { key: "positions", label: "Jabatan", icon: Briefcase },
  { key: "categories", label: "Kategori Task", icon: Tags },
];

const ENTITY_TITLE: Record<EntityKey, string> = {
  department: "departemen",
  position: "jabatan",
  category: "kategori",
};

export function AdminOrganizationView() {
  const [tab, setTab] = React.useState<TabKey>("departments");
  const [loading, setLoading] = React.useState(true);
  const [departments, setDepartments] = React.useState<DepartmentRecord[]>([]);
  const [positions, setPositions] = React.useState<PositionRecord[]>([]);
  const [categories, setCategories] = React.useState<CategoryRecord[]>([]);
  const [options, setOptions] = React.useState<OrgOptions | null>(null);

  const [entity, setEntity] = React.useState<EntityKey | null>(null);
  const [editingId, setEditingId] = React.useState<string | null>(null);
  const [form, setForm] = React.useState<OrgForm>(EMPTY_FORM);
  const [saving, setSaving] = React.useState(false);

  const load = React.useCallback(async () => {
    setLoading(true);
    try {
      const [deptRes, positionList, categoryList, orgOptions] = await Promise.all([
        api.get<{ departments: DepartmentRecord[] }>("/api/admin/departments"),
        api.get<PositionRecord[]>("/api/admin/positions"),
        api.get<CategoryRecord[]>("/api/admin/categories"),
        api.get<OrgOptions>("/api/admin/options"),
      ]);
      setDepartments(deptRes.departments);
      setPositions(positionList);
      setCategories(categoryList);
      setOptions(orgOptions);
    } catch (error) {
      toast.error(errorMessage(error));
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    void load();
  }, [load]);

  const setField = <K extends keyof OrgForm>(key: K, value: OrgForm[K]) => {
    setForm((current) => ({ ...current, [key]: value }));
  };

  const openCreate = () => {
    setEntity(tab === "departments" ? "department" : tab === "positions" ? "position" : "category");
    setEditingId(null);
    setForm(EMPTY_FORM);
  };

  const openEditDepartment = (item: DepartmentRecord) => {
    setEntity("department");
    setEditingId(item.id);
    setForm({
      ...EMPTY_FORM,
      name: item.name,
      code: item.code,
      description: item.description ?? "",
      isActive: item.isActive,
    });
  };

  const openEditPosition = (item: PositionRecord) => {
    setEntity("position");
    setEditingId(item.id);
    setForm({
      ...EMPTY_FORM,
      name: item.name,
      level: String(item.level),
      departmentId: item.departmentId ?? "",
      description: item.description ?? "",
    });
  };

  const openEditCategory = (item: CategoryRecord) => {
    setEntity("category");
    setEditingId(item.id);
    setForm({
      ...EMPTY_FORM,
      name: item.name,
      color: item.color,
      departmentId: item.departmentId ?? "",
      description: item.description ?? "",
      isActive: item.isActive,
    });
  };

  const closeDialog = () => {
    setEntity(null);
    setEditingId(null);
  };

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!entity) return;
    if (form.name.trim().length < 2) {
      toast.error("Nama minimal 2 karakter.");
      return;
    }
    if (entity === "department" && !/^[A-Za-z0-9_-]{2,20}$/.test(form.code.trim())) {
      toast.error("Kode departemen 2–20 karakter (huruf, angka, - atau _).");
      return;
    }
    setSaving(true);
    try {
      if (entity === "department") {
        const payload = {
          name: form.name.trim(),
          code: form.code.trim().toUpperCase(),
          description: form.description.trim() || null,
          isActive: form.isActive,
        };
        if (editingId) await api.patch(`/api/admin/departments/${editingId}`, payload);
        else await api.post("/api/admin/departments", payload);
      } else if (entity === "position") {
        const payload = {
          name: form.name.trim(),
          level: Number(form.level) || 1,
          departmentId: form.departmentId || null,
          description: form.description.trim() || null,
        };
        if (editingId) await api.patch(`/api/admin/positions/${editingId}`, payload);
        else await api.post("/api/admin/positions", payload);
      } else {
        const payload = {
          name: form.name.trim(),
          color: form.color,
          departmentId: form.departmentId || null,
          description: form.description.trim() || null,
          isActive: form.isActive,
        };
        if (editingId) await api.patch(`/api/admin/categories/${editingId}`, payload);
        else await api.post("/api/admin/categories", payload);
      }
      toast.success(
        `${ENTITY_TITLE[entity].slice(0, 1).toUpperCase()}${ENTITY_TITLE[entity].slice(1)} berhasil ${
          editingId ? "diperbarui" : "ditambahkan"
        }.`
      );
      closeDialog();
      await load();
    } catch (error) {
      toast.error(errorMessage(error));
    } finally {
      setSaving(false);
    }
  };

  const remove = async (kind: EntityKey, id: string, name: string) => {
    if (!window.confirm(`Hapus ${ENTITY_TITLE[kind]} “${name}”?`)) return;
    try {
      const base =
        kind === "department"
          ? "/api/admin/departments"
          : kind === "position"
            ? "/api/admin/positions"
            : "/api/admin/categories";
      await api.delete(`${base}/${id}`);
      toast.success("Data dihapus.");
      await load();
    } catch (error) {
      toast.error(errorMessage(error));
    }
  };

  const counts: Record<TabKey, number> = {
    departments: departments.length,
    positions: positions.length,
    categories: categories.length,
  };

  return (
    <div>
      <PageHeader
        title="Organization"
        description="Kelola struktur departemen, jabatan, dan kategori task yang digunakan di seluruh workspace."
        actions={
          <Button onClick={openCreate}>
            <Plus className="h-4 w-4" />
            {tab === "departments" ? "Tambah departemen" : tab === "positions" ? "Tambah jabatan" : "Tambah kategori"}
          </Button>
        }
      />

      <div className="mb-4 flex w-fit items-center gap-1 rounded-xl border bg-card p-1">
        {TABS.map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.key}
              onClick={() => setTab(item.key)}
              className={cn(
                "flex items-center gap-2 rounded-lg px-3.5 py-2 text-[12.5px] font-medium transition-colors",
                tab === item.key
                  ? "bg-primary text-primary-foreground shadow-sm"
                  : "text-muted-foreground hover:bg-accent hover:text-foreground"
              )}
            >
              <Icon className="h-4 w-4" />
              {item.label}
              <span
                className={cn(
                  "rounded-full px-1.5 text-[10px] font-semibold",
                  tab === item.key ? "bg-white/20" : "bg-muted text-muted-foreground"
                )}
              >
                {counts[item.key]}
              </span>
            </button>
          );
        })}
      </div>

      {loading && departments.length === 0 ? (
        <Card className="space-y-3 p-4">
          {Array.from({ length: 5 }).map((_, index) => (
            <div key={index} className="flex items-center gap-3">
              <Skeleton className="h-9 w-9 rounded-lg" />
              <div className="flex-1 space-y-1.5">
                <Skeleton className="h-3.5 w-1/4" />
                <Skeleton className="h-3 w-1/3" />
              </div>
              <Skeleton className="h-6 w-16" />
            </div>
          ))}
        </Card>
      ) : tab === "departments" ? (
        departments.length === 0 ? (
          <EmptyState
            icon={Building2}
            title="Belum ada departemen"
            description="Tambahkan departemen untuk mengelompokkan user dan task."
            action={
              <Button onClick={openCreate}>
                <Plus className="h-4 w-4" /> Tambah departemen
              </Button>
            }
          />
        ) : (
          <Card className="overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[680px] text-left">
                <thead>
                  <tr className="border-b bg-muted/40 text-[10.5px] font-semibold uppercase tracking-wide text-muted-foreground">
                    <th className="px-4 py-2.5">Departemen</th>
                    <th className="px-4 py-2.5">Deskripsi</th>
                    <th className="px-4 py-2.5">User</th>
                    <th className="px-4 py-2.5">Task</th>
                    <th className="px-4 py-2.5">Status</th>
                    <th className="px-4 py-2.5 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {departments.map((item) => (
                    <tr key={item.id} className="hover:bg-accent/30">
                      <td className="px-4 py-3">
                        <p className="text-[12.5px] font-medium">{item.name}</p>
                        <span className="font-mono text-[10px] text-muted-foreground">{item.code}</span>
                      </td>
                      <td className="max-w-[280px] px-4 py-3">
                        <p className="line-clamp-2 text-[11.5px] text-muted-foreground">
                          {item.description || "—"}
                        </p>
                      </td>
                      <td className="px-4 py-3 text-[12px]">{item._count.users}</td>
                      <td className="px-4 py-3 text-[12px]">{item._count.tasks}</td>
                      <td className="px-4 py-3">
                        {item.isActive ? <Badge variant="success">Active</Badge> : <Badge variant="secondary">Inactive</Badge>}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex justify-end gap-0.5">
                          <Button variant="ghost" size="icon-sm" onClick={() => openEditDepartment(item)} aria-label="Edit">
                            <Pencil className="h-3.5 w-3.5" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon-sm"
                            onClick={() => void remove("department", item.id, item.name)}
                            className="text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                            aria-label="Hapus"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        )
      ) : tab === "positions" ? (
        positions.length === 0 ? (
          <EmptyState
            icon={Briefcase}
            title="Belum ada jabatan"
            description="Tambahkan jabatan/posisi untuk melengkapi profil organisasi user."
            action={
              <Button onClick={openCreate}>
                <Plus className="h-4 w-4" /> Tambah jabatan
              </Button>
            }
          />
        ) : (
          <Card className="overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[620px] text-left">
                <thead>
                  <tr className="border-b bg-muted/40 text-[10.5px] font-semibold uppercase tracking-wide text-muted-foreground">
                    <th className="px-4 py-2.5">Jabatan</th>
                    <th className="px-4 py-2.5">Level</th>
                    <th className="px-4 py-2.5">Departemen</th>
                    <th className="px-4 py-2.5">User</th>
                    <th className="px-4 py-2.5">Deskripsi</th>
                    <th className="px-4 py-2.5 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {positions.map((item) => (
                    <tr key={item.id} className="hover:bg-accent/30">
                      <td className="px-4 py-3 text-[12.5px] font-medium">{item.name}</td>
                      <td className="px-4 py-3">
                        <Badge variant="outline">Level {item.level}</Badge>
                      </td>
                      <td className="px-4 py-3 text-[12px] text-muted-foreground">
                        {item.department?.name ?? "—"}
                      </td>
                      <td className="px-4 py-3 text-[12px]">{item._count.users}</td>
                      <td className="max-w-[260px] px-4 py-3">
                        <p className="line-clamp-2 text-[11.5px] text-muted-foreground">{item.description || "—"}</p>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex justify-end gap-0.5">
                          <Button variant="ghost" size="icon-sm" onClick={() => openEditPosition(item)} aria-label="Edit">
                            <Pencil className="h-3.5 w-3.5" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon-sm"
                            onClick={() => void remove("position", item.id, item.name)}
                            className="text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                            aria-label="Hapus"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        )
      ) : categories.length === 0 ? (
        <EmptyState
          icon={Hash}
          title="Belum ada kategori"
          description="Kategori membantu tim mengklasifikasikan task seperti Bug, Feature, atau Support."
          action={
            <Button onClick={openCreate}>
              <Plus className="h-4 w-4" /> Tambah kategori
            </Button>
          }
        />
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {categories.map((item) => (
            <Card key={item.id} className="p-4">
              <div className="flex items-start gap-3">
                <span
                  className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-[11px] font-bold"
                  style={{ backgroundColor: `${item.color}1f`, color: item.color }}
                >
                  {item.name.slice(0, 2).toUpperCase()}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5">
                    <p className="truncate text-[13px] font-semibold">{item.name}</p>
                    {!item.isActive ? <Badge variant="secondary">Nonaktif</Badge> : null}
                  </div>
                  <p className="font-mono text-[10px] text-muted-foreground">{item.slug}</p>
                </div>
                <div className="flex gap-0.5">
                  <Button variant="ghost" size="icon-sm" onClick={() => openEditCategory(item)} aria-label="Edit">
                    <Pencil className="h-3.5 w-3.5" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    onClick={() => void remove("category", item.id, item.name)}
                    className="text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                    aria-label="Hapus"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </div>
              <p className="mt-2.5 line-clamp-2 min-h-[32px] text-[11.5px] text-muted-foreground">
                {item.description || "Tanpa deskripsi."}
              </p>
              <div className="mt-3 flex items-center justify-between border-t pt-2.5 text-[11px] text-muted-foreground">
                <span>{item.department?.name ?? "Semua departemen"}</span>
                <span>{item._count.tasks} task</span>
              </div>
            </Card>
          ))}
        </div>
      )}

      <Dialog open={Boolean(entity)} onOpenChange={(open) => (!open ? closeDialog() : undefined)}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>
              {editingId ? "Edit" : "Tambah"} {entity ? ENTITY_TITLE[entity] : ""}
            </DialogTitle>
            <DialogDescription>
              {entity === "department"
                ? "Departemen mengelompokkan user, jabatan, dan task."
                : entity === "position"
                  ? "Jabatan melekat pada user dan dapat dikaitkan dengan departemen."
                  : "Kategori digunakan untuk mengklasifikasikan task beserta warna penandanya."}
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={submit} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="org-name">Nama</Label>
              <Input
                id="org-name"
                value={form.name}
                onChange={(event) => setField("name", event.target.value)}
                autoFocus
              />
            </div>

            {entity === "department" ? (
              <div className="space-y-1.5">
                <Label htmlFor="org-code">Kode</Label>
                <Input
                  id="org-code"
                  value={form.code}
                  onChange={(event) => setField("code", event.target.value.toUpperCase())}
                  placeholder="Contoh: IT, HR, FIN"
                  maxLength={20}
                />
              </div>
            ) : null}

            {entity === "position" ? (
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label>Departemen</Label>
                  <Select
                    value={form.departmentId || NONE}
                    onValueChange={(value) => setField("departmentId", value === NONE ? "" : value)}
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
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="org-level">Level (1–20)</Label>
                  <Input
                    id="org-level"
                    type="number"
                    min={1}
                    max={20}
                    value={form.level}
                    onChange={(event) => setField("level", event.target.value)}
                  />
                </div>
              </div>
            ) : null}

            {entity === "category" ? (
              <div className="grid gap-3 sm:grid-cols-[1fr_120px]">
                <div className="space-y-1.5">
                  <Label>Departemen</Label>
                  <Select
                    value={form.departmentId || NONE}
                    onValueChange={(value) => setField("departmentId", value === NONE ? "" : value)}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Semua departemen" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value={NONE}>Semua departemen</SelectItem>
                      {options?.departments.map((department) => (
                        <SelectItem key={department.id} value={department.id}>
                          {department.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="org-color">Warna</Label>
                  <div className="flex items-center gap-2">
                    <input
                      id="org-color"
                      type="color"
                      value={form.color}
                      onChange={(event) => setField("color", event.target.value)}
                      className="h-9 w-10 cursor-pointer rounded-md bg-transparent"
                    />
                    <Input
                      value={form.color}
                      onChange={(event) => {
                        const value = event.target.value;
                        if (/^#([0-9a-fA-F]{0,6})$/.test(value)) setField("color", value);
                      }}
                      className="font-mono text-[11.5px]"
                      maxLength={7}
                    />
                  </div>
                </div>
              </div>
            ) : null}

            <div className="space-y-1.5">
              <Label htmlFor="org-description">Deskripsi</Label>
              <Textarea
                id="org-description"
                rows={2}
                value={form.description}
                onChange={(event) => setField("description", event.target.value)}
                placeholder="Opsional"
              />
            </div>

            {entity !== "position" ? (
              <label className="flex cursor-pointer items-center justify-between rounded-lg border px-3 py-2.5">
                <span>
                  <span className="block text-[12.5px] font-medium">Aktif</span>
                  <span className="block text-[11px] text-muted-foreground">
                    {entity === "department"
                      ? "Departemen nonaktif tidak dapat dipilih untuk user/task baru."
                      : "Kategori nonaktif tidak tampil pada pilihan pembuatan task."}
                  </span>
                </span>
                <Switch checked={form.isActive} onCheckedChange={(checked) => setField("isActive", checked)} />
              </label>
            ) : null}

            <DialogFooter>
              <Button type="button" variant="outline" onClick={closeDialog}>
                Batal
              </Button>
              <Button type="submit" loading={saving}>
                {saving ? null : <Plus className="h-4 w-4" />}
                {editingId ? "Simpan perubahan" : "Simpan"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
