"use client";

import * as React from "react";
import { toast } from "sonner";
import { KeyRound, MonitorSmartphone, ShieldCheck, Trash2 } from "lucide-react";
import { PageHeader } from "@/components/common/page-header";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { api, errorMessage } from "@/lib/client/api";
import { formatDateTime, formatRelative } from "@/lib/client/format";

type SessionItem = {
  id: string;
  ipAddress: string | null;
  userAgent: string | null;
  createdAt: string;
  lastSeenAt: string;
  expiresAt: string;
  current: boolean;
};

function describeAgent(userAgent: string | null) {
  if (!userAgent) return "Perangkat tidak dikenal";
  if (/Edg\//.test(userAgent)) return "Microsoft Edge";
  if (/Chrome\//.test(userAgent) && !/Chromium/.test(userAgent)) return "Google Chrome";
  if (/Firefox\//.test(userAgent)) return "Mozilla Firefox";
  if (/Safari\//.test(userAgent)) return "Safari";
  if (/curl|node|undici/i.test(userAgent)) return userAgent.slice(0, 60);
  return userAgent.slice(0, 60);
}

export function SecurityView() {
  const [sessions, setSessions] = React.useState<SessionItem[]>([]);
  const [loadingSessions, setLoadingSessions] = React.useState(true);
  const [revoking, setRevoking] = React.useState<string | null>(null);

  const [currentPassword, setCurrentPassword] = React.useState("");
  const [newPassword, setNewPassword] = React.useState("");
  const [confirmPassword, setConfirmPassword] = React.useState("");
  const [changing, setChanging] = React.useState(false);

  const loadSessions = React.useCallback(async () => {
    setLoadingSessions(true);
    try {
      const result = await api.get<{ sessions: SessionItem[] }>("/api/auth/sessions");
      setSessions(result.sessions);
    } catch (error) {
      toast.error(errorMessage(error));
    } finally {
      setLoadingSessions(false);
    }
  }, []);

  React.useEffect(() => {
    void loadSessions();
  }, [loadSessions]);

  const changePassword = async (event: React.FormEvent) => {
    event.preventDefault();
    if (newPassword !== confirmPassword) {
      toast.error("Konfirmasi password tidak sama.");
      return;
    }
    setChanging(true);
    try {
      const result = await api.post<{ message: string }>("/api/auth/change-password", {
        currentPassword,
        newPassword,
        confirmPassword,
      });
      toast.success(result.message);
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      await loadSessions();
    } catch (error) {
      toast.error(errorMessage(error));
    } finally {
      setChanging(false);
    }
  };

  const revoke = async (session: SessionItem) => {
    if (!window.confirm("Akhiri session perangkat ini?")) return;
    setRevoking(session.id);
    try {
      await api.delete(`/api/auth/sessions/${session.id}`);
      toast.success("Session diakhiri.");
      await loadSessions();
    } catch (error) {
      toast.error(errorMessage(error));
    } finally {
      setRevoking(null);
    }
  };

  const passwordStrength = (() => {
    let score = 0;
    if (newPassword.length >= 8) score += 1;
    if (/[A-Z]/.test(newPassword) && /[a-z]/.test(newPassword)) score += 1;
    if (/[0-9]/.test(newPassword)) score += 1;
    if (/[^A-Za-z0-9]/.test(newPassword) && newPassword.length >= 10) score += 1;
    return score;
  })();

  return (
    <div>
      <PageHeader
        title="Security"
        description="Kelola password dan pantau perangkat yang sedang masuk ke akun Anda."
      />

      <div className="grid gap-5 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-[15px]">
              <KeyRound className="h-4 w-4 text-muted-foreground" /> Ubah password
            </CardTitle>
            <CardDescription className="text-[12px]">
              Setelah password diubah, semua session lain di perangkat berbeda akan diakhiri otomatis.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={changePassword} className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="current-password">Password saat ini</Label>
                <Input
                  id="current-password"
                  type="password"
                  autoComplete="current-password"
                  value={currentPassword}
                  onChange={(event) => setCurrentPassword(event.target.value)}
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="new-password">Password baru</Label>
                <Input
                  id="new-password"
                  type="password"
                  autoComplete="new-password"
                  value={newPassword}
                  onChange={(event) => setNewPassword(event.target.value)}
                  required
                />
                <div className="flex items-center gap-2">
                  <div className="grid flex-1 grid-cols-4 gap-1">
                    {[0, 1, 2, 3].map((index) => (
                      <span
                        key={index}
                        className={
                          index < passwordStrength
                            ? passwordStrength <= 2
                              ? "h-1 rounded-full bg-amber-500"
                              : "h-1 rounded-full bg-emerald-500"
                            : "h-1 rounded-full bg-muted"
                        }
                      />
                    ))}
                  </div>
                  <span className="text-[10.5px] text-muted-foreground">
                    {passwordStrength <= 1 ? "Lemah" : passwordStrength === 2 ? "Cukup" : passwordStrength === 3 ? "Kuat" : "Sangat kuat"}
                  </span>
                </div>
                <p className="text-[10.5px] text-muted-foreground">
                  Minimal 8 karakter dengan huruf besar, huruf kecil, dan angka.
                </p>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="confirm-password">Konfirmasi password baru</Label>
                <Input
                  id="confirm-password"
                  type="password"
                  autoComplete="new-password"
                  value={confirmPassword}
                  onChange={(event) => setConfirmPassword(event.target.value)}
                  required
                />
              </div>
              <div className="flex justify-end">
                <Button type="submit" loading={changing}>
                  <ShieldCheck className="h-4 w-4" /> Simpan password
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-[15px]">
              <MonitorSmartphone className="h-4 w-4 text-muted-foreground" /> Session aktif
            </CardTitle>
            <CardDescription className="text-[12px]">
              Daftar perangkat yang masih memiliki akses ke akun Anda.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-2.5">
            {loadingSessions && sessions.length === 0 ? (
              <p className="py-4 text-[12px] text-muted-foreground">Memuat session…</p>
            ) : sessions.length === 0 ? (
              <p className="py-4 text-[12px] text-muted-foreground">Tidak ada session aktif.</p>
            ) : (
              sessions.map((session) => (
                <div
                  key={session.id}
                  className="flex items-start gap-3 rounded-xl border p-3"
                >
                  <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-muted text-muted-foreground">
                    <MonitorSmartphone className="h-4 w-4" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <p className="text-[12.5px] font-medium">{describeAgent(session.userAgent)}</p>
                      {session.current ? (
                        <Badge variant="success" className="px-1.5 py-0 text-[9.5px]">
                          Perangkat ini
                        </Badge>
                      ) : null}
                    </div>
                    <p className="mt-0.5 text-[11px] text-muted-foreground">
                      IP {session.ipAddress || "tidak diketahui"} · aktif {formatRelative(session.lastSeenAt)}
                    </p>
                    <p className="text-[10.5px] text-muted-foreground/70">
                      Masuk {formatDateTime(session.createdAt)} · berlaku sampai {formatDateTime(session.expiresAt)}
                    </p>
                  </div>
                  {!session.current ? (
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      onClick={() => void revoke(session)}
                      loading={revoking === session.id}
                      className="text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                      title="Akhiri session"
                      aria-label="Akhiri session"
                    >
                      {revoking === session.id ? null : <Trash2 className="h-4 w-4" />}
                    </Button>
                  ) : null}
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
