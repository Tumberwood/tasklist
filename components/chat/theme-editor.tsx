"use client";

import * as React from "react";
import { toast } from "sonner";
import { Check, ImagePlus, RotateCcw, Save, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { api, errorMessage } from "@/lib/client/api";
import { DEFAULT_THEME, THEME_PRESETS } from "@/modules/chat/schema";
import type { ChatThemeConfig, ThemeResponse } from "@/lib/client/types";
import { bubbleStyleFor, chatSurfaceStyle, resolveChatTheme, wallpaperStyle } from "./theme-style";
import { useTheme } from "@/components/theme-provider";
import { cn } from "@/lib/utils";

function ColorField({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <div className="flex items-center justify-between gap-3">
      <Label className="text-[12px] text-muted-foreground">{label}</Label>
      <div className="flex items-center gap-1.5">
        <input
          type="color"
          value={value}
          onChange={(event) => onChange(event.target.value)}
          className="h-7 w-8 cursor-pointer rounded-md bg-transparent"
          aria-label={label}
        />
        <Input
          value={value}
          onChange={(event) => {
            const next = event.target.value;
            if (/^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/.test(next) || next.length < 8) onChange(next);
          }}
          className="h-7 w-[86px] font-mono text-[11px]"
          maxLength={7}
        />
      </div>
    </div>
  );
}

function SliderField({
  label,
  value,
  min,
  max,
  step = 1,
  suffix,
  onChange,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  suffix?: string;
  onChange: (value: number) => void;
}) {
  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between">
        <Label className="text-[12px] text-muted-foreground">{label}</Label>
        <span className="text-[11.5px] font-medium">
          {value}
          {suffix ?? ""}
        </span>
      </div>
      <Slider value={[value]} min={min} max={max} step={step} onValueChange={(next) => onChange(next[0])} />
    </div>
  );
}

export function ThemeEditor({
  taskId,
  onSaved,
  className,
}: {
  taskId?: string | null;
  onSaved?: (config: ChatThemeConfig) => void;
  className?: string;
}) {
  const [config, setConfig] = React.useState<ChatThemeConfig>({
    ...DEFAULT_THEME,
    wallpaperUrl: DEFAULT_THEME.wallpaperUrl ?? null,
  });
  const [loading, setLoading] = React.useState(true);
  const [saving, setSaving] = React.useState(false);
  const [uploading, setUploading] = React.useState(false);
  const [name, setName] = React.useState(taskId ? "Tema task" : "Tema saya");
  const [activePreset, setActivePreset] = React.useState<string | null>(null);
  const fileRef = React.useRef<HTMLInputElement>(null);
  const { theme: appTheme } = useTheme();
  const previewConfig = React.useMemo(
    () => resolveChatTheme(config, appTheme),
    [config, appTheme]
  );

  const load = React.useCallback(async () => {
    setLoading(true);
    try {
      const data = await api.get<ThemeResponse>(
        `/api/chat-themes${taskId ? `?taskId=${encodeURIComponent(taskId)}` : ""}`
      );
      const scope = taskId ? data.task : data.global;
      setConfig((scope?.config ?? data.effective ?? DEFAULT_THEME) as ChatThemeConfig);
      if (scope?.name) setName(scope.name);
    } catch (error) {
      toast.error(errorMessage(error));
    } finally {
      setLoading(false);
    }
  }, [taskId]);

  React.useEffect(() => {
    void load();
  }, [load]);

  const patch = (values: Partial<ChatThemeConfig>) => {
    setConfig((current) => ({ ...current, ...values }));
    setActivePreset(null);
  };

  const applyPreset = (presetId: string) => {
    const preset = THEME_PRESETS.find((item) => item.id === presetId);
    if (!preset) return;
    setConfig((current) => ({ ...DEFAULT_THEME, ...current, ...preset.config, wallpaperUrl: current.wallpaperUrl }));
    setActivePreset(presetId);
  };

  const uploadWallpaper = async (file: File) => {
    setUploading(true);
    try {
      const data = await api.upload<{ attachment: { id: string; inlineUrl?: string } }>(
        "/api/chat-themes/wallpaper",
        (() => {
          const formData = new FormData();
          formData.append("wallpaper", file);
          return formData;
        })()
      );
      patch({ wallpaperUrl: data.attachment.inlineUrl ?? `/api/attachments/${data.attachment.id}?mode=inline` });
      toast.success("Wallpaper diunggah.");
    } catch (error) {
      toast.error(errorMessage(error));
    } finally {
      setUploading(false);
    }
  };

  const save = async () => {
    setSaving(true);
    try {
      await api.put("/api/chat-themes", {
        taskId: taskId ?? null,
        name: name.trim() || "Custom",
        config,
      });
      toast.success("Tema chat disimpan.");
      onSaved?.(config);
    } catch (error) {
      toast.error(errorMessage(error));
    } finally {
      setSaving(false);
    }
  };

  const reset = async () => {
    try {
      await api.delete(`/api/chat-themes${taskId ? `?taskId=${encodeURIComponent(taskId)}` : ""}`);
      const fresh = { ...DEFAULT_THEME, wallpaperUrl: DEFAULT_THEME.wallpaperUrl ?? null };
      setConfig(fresh);
      setName(taskId ? "Tema task" : "Tema saya");
      setActivePreset("taskhub");
      toast.success("Tema dikembalikan ke default.");
      onSaved?.(fresh);
    } catch (error) {
      toast.error(errorMessage(error));
    }
  };

  const wallpaper = wallpaperStyle(previewConfig);

  return (
    <div className={cn("grid gap-5 lg:grid-cols-[1fr_320px]", className)}>
      <div className="space-y-5">
        <div>
          <p className="mb-2 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">Preset</p>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            {THEME_PRESETS.map((preset) => (
              <button
                key={preset.id}
                onClick={() => applyPreset(preset.id)}
                className={cn(
                  "relative overflow-hidden rounded-xl border p-2.5 text-left transition-all hover:shadow-soft",
                  activePreset === preset.id ? "ring-2 ring-primary" : ""
                )}
              >
                <div
                  className="mb-2 flex h-14 flex-col justify-center gap-1 rounded-lg px-2"
                  style={{ backgroundColor: preset.config.backgroundColor ?? "#eef1f6" }}
                >
                  <span
                    className="h-3 w-12 rounded-full"
                    style={{ backgroundColor: preset.config.bubbleOtherColor ?? "#fff" }}
                  />
                  <span
                    className="ml-auto h-3 w-10 rounded-full"
                    style={{ backgroundColor: preset.config.bubbleSelfColor ?? "#4f46e5" }}
                  />
                </div>
                <p className="text-[11.5px] font-medium">{preset.name}</p>
                {activePreset === preset.id ? (
                  <Check className="absolute right-2 top-2 h-3.5 w-3.5 text-primary" />
                ) : null}
              </button>
            ))}
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <div className="space-y-2 rounded-xl border p-3">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">Bubble saya</p>
            <ColorField label="Latar" value={config.bubbleSelfColor} onChange={(value) => patch({ bubbleSelfColor: value })} />
            <ColorField label="Teks" value={config.selfTextColor} onChange={(value) => patch({ selfTextColor: value })} />
          </div>
          <div className="space-y-2 rounded-xl border p-3">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">Bubble lawan bicara</p>
            <ColorField label="Latar" value={config.bubbleOtherColor} onChange={(value) => patch({ bubbleOtherColor: value })} />
            <ColorField label="Teks" value={config.otherTextColor} onChange={(value) => patch({ otherTextColor: value })} />
          </div>
        </div>

        <div className="space-y-3 rounded-xl border p-3">
          <ColorField label="Warna latar chat" value={config.backgroundColor} onChange={(value) => patch({ backgroundColor: value })} />

          <div className="space-y-1.5">
            <Label className="text-[12px] text-muted-foreground">Wallpaper</Label>
            <div className="flex flex-wrap items-center gap-2">
              <input
                ref={fileRef}
                type="file"
                accept="image/png,image/jpeg,image/webp,image/gif,image/avif"
                className="hidden"
                onChange={(event) => {
                  const file = event.target.files?.[0];
                  if (file) void uploadWallpaper(file);
                  event.target.value = "";
                }}
              />
              <Button type="button" variant="outline" size="sm" loading={uploading} onClick={() => fileRef.current?.click()}>
                <ImagePlus className="h-3.5 w-3.5" /> Upload gambar
              </Button>
              {config.wallpaperUrl ? (
                <Button type="button" variant="ghost" size="sm" onClick={() => patch({ wallpaperUrl: null })}>
                  <Trash2 className="h-3.5 w-3.5" /> Hapus
                </Button>
              ) : null}
            </div>
            {config.wallpaperUrl ? (
              <SliderField
                label="Opasitas wallpaper"
                value={config.wallpaperOpacity}
                min={0}
                max={100}
                suffix="%"
                onChange={(value) => patch({ wallpaperOpacity: value })}
              />
            ) : null}
          </div>
        </div>

        <div className="grid gap-4 rounded-xl border p-3 sm:grid-cols-2">
          <SliderField
            label="Sudut bubble"
            value={config.borderRadius}
            min={0}
            max={28}
            suffix="px"
            onChange={(value) => patch({ borderRadius: value })}
          />
          <SliderField
            label="Ukuran font"
            value={config.fontSize}
            min={12}
            max={20}
            suffix="px"
            onChange={(value) => patch({ fontSize: value })}
          />
          <div className="space-y-1.5">
            <Label className="text-[12px] text-muted-foreground">Gaya bubble</Label>
            <Tabs
              value={config.bubbleStyle}
              onValueChange={(value) => patch({ bubbleStyle: value as ChatThemeConfig["bubbleStyle"] })}
            >
              <TabsList className="w-full">
                <TabsTrigger value="bubble" className="flex-1">Bubble</TabsTrigger>
                <TabsTrigger value="rounded" className="flex-1">Rounded</TabsTrigger>
                <TabsTrigger value="flat" className="flex-1">Flat</TabsTrigger>
              </TabsList>
            </Tabs>
          </div>
          <div className="space-y-1.5">
            <Label className="text-[12px] text-muted-foreground">Jenis huruf</Label>
            <Tabs
              value={config.fontFamily}
              onValueChange={(value) => patch({ fontFamily: value as ChatThemeConfig["fontFamily"] })}
            >
              <TabsList className="w-full">
                <TabsTrigger value="system" className="flex-1">System</TabsTrigger>
                <TabsTrigger value="round" className="flex-1">Round</TabsTrigger>
                <TabsTrigger value="serif" className="flex-1">Serif</TabsTrigger>
              </TabsList>
            </Tabs>
          </div>
          <div className="space-y-1.5 sm:col-span-2">
            <Label className="text-[12px] text-muted-foreground">Kerapatan</Label>
            <Tabs
              value={config.density}
              onValueChange={(value) => patch({ density: value as ChatThemeConfig["density"] })}
            >
              <TabsList className="w-full">
                <TabsTrigger value="comfortable" className="flex-1">Comfortable</TabsTrigger>
                <TabsTrigger value="compact" className="flex-1">Compact</TabsTrigger>
              </TabsList>
            </Tabs>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Input
            value={name}
            onChange={(event) => setName(event.target.value)}
            placeholder="Nama tema"
            className="h-9 max-w-[220px]"
          />
          <Button onClick={() => void save()} loading={saving} disabled={loading}>
            {saving ? null : <Save className="h-4 w-4" />} Simpan tema
          </Button>
          <Button variant="outline" onClick={() => void reset()}>
            <RotateCcw className="h-4 w-4" /> Reset
          </Button>
        </div>
        <p className="text-[11px] text-muted-foreground">
          Tema bersifat pribadi. Perubahan hanya memengaruhi tampilan Anda dan tidak mengubah tampilan pengguna lain.
        </p>
      </div>

      <div className="lg:sticky lg:top-20 lg:self-start">
        <p className="mb-2 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
          Live preview
        </p>
        <div
          className="relative flex h-[420px] flex-col gap-2 overflow-hidden rounded-2xl border p-3"
          style={chatSurfaceStyle(previewConfig)}
        >
          {wallpaper && <div className="pointer-events-none absolute inset-0" style={wallpaper} />}
          <div className="relative z-10 flex items-center gap-2 border-b border-black/5 pb-2">
            <span className="flex h-7 w-7 items-center justify-center rounded-full bg-indigo-500 text-[10px] font-semibold text-white">
              T
            </span>
            <div>
              <p className="text-[11.5px] font-semibold" style={{ color: previewConfig.otherTextColor }}>
                Tim TaskHub
              </p>
              <p className="text-[9.5px]" style={{ color: previewConfig.otherTextColor, opacity: 0.6 }}>
                online
              </p>
            </div>
          </div>

          <div className="relative z-10 flex flex-1 flex-col justify-end gap-2">
            <div className="flex">
              <div style={bubbleStyleFor(previewConfig, false)}>
                <p style={{ opacity: 0.65, fontSize: 10 }}>Rina</p>
                <p>Halo, progres task ini bagaimana?</p>
                <p className="mt-1 text-right" style={{ fontSize: 9, opacity: 0.55 }}>
                  09:41
                </p>
              </div>
            </div>
            <div className="flex justify-end">
              <div style={bubbleStyleFor(previewConfig, true)}>
                <p>Sudah selesai, siap direview hari ini.</p>
                <p className="mt-1 flex items-center justify-end gap-1" style={{ fontSize: 9, opacity: 0.7 }}>
                  09:42 <Check className="h-2.5 w-2.5" />
                </p>
              </div>
            </div>
            <div className="flex">
              <div style={bubbleStyleFor(previewConfig, false)}>
                <p>Siap, saya cek sekarang 👍</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
