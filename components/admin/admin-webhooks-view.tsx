"use client";

import * as React from "react";
import { toast } from "sonner";
import {
  Activity,
  Copy,
  Eye,
  EyeOff,
  Pencil,
  Plus,
  RefreshCw,
  Send,
  Trash2,
  Webhook,
} from "lucide-react";
import { PageHeader, EmptyState } from "@/components/common/page-header";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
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
import { api, errorMessage } from "@/lib/client/api";
import { formatDateTime, formatRelative } from "@/lib/client/format";
import { WEBHOOK_EVENTS } from "@/lib/constants";
import { cn } from "@/lib/utils";
import type { WebhookConfig, WebhookEvent } from "@/lib/client/types";

type WebhookForm = {
  name: string;
  url: string;
  secret: string;
  events: string[];
  isActive: boolean;
};

const EMPTY_FORM: WebhookForm = {
  name: "",
  url: "",
  secret: "",
  events: ["task.created"],
  isActive: true,
};

function eventStatusBadge(status: WebhookEvent["status"]) {
  if (status === "SUCCESS") return <Badge variant="success">Success</Badge>;
  if (status === "FAILED") return <Badge variant="danger">Failed</Badge>;
  if (status === "PROCESSING") return <Badge variant="default">Processing</Badge>;
  return <Badge variant="warning">Pending</Badge>;
}

function maskSecret(secret: string) {
  if (secret.length <= 8) return "••••••••";
  return `${secret.slice(0, 4)}••••••••${secret.slice(-4)}`;
}

export function AdminWebhooksView() {
  const [configs, setConfigs] = React.useState<WebhookConfig[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [revealed, setRevealed] = React.useState<Record<string, boolean>>({});

  const [dialogOpen, setDialogOpen] = React.useState(false);
  const [editing, setEditing] = React.useState<WebhookConfig | null>(null);
  const [form, setForm] = React.useState<WebhookForm>(EMPTY_FORM);
  const [saving, setSaving] = React.useState(false);
  const [busyId, setBusyId] = React.useState<string | null>(null);

  const [logsFor, setLogsFor] = React.useState<WebhookConfig | null>(null);
  const [detail, setDetail] = React.useState<WebhookConfig | null>(null);
  const [detailLoading, setDetailLoading] = React.useState(false);
  const [expandedEvent, setExpandedEvent] = React.useState<string | null>(null);

  const load = React.useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    try {
      const result = await api.get<{ configs: WebhookConfig[] }>("/api/admin/webhooks");
      setConfigs(result.configs);
    } catch (error) {
      if (!silent) toast.error(errorMessage(error));
    } finally {
      if (!silent) setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    void load();
  }, [load]);

  const loadDetail = React.useCallback(async (id: string, silent = false) => {
    if (!silent) setDetailLoading(true);
    try {
      const result = await api.get<WebhookConfig>(`/api/admin/webhooks/${id}`);
      setDetail(result);
    } catch (error) {
      if (!silent) toast.error(errorMessage(error));
    } finally {
      if (!silent) setDetailLoading(false);
    }
  }, []);

  // Poll detail dialog while events are still queued/processing.
  React.useEffect(() => {
    if (!logsFor) {
      setDetail(null);
      return;
    }
    void loadDetail(logsFor.id);
    setExpandedEvent(null);
    const interval = setInterval(() => {
      setDetail((current) => {
        if (!current) return current;
        const logs = current.eventsLog ?? [];
        const hasActive = logs.some(
          (event) => event.status === "PENDING" || event.status === "PROCESSING"
        );
        if (hasActive) void loadDetail(logsFor.id, true);
        return current;
      });
    }, 3500);
    return () => clearInterval(interval);
  }, [logsFor, loadDetail]);

  const openCreate = () => {
    setEditing(null);
    setForm(EMPTY_FORM);
    setDialogOpen(true);
  };

  const openEdit = (config: WebhookConfig) => {
    setEditing(config);
    setForm({
      name: config.name,
      url: config.url,
      secret: "",
      events: config.events,
      isActive: config.isActive,
    });
    setDialogOpen(true);
  };

  const toggleEvent = (event: string) => {
    setForm((current) => ({
      ...current,
      events: current.events.includes(event)
        ? current.events.filter((item) => item !== event)
        : [...current.events, event],
    }));
  };

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (form.name.trim().length < 2) {
      toast.error("Nama webhook minimal 2 karakter.");
      return;
    }
    if (!/^https?:\/\//i.test(form.url.trim())) {
      toast.error("URL harus diawali http:// atau https://");
      return;
    }
    if (form.events.length === 0) {
      toast.error("Pilih minimal satu event.");
      return;
    }
    if (form.secret && form.secret.length < 16) {
      toast.error("Secret minimal 16 karakter.");
      return;
    }
    setSaving(true);
    try {
      const payload: Record<string, unknown> = {
        name: form.name.trim(),
        url: form.url.trim(),
        events: form.events,
        isActive: form.isActive,
      };
      if (form.secret) payload.secret = form.secret;
      if (editing) {
        await api.patch(`/api/admin/webhooks/${editing.id}`, payload);
        toast.success("Webhook berhasil diperbarui.");
      } else {
        const created = await api.post<WebhookConfig>("/api/admin/webhooks", payload);
        toast.success("Webhook berhasil dibuat.");
        if (created.secret) {
          // Reveal the generated signing secret once so admins can copy it.
          setRevealed((current) => ({ ...current, [created.id]: true }));
        }
      }
      setDialogOpen(false);
      await load();
    } catch (error) {
      toast.error(errorMessage(error));
    } finally {
      setSaving(false);
    }
  };

  const toggleActive = async (config: WebhookConfig) => {
    setBusyId(config.id);
    try {
      await api.patch(`/api/admin/webhooks/${config.id}`, { isActive: !config.isActive });
      toast.success(config.isActive ? "Webhook dinonaktifkan." : "Webhook diaktifkan.");
      await load(true);
      if (logsFor?.id === config.id) await loadDetail(config.id, true);
    } catch (error) {
      toast.error(errorMessage(error));
    } finally {
      setBusyId(null);
    }
  };

  const sendTest = async (config: WebhookConfig) => {
    setBusyId(config.id);
    try {
      await api.post(`/api/admin/webhooks/${config.id}/test`);
      toast.success("Event percobaan masuk antrean pengiriman.");
      setLogsFor(config);
      await load(true);
    } catch (error) {
      toast.error(errorMessage(error));
    } finally {
      setBusyId(null);
    }
  };

  const remove = async (config: WebhookConfig) => {
    if (!window.confirm(`Hapus webhook “${config.name}”?`)) return;
    try {
      await api.delete(`/api/admin/webhooks/${config.id}`);
      toast.success("Webhook dihapus.");
      await load();
    } catch (error) {
      toast.error(errorMessage(error));
    }
  };

  const redeliver = async (eventItem: WebhookEvent) => {
    try {
      await api.post(`/api/admin/webhooks/events/${eventItem.id}/redeliver`);
      toast.success("Event dikirim ulang ke antrean.");
      if (logsFor) await loadDetail(logsFor.id, true);
    } catch (error) {
      toast.error(errorMessage(error));
    }
  };

  const copySecret = async (config: WebhookConfig) => {
    try {
      await navigator.clipboard.writeText(config.secret);
      toast.success("Secret disalin ke clipboard.");
    } catch {
      toast.error("Gagal menyalin. Salin secara manual.");
    }
  };

  return (
    <div>
      <PageHeader
        title="Webhooks"
        description="Kirim event TaskHub ke sistem eksternal dengan signature HMAC, retry otomatis, dan log pengiriman."
        actions={
          <div className="flex items-center gap-2">
            <Button variant="outline" onClick={() => void load()} loading={loading}>
              {loading ? null : <RefreshCw className="h-4 w-4" />} Refresh
            </Button>
            <Button onClick={openCreate}>
              <Plus className="h-4 w-4" /> Tambah webhook
            </Button>
          </div>
        }
      />

      {loading && configs.length === 0 ? (
        <div className="space-y-3">
          {Array.from({ length: 3 }).map((_, index) => (
            <Card key={index} className="space-y-3 p-4">
              <Skeleton className="h-4 w-1/3" />
              <Skeleton className="h-3 w-2/3" />
              <div className="flex gap-1.5">
                <Skeleton className="h-5 w-20" />
                <Skeleton className="h-5 w-24" />
              </div>
            </Card>
          ))}
        </div>
      ) : configs.length === 0 ? (
        <EmptyState
          icon={Webhook}
          title="Belum ada webhook"
          description="Hubungkan TaskHub dengan Slack, Discord, n8n, atau sistem internal Anda melalui webhook."
          action={
            <Button onClick={openCreate}>
              <Plus className="h-4 w-4" /> Tambah webhook
            </Button>
          }
        />
      ) : (
        <div className="space-y-3">
          {configs.map((config) => {
            const isRevealed = Boolean(revealed[config.id]);
            const lastEvent = config.eventsLog?.[0];
            return (
              <Card key={config.id} className="p-4">
                <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary/10 text-primary">
                        <Webhook className="h-4 w-4" />
                      </span>
                      <p className="text-[13.5px] font-semibold">{config.name}</p>
                      {config.isActive ? (
                        <Badge variant="success">Active</Badge>
                      ) : (
                        <Badge variant="secondary">Inactive</Badge>
                      )}
                      {config.isActive && lastEvent ? (
                        <span className="text-[10.5px] text-muted-foreground">
                          event terakhir {formatRelative(lastEvent.createdAt)}
                        </span>
                      ) : null}
                    </div>

                    <p className="mt-2 truncate font-mono text-[11.5px] text-muted-foreground" title={config.url}>
                      {config.url}
                    </p>

                    <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                      {config.events.map((eventName) => (
                        <span
                          key={eventName}
                          className="rounded-md border bg-muted/40 px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground"
                        >
                          {eventName}
                        </span>
                      ))}
                    </div>

                    <div className="mt-2.5 flex flex-wrap items-center gap-2 text-[11px] text-muted-foreground">
                      <span className="font-medium text-foreground/80">Signing secret:</span>
                      <code className="rounded bg-muted px-1.5 py-0.5 font-mono text-[10.5px]">
                        {isRevealed ? config.secret : maskSecret(config.secret)}
                      </code>
                      <button
                        type="button"
                        onClick={() =>
                          setRevealed((current) => ({ ...current, [config.id]: !isRevealed }))
                        }
                        className="rounded p-1 hover:bg-accent hover:text-foreground"
                        aria-label={isRevealed ? "Sembunyikan secret" : "Tampilkan secret"}
                      >
                        {isRevealed ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                      </button>
                      <button
                        type="button"
                        onClick={() => void copySecret(config)}
                        className="rounded p-1 hover:bg-accent hover:text-foreground"
                        aria-label="Salin secret"
                      >
                        <Copy className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5 lg:flex-col lg:items-stretch">
                    <div className="flex items-center gap-1.5">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setLogsFor(config)}
                        className="flex-1"
                      >
                        <Activity className="h-3.5 w-3.5" />
                        Logs
                        {config._count?.eventsLog ? (
                          <span className="rounded-full bg-muted px-1.5 text-[10px] font-semibold text-muted-foreground">
                            {config._count.eventsLog}
                          </span>
                        ) : null}
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => void sendTest(config)}
                        loading={busyId === config.id}
                        title="Kirim event percobaan"
                      >
                        {busyId === config.id ? null : <Send className="h-3.5 w-3.5" />}
                        Test
                      </Button>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <Button variant="ghost" size="sm" onClick={() => openEdit(config)} className="flex-1">
                        <Pencil className="h-3.5 w-3.5" /> Edit
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => void toggleActive(config)}
                        disabled={busyId === config.id}
                      >
                        {config.isActive ? "Nonaktifkan" : "Aktifkan"}
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon-sm"
                        onClick={() => void remove(config)}
                        className="text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                        aria-label="Hapus webhook"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-xl">
          <DialogHeader>
            <DialogTitle>{editing ? `Edit ${editing.name}` : "Tambah webhook"}</DialogTitle>
            <DialogDescription>
              TaskHub mengirim POST JSON dengan header{" "}
              <code className="font-mono text-[10.5px]">X-TaskHub-Signature</code> ={" "}
              <code className="font-mono text-[10.5px]">sha256(timestamp + &quot;.&quot; + body)</code>.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={submit} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="wh-name">Nama</Label>
              <Input
                id="wh-name"
                value={form.name}
                onChange={(event) => setForm((current) => ({ ...current, name: event.target.value }))}
                placeholder="Contoh: Slack Engineering"
                autoFocus
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="wh-url">Endpoint URL</Label>
              <Input
                id="wh-url"
                value={form.url}
                onChange={(event) => setForm((current) => ({ ...current, url: event.target.value }))}
                placeholder="https://example.com/webhooks/taskhub"
              />
              <p className="text-[10.5px] text-muted-foreground">
                Alamat privat/localhost ditolak di production untuk mencegah SSRF.
              </p>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="wh-secret">Signing secret</Label>
              <Input
                id="wh-secret"
                value={form.secret}
                onChange={(event) => setForm((current) => ({ ...current, secret: event.target.value }))}
                placeholder={
                  editing ? "Kosongkan jika tidak ingin mengganti secret" : "Minimal 16 karakter"
                }
              />
            </div>
            <div className="space-y-1.5">
              <Label>Events</Label>
              <div className="grid gap-1.5 sm:grid-cols-2">
                {WEBHOOK_EVENTS.map((eventName) => {
                  const active = form.events.includes(eventName);
                  return (
                    <button
                      type="button"
                      key={eventName}
                      onClick={() => toggleEvent(eventName)}
                      className={cn(
                        "flex items-center gap-2 rounded-lg border px-2.5 py-2 text-left font-mono text-[11px] transition-colors",
                        active ? "border-primary/40 bg-primary/[0.06] text-foreground" : "text-muted-foreground hover:bg-muted/60"
                      )}
                    >
                      <span
                        className={cn(
                          "flex h-3.5 w-3.5 shrink-0 items-center justify-center rounded border text-[9px]",
                          active ? "border-primary bg-primary text-primary-foreground" : "border-input"
                        )}
                      >
                        {active ? "✓" : ""}
                      </span>
                      {eventName}
                    </button>
                  );
                })}
              </div>
            </div>
            <label className="flex cursor-pointer items-center justify-between rounded-lg border px-3 py-2.5">
              <span>
                <span className="block text-[12.5px] font-medium">Aktif</span>
                <span className="block text-[11px] text-muted-foreground">
                  Event baru akan dikirim ke endpoint ini.
                </span>
              </span>
              <Switch
                checked={form.isActive}
                onCheckedChange={(checked) => setForm((current) => ({ ...current, isActive: checked }))}
              />
            </label>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>
                Batal
              </Button>
              <Button type="submit" loading={saving}>
                {saving ? null : <Webhook className="h-4 w-4" />}
                {editing ? "Simpan perubahan" : "Buat webhook"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={Boolean(logsFor)} onOpenChange={(open) => (!open ? setLogsFor(null) : undefined)}>
        <DialogContent className="max-w-3xl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Activity className="h-4 w-4 text-primary" /> Delivery log
              {logsFor ? <span className="text-muted-foreground">· {logsFor.name}</span> : null}
            </DialogTitle>
            <DialogDescription>
              Riwayat 30 event terakhir beserta detail percobaan pengiriman. Event gagal di-retry otomatis
              dengan backoff 15 detik, 1 menit, 5 menit, 15 menit, lalu 1 jam.
            </DialogDescription>
          </DialogHeader>

          {detailLoading && !detail ? (
            <div className="space-y-2">
              {Array.from({ length: 3 }).map((_, index) => (
                <Skeleton key={index} className="h-14 w-full rounded-xl" />
              ))}
            </div>
          ) : !detail || !detail.eventsLog || detail.eventsLog.length === 0 ? (
            <EmptyState
              icon={Activity}
              title="Belum ada event"
              description="Gunakan tombol Test untuk mengirim event percobaan ke endpoint ini."
              className="py-8"
            />
          ) : (
            <div className="scrollbar-thin max-h-[52vh] space-y-2 overflow-y-auto pr-1">
              {detail.eventsLog.map((item) => {
                const isExpanded = expandedEvent === item.id;
                return (
                  <div key={item.id} className="rounded-xl border">
                    <div className="flex flex-wrap items-center gap-2 px-3 py-2.5">
                      <button
                        type="button"
                        onClick={() => setExpandedEvent(isExpanded ? null : item.id)}
                        className="min-w-0 flex-1 text-left"
                      >
                        <span className="flex flex-wrap items-center gap-2">
                          <span className="font-mono text-[11.5px] font-medium">{item.event}</span>
                          {eventStatusBadge(item.status)}
                          <span className="text-[10.5px] text-muted-foreground">
                            percobaan {item.attempts} · {formatRelative(item.createdAt)}
                          </span>
                        </span>
                        {item.lastError ? (
                          <span className="mt-0.5 block truncate text-[11px] text-destructive">{item.lastError}</span>
                        ) : null}
                      </button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => void redeliver(item)}
                        disabled={item.status === "PROCESSING"}
                        className="h-7 text-[11px]"
                      >
                        <RefreshCw className="h-3 w-3" /> Kirim ulang
                      </Button>
                      <button
                        type="button"
                        onClick={() => setExpandedEvent(isExpanded ? null : item.id)}
                        className="rounded px-1.5 py-0.5 text-[10.5px] font-medium text-primary hover:underline"
                      >
                        {isExpanded ? "Tutup" : "Detail"}
                      </button>
                    </div>
                    {isExpanded ? (
                      <div className="border-t bg-muted/25 px-3 py-2.5 text-[11px]">
                        <div className="grid gap-1 sm:grid-cols-2">
                          <p className="text-muted-foreground">
                            Dibuat: <span className="text-foreground">{formatDateTime(item.createdAt)}</span>
                          </p>
                          <p className="text-muted-foreground">
                            Berikutnya: <span className="text-foreground">{formatDateTime(item.nextAttemptAt)}</span>
                          </p>
                        </div>
                        <p className="mt-2 text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">
                          Percobaan pengiriman ({item.deliveries?.length ?? 0})
                        </p>
                        {item.deliveries && item.deliveries.length > 0 ? (
                          <div className="mt-1.5 space-y-1.5">
                            {item.deliveries.map((delivery) => (
                              <div key={delivery.id} className="rounded-lg border bg-card px-2.5 py-1.5">
                                <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5">
                                  <span className="font-medium">Attempt #{delivery.attempt}</span>
                                  <span
                                    className={cn(
                                      "font-mono",
                                      delivery.statusCode && delivery.statusCode < 300
                                        ? "text-emerald-600 dark:text-emerald-400"
                                        : "text-destructive"
                                    )}
                                  >
                                    {delivery.statusCode ? `HTTP ${delivery.statusCode}` : "Tidak ada respons"}
                                  </span>
                                  {delivery.durationMs != null ? (
                                    <span className="text-muted-foreground">{delivery.durationMs} ms</span>
                                  ) : null}
                                  <span className="ml-auto text-[10px] text-muted-foreground">
                                    {formatDateTime(delivery.createdAt)}
                                  </span>
                                </div>
                                {delivery.error ? (
                                  <p className="mt-0.5 break-words text-destructive">{delivery.error}</p>
                                ) : null}
                                {delivery.responseBody ? (
                                  <pre className="scrollbar-thin mt-1 max-h-24 overflow-auto whitespace-pre-wrap break-all rounded bg-muted/60 px-2 py-1 font-mono text-[10px] text-muted-foreground">
                                    {delivery.responseBody}
                                  </pre>
                                ) : null}
                              </div>
                            ))}
                          </div>
                        ) : (
                          <p className="mt-1 text-muted-foreground">Belum ada percobaan pengiriman.</p>
                        )}
                        <details className="mt-2">
                          <summary className="cursor-pointer text-[10.5px] font-medium text-muted-foreground hover:text-foreground">
                            Payload JSON
                          </summary>
                          <pre className="scrollbar-thin mt-1 max-h-48 overflow-auto rounded-lg bg-muted/60 p-2 font-mono text-[10px]">
                            {JSON.stringify(item.payload, null, 2)}
                          </pre>
                        </details>
                      </div>
                    ) : null}
                  </div>
                );
              })}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
