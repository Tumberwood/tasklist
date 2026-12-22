"use client";

import * as React from "react";
import { toast } from "sonner";
import {
  Check,
  Paintbrush,
  RotateCcw,
  Save,
  SlidersHorizontal,
  Sparkles,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { cn } from "@/lib/utils";
import { useSidebarAppearance } from "@/components/sidebar-appearance-provider";
import { DEFAULT_SIDEBAR_THEME, SIDEBAR_PRESETS, type SidebarThemeConfig } from "@/modules/sidebar/schema";
import { sidebarRootStyle } from "@/modules/sidebar/style";
import { Logo } from "@/components/layout/logo";
import {
  LayoutDashboard,
  ListTodo,
  Bell,
  UserRound,
  ChevronRight,
} from "lucide-react";

function ColorField({
  label,
  value,
  onChange,
  hint,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  hint?: string;
}) {
  return (
    <div className="flex items-center justify-between gap-3">
      <div className="min-w-0">
        <Label className="text-[12px] text-muted-foreground">{label}</Label>
        {hint ? <p className="text-[10px] text-muted-foreground/70">{hint}</p> : null}
      </div>
      <div className="flex items-center gap-1.5">
        <input
          type="color"
          value={/^#([0-9a-fA-F]{6})$/.test(value) ? value : "#000000"}
          onChange={(event) => onChange(event.target.value)}
          className="h-8 w-9 cursor-pointer rounded-md bg-transparent"
          aria-label={label}
        />
        <Input
          value={value}
          onChange={(event) => {
            const next = event.target.value;
            if (/^#([0-9a-fA-F]{0,6})$/.test(next) || next.length <= 7) onChange(next);
          }}
          className="h-8 w-[92px] font-mono text-[11px]"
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
        <span className="text-[11.5px] font-medium tabular-nums">
          {value}
          {suffix ?? ""}
        </span>
      </div>
      <Slider value={[value]} min={min} max={max} step={step} onValueChange={(next) => onChange(next[0])} />
    </div>
  );
}

function MiniSidebarPreview({ config }: { config: SidebarThemeConfig }) {
  const style = sidebarRootStyle(config);
  const border = "rgba(var(--sb-border), var(--sb-border-opacity))";
  const muted = "var(--sb-muted)";
  const items = [
    { icon: LayoutDashboard, label: "Dashboard", active: true },
    { icon: ListTodo, label: "Tasks", active: false },
    { icon: Bell, label: "Notifications", active: false, badge: 3 },
    { icon: UserRound, label: "Profile", active: false },
  ];

  return (
    <div
      className="relative flex h-[420px] w-full overflow-hidden rounded-[22px] border shadow-soft"
      style={{ ...style, borderColor: border }}
    >
      <div className="flex h-full w-full flex-col">
        <div className="flex h-14 items-center gap-2.5 border-b px-4" style={{ borderColor: border }}>
          <Logo size={30} />
          <div className="min-w-0">
            <p className="text-[13px] font-semibold tracking-tight" style={{ color: "var(--sb-text)" }}>TaskHub</p>
            <p className="text-[8px] uppercase tracking-[0.16em]" style={{ color: muted }}>Workspace</p>
          </div>
        </div>

        <div className="flex-1 space-y-1 px-2.5 py-4">
          <p className="mb-2 px-2 text-[8px] font-semibold uppercase tracking-[0.16em]" style={{ color: muted, opacity: 0.7 }}>
            Main
          </p>
          {items.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.label}
                className="relative flex items-center gap-2.5 rounded-xl px-3 py-2 text-[11px] font-medium"
                style={{
                  backgroundColor: item.active ? "rgba(var(--sb-active-bg-rgb), 0.22)" : "transparent",
                  color: item.active ? "var(--sb-active-text)" : "rgba(var(--sb-text-rgb), 0.78)",
                }}
              >
                {item.active ? (
                  <span
                    className="absolute left-0 top-1/2 h-5 w-[3px] -translate-y-1/2 rounded-full"
                    style={{ backgroundColor: "var(--sb-accent)", boxShadow: `0 0 8px var(--sb-accent)` }}
                  />
                ) : null}
                <Icon className="h-3.5 w-3.5" style={{ color: item.active ? "var(--sb-accent)" : muted }} />
                <span className="flex-1 truncate">{item.label}</span>
                {item.badge ? (
                  <span
                    className="flex h-4 min-w-4 items-center justify-center rounded-full px-1 text-[8px] font-semibold"
                    style={{ backgroundColor: "var(--sb-active-bg)", color: "var(--sb-active-text)" }}
                  >
                    {item.badge}
                  </span>
                ) : item.active ? (
                  <ChevronRight className="h-3 w-3" style={{ color: muted, opacity: 0.7 }} />
                ) : null}
              </div>
            );
          })}
        </div>

        <div className="border-t p-2.5" style={{ borderColor: border }}>
          <div className="flex items-center gap-2.5 rounded-xl p-2" style={{ backgroundColor: "rgba(var(--sb-text-rgb), 0.04)" }}>
            <div
              className="flex h-8 w-8 items-center justify-center rounded-full text-[10px] font-semibold"
              style={{ background: "linear-gradient(135deg, var(--sb-accent), var(--sb-active-bg))", color: "var(--sb-active-text)" }}
            >
              A
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-[10px] font-medium" style={{ color: "var(--sb-text)" }}>Alex Morgan</p>
              <p className="truncate text-[8px]" style={{ color: muted }}>Administrator</p>
            </div>
          </div>
        </div>
      </div>

      {/* Collapsed pill preview overlay (small) */}
      <div className="pointer-events-none absolute bottom-4 right-4">
        <div
          className="flex w-[54px] flex-col items-center gap-2 rounded-[22px] border px-2 py-3 shadow-float"
          style={{ ...style, borderColor: border }}
        >
          <Logo size={28} />
          <div className="my-1 h-px w-5" style={{ backgroundColor: border }} />
          {items.slice(0, 3).map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.label}
                className="relative flex h-8 w-8 items-center justify-center rounded-xl"
                style={{ backgroundColor: item.active ? "rgba(var(--sb-active-bg-rgb), 0.22)" : "transparent" }}
              >
                <Icon className="h-3.5 w-3.5" style={{ color: item.active ? "var(--sb-accent)" : muted }} />
                {item.badge ? (
                  <span className="absolute -right-1 -top-1 flex h-3.5 min-w-3.5 items-center justify-center rounded-full px-0.5 text-[7px] font-semibold" style={{ backgroundColor: "var(--sb-active-bg)", color: "var(--sb-active-text)" }}>
                    {item.badge}
                  </span>
                ) : null}
              </div>
            );
          })}
          <div className="mt-1 flex h-7 w-7 items-center justify-center rounded-full text-[8px] font-semibold" style={{ background: "linear-gradient(135deg, var(--sb-accent), var(--sb-active-bg))", color: "var(--sb-active-text)" }}>
            A
          </div>
        </div>
        <p className="mt-1.5 text-center text-[9px] text-muted-foreground">collapsed</p>
      </div>
    </div>
  );
}

export function SidebarAppearanceEditor() {
  const { config, setConfig, save, reset, saving, loading, dirty } = useSidebarAppearance();

  const patch = (values: Partial<SidebarThemeConfig>) => {
    setConfig((current) => ({ ...current, ...values, presetId: values.presetId ?? null }));
  };

  const applyPreset = (presetId: string) => {
    const preset = SIDEBAR_PRESETS.find((p) => p.id === presetId);
    if (!preset) return;
    setConfig((current) => ({ ...DEFAULT_SIDEBAR_THEME, ...current, ...preset.config, presetId }));
  };

  const isActivePreset = (presetId: string) => {
    const preset = SIDEBAR_PRESETS.find((p) => p.id === presetId);
    if (!preset) return false;
    const merged = { ...DEFAULT_SIDEBAR_THEME, ...preset.config, presetId };
    // compare visual fields (ignore name)
    const keys: (keyof SidebarThemeConfig)[] = [
      "mode","backgroundColor","gradientFrom","gradientVia","gradientTo","gradientAngle","gradientType","useMidColor",
      "textColor","mutedTextColor","activeBackground","activeTextColor","hoverBackground","hoverOpacity","accentColor","borderColor","borderOpacity"
    ];
    return keys.every((k) => merged[k] === config[k]);
  };

  return (
    <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_360px]">
      <div className="space-y-5">
        {/* Presets */}
        <section className="space-y-3">
          <div className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-primary" />
            <div>
              <p className="text-[13px] font-semibold">Preset premium</p>
              <p className="text-[11px] text-muted-foreground">Pilih gaya cepat, lalu sesuaikan detailnya.</p>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {SIDEBAR_PRESETS.map((preset) => {
              const active = isActivePreset(preset.id) || config.presetId === preset.id;
              const p = { ...DEFAULT_SIDEBAR_THEME, ...preset.config } as SidebarThemeConfig;
              const previewBg =
                p.mode === "solid"
                  ? p.backgroundColor
                  : `linear-gradient(${p.gradientAngle}deg, ${p.gradientFrom}, ${p.useMidColor ? p.gradientVia + ", " : ""}${p.gradientTo})`;
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => applyPreset(preset.id)}
                  className={cn(
                    "group relative overflow-hidden rounded-xl border p-2 text-left transition-all hover:shadow-soft",
                    active ? "ring-2 ring-primary ring-offset-1 ring-offset-background" : "hover:border-primary/30"
                  )}
                >
                  <div
                    className="mb-2 flex h-14 items-end gap-1 rounded-lg p-1.5"
                    style={{ background: previewBg }}
                  >
                    <div className="flex w-5 flex-col gap-1">
                      <div className="h-2 w-2 rounded-sm" style={{ backgroundColor: p.accentColor, opacity: 0.9 }} />
                      <div className="h-1.5 w-4 rounded-sm" style={{ backgroundColor: p.activeBackground, opacity: 0.9 }} />
                      <div className="h-1.5 w-4 rounded-sm" style={{ backgroundColor: p.textColor, opacity: 0.25 }} />
                    </div>
                    <div className="ml-auto h-6 w-1.5 rounded-full" style={{ backgroundColor: p.activeBackground, opacity: 0.7 }} />
                  </div>
                  <p className="truncate text-[11px] font-medium">{preset.name}</p>
                  {active ? <Check className="absolute right-2 top-2 h-3.5 w-3.5 text-primary" /> : null}
                </button>
              );
            })}
          </div>
        </section>

        <div className="grid gap-4 lg:grid-cols-2">
          {/* Mode & gradient */}
          <section className="space-y-4 rounded-xl border p-4">
            <div className="flex items-center gap-2">
              <Paintbrush className="h-4 w-4 text-muted-foreground" />
              <p className="text-[12px] font-semibold">Background</p>
            </div>

            <div className="space-y-1.5">
              <Label className="text-[12px] text-muted-foreground">Mode</Label>
              <Tabs value={config.mode} onValueChange={(v) => patch({ mode: v as SidebarThemeConfig["mode"] })}>
                <TabsList className="w-full">
                  <TabsTrigger value="solid" className="flex-1">Solid</TabsTrigger>
                  <TabsTrigger value="gradient" className="flex-1">Gradient</TabsTrigger>
                </TabsList>
              </Tabs>
            </div>

            {config.mode === "solid" ? (
              <ColorField label="Warna background" value={config.backgroundColor} onChange={(v) => patch({ backgroundColor: v })} />
            ) : (
              <>
                <div className="space-y-1.5">
                  <Label className="text-[12px] text-muted-foreground">Tipe gradasi</Label>
                  <Tabs value={config.gradientType} onValueChange={(v) => patch({ gradientType: v as SidebarThemeConfig["gradientType"] })}>
                    <TabsList className="w-full">
                      <TabsTrigger value="linear" className="flex-1">Linear</TabsTrigger>
                      <TabsTrigger value="radial" className="flex-1">Radial</TabsTrigger>
                    </TabsList>
                  </Tabs>
                </div>
                <ColorField label="Warna awal" value={config.gradientFrom} onChange={(v) => patch({ gradientFrom: v })} />
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-3">
                    <Label className="text-[12px] text-muted-foreground">Warna tengah</Label>
                    <label className="flex items-center gap-2 text-[11px] text-muted-foreground">
                      <input
                        type="checkbox"
                        checked={config.useMidColor}
                        onChange={(e) => patch({ useMidColor: e.target.checked })}
                        className="h-3.5 w-3.5 accent-primary"
                      />
                      Aktif
                    </label>
                  </div>
                  {config.useMidColor ? (
                    <ColorField label="Mid color" value={config.gradientVia} onChange={(v) => patch({ gradientVia: v })} />
                  ) : null}
                </div>
                <ColorField label="Warna akhir" value={config.gradientTo} onChange={(v) => patch({ gradientTo: v })} />
                {config.gradientType === "linear" ? (
                  <SliderField label="Arah gradasi" value={config.gradientAngle} min={0} max={360} suffix="°" onChange={(v) => patch({ gradientAngle: v })} />
                ) : null}
              </>
            )}
          </section>

          {/* Colors */}
          <section className="space-y-4 rounded-xl border p-4">
            <div className="flex items-center gap-2">
              <SlidersHorizontal className="h-4 w-4 text-muted-foreground" />
              <p className="text-[12px] font-semibold">Warna elemen</p>
            </div>
            <ColorField label="Warna teks" value={config.textColor} onChange={(v) => patch({ textColor: v })} />
            <ColorField label="Teks muted / ikon" value={config.mutedTextColor} onChange={(v) => patch({ mutedTextColor: v })} />
            <ColorField label="Aksen (indikator)" value={config.accentColor} onChange={(v) => patch({ accentColor: v })} />
            <div className="border-t pt-3">
              <ColorField label="Background menu aktif" value={config.activeBackground} onChange={(v) => patch({ activeBackground: v })} />
            </div>
            <ColorField label="Teks menu aktif" value={config.activeTextColor} onChange={(v) => patch({ activeTextColor: v })} />
            <div className="border-t pt-3 space-y-3">
              <ColorField label="Warna hover" value={config.hoverBackground} onChange={(v) => patch({ hoverBackground: v })} />
              <SliderField label="Intensitas hover" value={config.hoverOpacity} min={0} max={30} suffix="%" onChange={(v) => patch({ hoverOpacity: v })} />
            </div>
            <div className="border-t pt-3 space-y-3">
              <ColorField label="Warna border/divider" value={config.borderColor} onChange={(v) => patch({ borderColor: v })} />
              <SliderField label="Opasitas border" value={config.borderOpacity} min={0} max={30} suffix="%" onChange={(v) => patch({ borderOpacity: v })} />
            </div>
          </section>
        </div>

        <div className="flex flex-wrap items-center gap-2 rounded-xl border bg-card/50 p-3">
          <Button onClick={() => void save()} loading={saving} disabled={loading || (!dirty && !saving)}>
            {saving ? null : <Save className="h-4 w-4" />}
            Simpan tampilan
          </Button>
          <Button variant="outline" onClick={() => void reset()} disabled={saving || loading}>
            <RotateCcw className="h-4 w-4" />
            Reset default
          </Button>
          <p className="ml-auto text-[11px] text-muted-foreground">
            {dirty ? "Ada perubahan belum disimpan." : "Tersimpan per akun."}
          </p>
        </div>
        <p className="text-[11px] text-muted-foreground">
          Preferensi ini tersimpan di akun Anda (server-side) dan dipakai di desktop & mobile. Mode light/dark aplikasi tetap mengikuti toggle tema utama.
        </p>
      </div>

      {/* Live preview */}
      <div className="xl:sticky xl:top-20 xl:self-start">
        <p className="mb-2 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">Live preview</p>
        <MiniSidebarPreview config={config} />
        <p className="mt-3 text-[10.5px] text-muted-foreground">
          Preview menampilkan mode expanded dan collapsed (pill). Simpan untuk menerapkan ke sidebar asli.
        </p>
      </div>
    </div>
  );
}
