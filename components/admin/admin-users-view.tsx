"use client";

import * as React from "react";
import { toast } from "sonner";
import {
  ChevronLeft,
  ChevronRight,
  KeyRound,
  MoreHorizontal,
  Pencil,
  Plus,
  Search,
  UserPlus,
  UserX,
  Users,
} from "lucide-react";
import { PageHeader, EmptyState } from "@/components/common/page-header";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { UserAvatar } from "@/components/ui/avatar";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { api, errorMessage } from "@/lib/client/api";
import { formatDateTime, formatRelative } from "@/lib/client/format";
import { cn } from "@/lib/utils";
import type { AdminUser, OrgOptions } from "@/lib/client/types";

const ALL = "__all__";
const NONE = "__none__";

type UsersResponse = {
  items: AdminUser[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
};

type UserFormState = {
  name: string;
  username: string;
  email: string;
  password: string;
  roleId: string;
  departmentId: string;
  positionId: string;
  jobTitle: string;
  phone: string;
  status: "ACTIVE" | "INACTIVE" | "SUSPENDED";
};

const EMPTY_FORM: UserFormState = {
  name: "",
  username: "",
  email: "",
  password: "",
  roleId: "",
  departmentId: "",
  positionId: "",
  jobTitle: "",
  phone: "",
  status: "ACTIVE",
};

function statusBadge(status: AdminUser["status"]) {
  if (status === "ACTIVE") return <Badge variant="success">Active</Badge>;
  if (status === "SUSPENDED") return <Badge variant="danger">Suspended</Badge>;
  return <Badge variant="secondary">Inactive</Badge>;
}

export function AdminUsersView({ currentUserId }: { currentUserId: string }) {
  const [options, setOptions] = React.useState<OrgOptions | null>(null);
  const [data, setData] = React.useState<UsersResponse | null>(null);
  const [loading, setLoading] = React.useState(true);

  const [search, setSearch] = React.useState("");
  const [query, setQuery] = React.useState("");
  const [status, setStatus] = React.useState("");
  const [roleId, setRoleId] = React.useState("");
  const [page, setPage] = React.useState(1);

  const [dialogOpen, setDialogOpen] = React.useState(false);
  const [editing, setEditing] = React.useState<AdminUser | null>(null);
  const [form, setForm] = React.useState<UserFormState>(EMPTY_FORM);
  const [saving, setSaving] = React.useState(false);

  const [pwUser, setPwUser] = React.useState<AdminUser | null>(null);
  const [newPassword, setNewPassword] = React.useState("");
  const [pwSaving, setPwSaving] = React.useState(false);

  React.useEffect(() => {
    const timer = setTimeout(() => {
      setQuery(search.trim());
      setPage(1);
    }, 320);
    return () => clearTimeout(timer);
  }, [search]);

  const loadOptions = React.useCallback(async () => {
    try {
      setOptions(await api.get<OrgOptions>("/api/admin/options"));
    } catch {
      // Filter dropdowns stay empty when options fail.
    }
  }, []);

  const load = React.useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ page: String(page), pageSize: "10" });
      if (query) params.set("q", query);
      if (status) params.set("status", status);
      if (roleId) params.set("roleId", roleId);
      const result = await api.get<UsersResponse>(`/api/admin/users?${params.toString()}`);
      setData(result);
    } catch (error) {
      toast.error(errorMessage(error));
    } finally {
      setLoading(false);
    }
  }, [page, query, status, roleId]);

  React.useEffect(() => {
    void loadOptions();
  }, [loadOptions]);

  React.useEffect(() => {
    void load();
  }, [load]);

  const openCreate = () => {
    setEditing(null);
    setForm({ ...EMPTY_FORM, roleId: options?.roles.find((role) => role.slug === "staff")?.id ?? "" });
    setDialogOpen(true);
  };

  const openEdit = (user: AdminUser) => {
    setEditing(user);
    setForm({
      name: user.name,
      username: user.username,
      email: user.email,
      password: "",
      roleId: user.role.id,
      departmentId: user.department?.id ?? "",
      positionId: user.position?.id ?? "",
      jobTitle: user.jobTitle ?? "",
      phone: user.phone ?? "",
      status: user.status,
    });
    setDialogOpen(true);
  };

  const setField = <K extends keyof UserFormState>(key: K, value: UserFormState[K]) => {
    setForm((current) => ({ ...current, [key]: value }));
  };

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!form.name.trim() || !form.username.trim() || !form.email.trim() || !form.roleId) {
      toast.error("Nama, username, email, dan role wajib diisi.");
      return;
    }
    if (!editing && form.password.length < 8) {
      toast.error("Password minimal 8 karakter.");
      return;
    }
    setSaving(true);
    try {
      const payload: Record<string, unknown> = {
        name: form.name.trim(),
        username: form.username.trim(),
        email: form.email.trim(),
        roleId: form.roleId,
        departmentId: form.departmentId || null,
        positionId: form.positionId || null,
        jobTitle: form.jobTitle.trim() || null,
        phone: form.phone.trim() || null,
        status: form.status,
      };
      if (editing) {
        await api.patch(`/api/admin/users/${editing.id}`, payload);
        toast.success("Data user berhasil diperbarui.");
      } else {
        payload.password = form.password;
        const created = await api.post<AdminUser>("/api/admin/users", payload);
        toast.success(`User ${created.name} berhasil dibuat.`);
      }
      setDialogOpen(false);
      await Promise.all([load(), loadOptions()]);
    } catch (error) {
      toast.error(errorMessage(error));
    } finally {
      setSaving(false);
    }
  };

  const submitPassword = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!pwUser) return;
    if (newPassword.length < 8) {
      toast.error("Password minimal 8 karakter.");
      return;
    }
    setPwSaving(true);
    try {
      await api.post(`/api/admin/users/${pwUser.id}/password`, { newPassword });
      toast.success(`Password ${pwUser.name} berhasil direset.`);
      setPwUser(null);
      setNewPassword("");
    } catch (error) {
      toast.error(errorMessage(error));
    } finally {
      setPwSaving(false);
    }
  };

  const deactivate = async (user: AdminUser) => {
    if (!window.confirm(`Nonaktifkan akun ${user.name}? User tidak akan bisa login lagi.`)) return;
    try {
      await api.delete(`/api/admin/users/${user.id}`);
      toast.success("User dinonaktifkan.");
      await Promise.all([load(), loadOptions()]);
    } catch (error) {
      toast.error(errorMessage(error));
    }
  };

  const positionOptions = (options?.positions ?? []).filter(
    (position) => !form.departmentId || position.departmentId === form.departmentId
  );

  return (
    <div>
      <PageHeader
        title="Users"
        description="Kelola akun pengguna, role, departemen, dan status aktifasi."
        actions={
          <Button onClick={openCreate}>
            <UserPlus className="h-4 w-4" /> Tambah user
          </Button>
        }
      />

      <Card className="mb-4 p-3">
        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-[1fr_170px_190px]">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Cari nama, username, email, jabatan…"
              className="pl-9"
            />
          </div>
          <Select
            value={status || ALL}
            onValueChange={(value) => {
              setStatus(value === ALL ? "" : value);
              setPage(1);
            }}
          >
            <SelectTrigger>
              <SelectValue placeholder="Semua status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL}>Semua status</SelectItem>
              <SelectItem value="ACTIVE">Active</SelectItem>
              <SelectItem value="INACTIVE">Inactive</SelectItem>
              <SelectItem value="SUSPENDED">Suspended</SelectItem>
            </SelectContent>
          </Select>
          <Select
            value={roleId || ALL}
            onValueChange={(value) => {
              setRoleId(value === ALL ? "" : value);
              setPage(1);
            }}
          >
            <SelectTrigger>
              <SelectValue placeholder="Semua role" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL}>Semua role</SelectItem>
              {options?.roles.map((role) => (
                <SelectItem key={role.id} value={role.id}>
                  {role.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </Card>

      {loading && !data ? (
        <Card className="space-y-3 p-4">
          {Array.from({ length: 6 }).map((_, index) => (
            <div key={index} className="flex items-center gap-3">
              <Skeleton className="h-9 w-9 rounded-full" />
              <div className="flex-1 space-y-1.5">
                <Skeleton className="h-3.5 w-1/3" />
                <Skeleton className="h-3 w-1/4" />
              </div>
              <Skeleton className="h-5 w-16" />
            </div>
          ))}
        </Card>
      ) : !data || data.items.length === 0 ? (
        <EmptyState
          icon={Users}
          title="Tidak ada user"
          description={
            query || status || roleId
              ? "Coba ubah filter pencarian Anda."
              : "Tambahkan user pertama untuk mulai berkolaborasi."
          }
          action={
            <Button onClick={openCreate}>
              <UserPlus className="h-4 w-4" /> Tambah user
            </Button>
          }
        />
      ) : (
        <Card className={cn("overflow-hidden", loading && "opacity-60")}>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] text-left">
              <thead>
                <tr className="border-b bg-muted/40 text-[10.5px] font-semibold uppercase tracking-wide text-muted-foreground">
                  <th className="px-4 py-2.5">User</th>
                  <th className="px-4 py-2.5">Role</th>
                  <th className="px-4 py-2.5">Departemen & jabatan</th>
                  <th className="px-4 py-2.5">Status</th>
                  <th className="px-4 py-2.5">Login terakhir</th>
                  <th className="px-4 py-2.5 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {data.items.map((user) => (
                  <tr key={user.id} className="transition-colors hover:bg-accent/30">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2.5">
                        <UserAvatar user={user} className="h-8 w-8" />
                        <div className="min-w-0">
                          <p className="truncate text-[12.5px] font-medium">
                            {user.name}
                            {user.id === currentUserId ? (
                              <span className="ml-1.5 text-[10px] font-normal text-muted-foreground">(Anda)</span>
                            ) : null}
                          </p>
                          <p className="truncate text-[11px] text-muted-foreground">
                            @{user.username} · {user.email}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <Badge variant="secondary">{user.role.name}</Badge>
                    </td>
                    <td className="px-4 py-3">
                      <p className="text-[12px]">{user.department?.name ?? "—"}</p>
                      <p className="text-[10.5px] text-muted-foreground">
                        {user.position?.name ?? user.jobTitle ?? "—"}
                      </p>
                    </td>
                    <td className="px-4 py-3">{statusBadge(user.status)}</td>
                    <td className="px-4 py-3">
                      <p className="text-[12px]">{user.lastLoginAt ? formatRelative(user.lastLoginAt) : "Belum pernah"}</p>
                      {user.lastLoginAt ? (
                        <p className="text-[10.5px] text-muted-foreground">{formatDateTime(user.lastLoginAt)}</p>
                      ) : null}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="icon-sm" aria-label={`Aksi untuk ${user.name}`}>
                            <MoreHorizontal className="h-4 w-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end" className="w-48">
                          <DropdownMenuItem onClick={() => openEdit(user)}>
                            <Pencil /> Edit user
                          </DropdownMenuItem>
                          <DropdownMenuItem
                            onClick={() => {
                              setPwUser(user);
                              setNewPassword("");
                            }}
                          >
                            <KeyRound /> Reset password
                          </DropdownMenuItem>
                          {user.id !== currentUserId ? (
                            <>
                              <DropdownMenuSeparator />
                              <DropdownMenuItem
                                onClick={() => void deactivate(user)}
                                className="text-destructive focus:bg-destructive/10 focus:text-destructive"
                              >
                                <UserX /> Nonaktifkan
                              </DropdownMenuItem>
                            </>
                          ) : null}
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {data && data.totalPages > 1 ? (
        <div className="mt-4 flex items-center justify-between">
          <p className="text-[11.5px] text-muted-foreground">
            Halaman {data.page} dari {data.totalPages} · {data.total} user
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

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary/10 text-primary">
                {editing ? <Pencil className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
              </span>
              {editing ? `Edit ${editing.name}` : "Tambah user baru"}
            </DialogTitle>
            <DialogDescription>
              {editing
                ? "Perbarui data akun, role, dan penempatan organisasi."
                : "Akun baru dapat langsung login menggunakan email/username dan password yang Anda tentukan."}
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={submit} className="space-y-4">
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="user-name">Nama lengkap</Label>
                <Input
                  id="user-name"
                  value={form.name}
                  onChange={(event) => setField("name", event.target.value)}
                  autoFocus
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="user-username">Username</Label>
                <Input
                  id="user-username"
                  value={form.username}
                  onChange={(event) => setField("username", event.target.value)}
                  placeholder="huruf, angka, titik, underscore, strip"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="user-email">Email</Label>
                <Input
                  id="user-email"
                  type="email"
                  value={form.email}
                  onChange={(event) => setField("email", event.target.value)}
                />
              </div>
              {!editing ? (
                <div className="space-y-1.5">
                  <Label htmlFor="user-password">Password</Label>
                  <Input
                    id="user-password"
                    type="password"
                    value={form.password}
                    onChange={(event) => setField("password", event.target.value)}
                    placeholder="Min. 8 karakter, huruf besar/kecil & angka"
                  />
                </div>
              ) : null}
              <div className="space-y-1.5">
                <Label>Role</Label>
                <Select value={form.roleId} onValueChange={(value) => setField("roleId", value)}>
                  <SelectTrigger>
                    <SelectValue placeholder="Pilih role" />
                  </SelectTrigger>
                  <SelectContent>
                    {options?.roles.map((role) => (
                      <SelectItem key={role.id} value={role.id}>
                        {role.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>Status</Label>
                <Select
                  value={form.status}
                  onValueChange={(value) => setField("status", value as UserFormState["status"])}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="ACTIVE">Active</SelectItem>
                    <SelectItem value="INACTIVE">Inactive</SelectItem>
                    <SelectItem value="SUSPENDED">Suspended</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>Departemen</Label>
                <Select
                  value={form.departmentId || NONE}
                  onValueChange={(value) => {
                    const next = value === NONE ? "" : value;
                    setForm((current) => ({ ...current, departmentId: next, positionId: "" }));
                  }}
                >
                  <SelectTrigger>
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
              </div>
              <div className="space-y-1.5">
                <Label>Jabatan (posisi)</Label>
                <Select
                  value={form.positionId || NONE}
                  onValueChange={(value) => setField("positionId", value === NONE ? "" : value)}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Tanpa posisi" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value={NONE}>Tanpa posisi</SelectItem>
                    {positionOptions.map((position) => (
                      <SelectItem key={position.id} value={position.id}>
                        {position.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="user-job">Job title</Label>
                <Input
                  id="user-job"
                  value={form.jobTitle}
                  onChange={(event) => setField("jobTitle", event.target.value)}
                  placeholder="Opsional"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="user-phone">Telepon</Label>
                <Input
                  id="user-phone"
                  value={form.phone}
                  onChange={(event) => setField("phone", event.target.value)}
                  placeholder="Opsional"
                />
              </div>
            </div>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>
                Batal
              </Button>
              <Button type="submit" loading={saving}>
                {saving ? null : editing ? <Pencil className="h-4 w-4" /> : <UserPlus className="h-4 w-4" />}
                {editing ? "Simpan perubahan" : "Buat user"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog
        open={Boolean(pwUser)}
        onOpenChange={(open) => {
          if (!open) {
            setPwUser(null);
            setNewPassword("");
          }
        }}
      >
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Reset password</DialogTitle>
            <DialogDescription>
              Tetapkan password baru untuk <span className="font-medium text-foreground">{pwUser?.name}</span>. Semua
              session user tersebut akan diakhiri.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={submitPassword} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="reset-pw">Password baru</Label>
              <Input
                id="reset-pw"
                type="text"
                value={newPassword}
                onChange={(event) => setNewPassword(event.target.value)}
                placeholder="Min. 8 karakter, huruf besar/kecil & angka"
                autoFocus
              />
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setPwUser(null)}>
                Batal
              </Button>
              <Button type="submit" loading={pwSaving}>
                <KeyRound className="h-4 w-4" /> Reset password
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
