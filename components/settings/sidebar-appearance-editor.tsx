"use client";

import * as React from "react";
import { Check, Moon, Paintbrush, Pin, RotateCcw, Save, SlidersHorizontal, Sparkles, Sun } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { cn } from "@/lib/utils";
import { useSidebarAppearance } from "@/components/sidebar-appearance-provider";
import {
  DEFAULT_SIDEBAR_CONFIG,
  DEFAULT_SIDEBAR_DARK,
  DEFAULT_SIDEBAR_LIGHT,
  SIDEBAR_PRESETS,
  type SidebarPalette,
} from "@/modules/sidebar/schema";
import { sidebarRootStyle } from "@/modules/sidebar/style";
import { Logo } from "@/components/layout/logo";
import { LayoutDashboard, ListTodo, Bell, UserRound, ChevronRight } from "lucide-react";

type Mode = "light" | "dark";

function ColorField({ label, value, onChange, hint }: { label: string; value: string; onChange: (value: string) => void; hint?: string }) {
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

function SliderField({ label, value, min, max, step = 1, suffix, onChange }: { label: string; value: number; min: number; max: number; step?: number; suffix?: string; onChange: (value: number) => void }) {
  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between">
        <Label className="text-[12px] text-muted-foreground">{label}</Label>
        <span className="text-[11.5px] font-medium tabular-nums">{value}{suffix ?? ""}</span>
      </div>
      <Slider value={[value]} min={min} max={max} step={step} onValueChange={(next) => onChange(next[0])} />
    </div>
  );
}

function SizePresetButton({ label, active, onClick }: { label: string; active: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "rounded-lg border px-3 py-1.5 text-[11px] font-medium transition-colors",
        active ? "border-primary bg-primary/10 text-primary" : "border-border text-muted-foreground hover:bg-accent hover:text-foreground"
      )}
    >
      {label}
    </button>
  );
}

function MiniSidebarPreview({ palette, iconExpanded, iconCollapsed }: { palette: SidebarPalette; iconExpanded: number; iconCollapsed: number }) {
  const style = sidebarRootStyle(palette);
  const border = "rgba(var(--sb-border), var(--sb-border-opacity))";
  const muted = "var(--sb-muted)";
  const items = [
    { icon: LayoutDashboard, label: "Dashboard", active: true },
    { icon: ListTodo, label: "Tasks", active: false },
    { icon: Bell, label: "Notifications", active: false, badge: 3 },
    { icon: UserRound, label: "Profile", active: false },
  ];

  return (
    <div className="relative flex h-[420px] w-full overflow-hidden rounded-[22px] border shadow-soft" style={{ ...style, borderColor: border }}>
      <div className="flex h-full w-full flex-col">
        <div className="flex h-14 items-center gap-2.5 border-b px-4" style={{ borderColor: border }}>
          <Logo size={30} />
          <div className="min-w-0">
            <p className="text-[13px] font-semibold tracking-tight" style={{ color: "var(--sb-text)" }}>TaskHub</p>
            <p className="text-[8px] uppercase tracking-[0.16em]" style={{ color: muted }}>Workspace</p>
          </div>
        </div>

        <div className="flex-1 space-y-1 px-2.5 py-4">
          <p className="mb-2 px-2 text-[8px] font-semibold uppercase tracking-[0.16em]" style={{ color: muted, opacity: 0.75 }}>Main</p>
          {items.map((item) => {
            const Icon = item.icon;
            return (
              <div key={item.label} className="relative flex items-center gap-2.5 rounded-xl px-3 py-2 text-[11px] font-medium" style={{ backgroundColor: item.active ? "rgba(var(--sb-active-bg-rgb), 0.18)" : "transparent", color: item.active ? "var(--sb-active-text)" : "rgba(var(--sb-text-rgb), 0.82)" }}>
                {item.active ? <span className="absolute left-0 top-1/2 h-5 w-[3px] -translate-y-1/2 rounded-full" style={{ backgroundColor: "var(--sb-accent)" }} /> : null}
                <Icon style={{ width: iconExpanded, height: iconExpanded, color: item.active ? "var(--sb-accent)" : "var(--sb-icon)" }} />
                <span className="flex-1 truncate">{item.label}</span>
                {item.badge ? (
                  <span className="flex h-4 min-w-4 items-center justify-center rounded-full px-1 text-[8px] font-semibold" style={{ backgroundColor: "var(--sb-active-bg)", color: "var(--sb-active-text)" }}>{item.badge}</span>
                ) : item.active ? <ChevronRight className="h-3 w-3" style={{ color: muted, opacity: 0.7 }} /> : null}
              </div>
            );
          })}
        </div>

        <div className="border-t p-2.5" style={{ borderColor: border }}>
          <div className="flex items-center gap-2.5 rounded-xl p-2" style={{ backgroundColor: "rgba(var(--sb-text-rgb), 0.04)" }}>
            <div className="flex h-8 w-8 items-center justify-center rounded-full text-[10px] font-semibold" style={{ background: "linear-gradient(135deg, var(--sb-accent), var(--sb-active-bg))", color: "var(--sb-active-text)" }}>A</div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-[10px] font-medium" style={{ color: "var(--sb-text)" }}>Alex Morgan</p>
              <p className="truncate text-[8px]" style={{ color: muted }}>Administrator</p>
            </div>
          </div>
        </div>
      </div>

      {/* Collapsed pill preview */}
      <div className="pointer-events-none absolute bottom-4 right-4">
        <div className="flex w-[54px] flex-col items-center gap-2 rounded-[22px] border px-2 py-3 shadow-float" style={{ ...style, borderColor: border }}>
          <Logo size={28} />
          <div className="my-1 h-px w-5" style={{ backgroundColor: border }} />
          {items.slice(0, 3).map((item) => {
            const Icon = item.icon;
            return (
              <div key={item.label} className="relative flex h-8 w-8 items-center justify-center rounded-xl" style={{ backgroundColor: item.active ? "rgba(var(--sb-active-bg-rgb), 0.18)" : "transparent" }}>
                <Icon style={{ width: iconCollapsed, height: iconCollapsed, color: item.active ? "var(--sb-accent)" : "var(--sb-icon)" }} />
                {item.badge ? <span className="absolute -right-1 -top-1 flex h-3.5 min-w-3.5 items-center justify-center rounded-full px-0.5 text-[7px] font-semibold" style={{ backgroundColor: "var(--sb-active-bg)", color: "var(--sb-active-text)" }}>{item.badge}</span> : null}
              </div>
            );
          })}
          <div className="mt-1 flex h-7 w-7 items-center justify-center rounded-full text-[8px] font-semibold" style={{ background: "linear-gradient(135deg, var(--sb-accent), var(--sb-active-bg))", color: "var(--sb-active-text)" }}>A</div>
        </div>
        <p className="mt-1.5 text-center text-[9px] text-muted-foreground">collapsed</p>
      </div>
    </div>
  );
}

const ICON_PRESETS = {
  small: { collapsed: 18, expanded: 16 },
  medium: { collapsed: 20, expanded: 18 },
  large: { collapsed: 24, expanded: 22 },
} as const;

export function SidebarAppearanceEditor() {
  const { config, setConfig, save, reset, saving, loading, dirty } = useSidebarAppearance();
  const [editMode, setEditMode] = React.useState<Mode>("dark");
  const palette = config[editMode];

  const patch = (values: Partial<SidebarPalette>) => {
    setConfig((current) => ({
      ...current,
      [editMode]: { ...current[editMode], ...values, presetId: values.presetId ?? null },
    }));
  };

  const patchRoot = (values: Partial<typeof config>) => {
    setConfig((current) => ({ ...current, ...values }));
  };

  const applyPreset = (presetId: string) => {
    const preset = SIDEBAR_PRESETS.find((p) => p.id === presetId);
    if (!preset) return;
    setConfig((current) => ({
      ...current,
      light: { ...DEFAULT_SIDEBAR_LIGHT, ...preset.light, presetId },
      dark: { ...DEFAULT_SIDEBAR_DARK, ...preset.dark, presetId },
    }));
  };

  const isActivePreset = (presetId: string) => {
    const preset = SIDEBAR_PRESETS.find((p) => p.id === presetId);
    if (!preset) return false;
    const mergedDark = { ...DEFAULT_SIDEBAR_DARK, ...preset.dark, presetId };
    const mergedLight = { ...DEFAULT_SIDEBAR_LIGHT, ...preset.light, presetId };
    const keys: (keyof SidebarPalette)[] = ["mode","backgroundColor","gradientFrom","gradientVia","gradientTo","gradientAngle","gradientType","useMidColor","textColor","mutedTextColor","iconColor","activeBackground","activeTextColor","hoverBackground","hoverOpacity","accentColor","borderColor","borderOpacity"];
    return keys.every((k) => mergedDark[k] === config.dark[k]) && keys.every((k) => mergedLight[k] === config.light[k]);
  };

  const onReset = async () => {
    await reset();
    setConfig(DEFAULT_SIDEBAR_CONFIG);
  };

  const iconPresetActive = (key: keyof typeof ICON_PRESETS) =>
    config.iconSizeCollapsed === ICON_PRESETS[key].collapsed && config.iconSizeExpanded === ICON_PRESETS[key].expanded;

  return (
    <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_360px]">
      <div className="space-y-5">
        {/* Mode selector (which palette to edit) */}
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border bg-card/50 p-3">
          <div>
            <p className="text-[13px] font-semibold">Konfigurasi per mode</p>
            <p className="text-[11px] text-muted-foreground">Atur tampilan terpisah untuk Light mode dan Dark mode. Light mode menggunakan warna tema yang lembut (bukan putih polos).</p>
          </div>
          <Tabs value={editMode} onValueChange={(v) => setEditMode(v as Mode)}>
            <TabsList>
              <TabsTrigger value="light" className="gap-1.5"><Sun className="h-3.5 w-3.5" />Light</TabsTrigger>
              <TabsTrigger value="dark" className="gap-1.5"><Moon className="h-3.5 w-3.5" />Dark</TabsTrigger>
            </TabsList>
          </Tabs>
        </div>

        {/* Presets */}
        <section className="space-y-3">
          <div className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-primary" />
            <div>
              <p className="text-[13px] font-semibold">Preset warna</p>
              <p className="text-[11px] text-muted-foreground">Terapkan ke Light & Dark sekaligus, lalu sesuaikan detail.</p>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 xl:grid-cols-7">
            {SIDEBAR_PRESETS.map((preset) => {
              const active = isActivePreset(preset.id) || palette.presetId === preset.id;
              const p = { ...(editMode === "dark" ? DEFAULT_SIDEBAR_DARK : DEFAULT_SIDEBAR_LIGHT), ...(editMode === "dark" ? preset.dark : preset.light) } as SidebarPalette;
              const previewBg = p.mode === "solid" ? p.backgroundColor : `linear-gradient(${p.gradientAngle}deg, ${p.gradientFrom}, ${p.useMidColor ? p.gradientVia + ", " : ""}${p.gradientTo})`;
              return (
                <button key={preset.id} type="button" onClick={() => applyPreset(preset.id)} className={cn("group relative overflow-hidden rounded-xl border p-2 text-left transition-all hover:shadow-soft", active ? "ring-2 ring-primary ring-offset-1 ring-offset-background" : "hover:border-primary/30")}>
                  <div className="mb-2 flex h-12 items-end gap-1 rounded-lg p-1.5" style={{ background: previewBg }}>
                    <div className="flex w-5 flex-col gap-1">
                      <div className="h-2 w-2 rounded-sm" style={{ backgroundColor: p.accentColor, opacity: 0.9 }} />
                      <div className="h-1.5 w-4 rounded-sm" style={{ backgroundColor: p.activeBackground, opacity: 0.9 }} />
                      <div className="h-1.5 w-4 rounded-sm" style={{ backgroundColor: p.textColor, opacity: 0.25 }} />
                    </div>
                  </div>
                  <p className="truncate text-[10.5px] font-medium">{preset.name}</p>
                  {active ? <Check className="absolute right-1.5 top-1.5 h-3.5 w-3.5 text-primary" /> : null}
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
              <p className="text-[12px] font-semibold">Background ({editMode})</p>
            </div>

            <div className="space-y-1.5">
              <Label className="text-[12px] text-muted-foreground">Mode</Label>
              <Tabs value={palette.mode} onValueChange={(v) => patch({ mode: v as SidebarPalette["mode"] })}>
                <TabsList className="w-full">
                  <TabsTrigger value="solid" className="flex-1">Solid</TabsTrigger>
                  <TabsTrigger value="gradient" className="flex-1">Gradient</TabsTrigger>
                </TabsList>
              </Tabs>
            </div>

            {palette.mode === "solid" ? (
              <ColorField label="Warna background" value={palette.backgroundColor} onChange={(v) => patch({ backgroundColor: v })} />
            ) : (
              <>
                <div className="space-y-1.5">
                  <Label className="text-[12px] text-muted-foreground">Tipe gradasi</Label>
                  <Tabs value={palette.gradientType} onValueChange={(v) => patch({ gradientType: v as SidebarPalette["gradientType"] })}>
                    <TabsList className="w-full">
                      <TabsTrigger value="linear" className="flex-1">Linear</TabsTrigger>
                      <TabsTrigger value="radial" className="flex-1">Radial</TabsTrigger>
                    </TabsList>
                  </Tabs>
                </div>
                <ColorField label="Warna awal" value={palette.gradientFrom} onChange={(v) => patch({ gradientFrom: v })} />
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-3">
                    <Label className="text-[12px] text-muted-foreground">Warna tengah</Label>
                    <label className="flex items-center gap-2 text-[11px] text-muted-foreground">
                      <input type="checkbox" checked={palette.useMidColor} onChange={(e) => patch({ useMidColor: e.target.checked })} className="h-3.5 w-3.5 accent-primary" />
                      Aktif
                    </label>
                  </div>
                  {palette.useMidColor ? <ColorField label="Mid color" value={palette.gradientVia} onChange={(v) => patch({ gradientVia: v })} /> : null}
                </div>
                <ColorField label="Warna akhir" value={palette.gradientTo} onChange={(v) => patch({ gradientTo: v })} />
                {palette.gradientType === "linear" ? <SliderField label="Arah gradasi" value={palette.gradientAngle} min={0} max={360} suffix="°" onChange={(v) => patch({ gradientAngle: v })} /> : null}
              </>
            )}
          </section>

          {/* Colors */}
          <section className="space-y-4 rounded-xl border p-4">
            <div className="flex items-center gap-2">
              <SlidersHorizontal className="h-4 w-4 text-muted-foreground" />
              <p className="text-[12px] font-semibold">Warna elemen ({editMode})</p>
            </div>
            <ColorField label="Warna teks" value={palette.textColor} onChange={(v) => patch({ textColor: v })} />
            <ColorField label="Teks muted / label" value={palette.mutedTextColor} onChange={(v) => patch({ mutedTextColor: v })} />
            <ColorField label="Warna ikon" value={palette.iconColor} onChange={(v) => patch({ iconColor: v })} />
            <ColorField label="Aksen (indikator)" value={palette.accentColor} onChange={(v) => patch({ accentColor: v })} />
            <div className="border-t pt-3 space-y-3">
              <ColorField label="Background menu aktif" value={palette.activeBackground} onChange={(v) => patch({ activeBackground: v })} />
              <ColorField label="Teks menu aktif" value={palette.activeTextColor} onChange={(v) => patch({ activeTextColor: v })} />
            </div>
            <div className="border-t pt-3 space-y-3">
              <ColorField label="Warna hover" value={palette.hoverBackground} onChange={(v) => patch({ hoverBackground: v })} />
              <SliderField label="Intensitas hover" value={palette.hoverOpacity} min={0} max={30} suffix="%" onChange={(v) => patch({ hoverOpacity: v })} />
            </div>
            <div className="border-t pt-3 space-y-3">
              <ColorField label="Warna border/divider" value={palette.borderColor} onChange={(v) => patch({ borderColor: v })} />
              <SliderField label="Opasitas border" value={palette.borderOpacity} min={0} max={30} suffix="%" onChange={(v) => patch({ borderOpacity: v })} />
            </div>
          </section>
        </div>

        {/* Icon size */}
        <section className="space-y-4 rounded-xl border p-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="text-[12px] font-semibold">Ukuran ikon</p>
              <p className="text-[11px] text-muted-foreground">Atur ukuran ikon terpisah untuk mode collapsed dan expanded. Perubahan terlihat langsung di preview.</p>
            </div>
            <div className="flex items-center gap-2">
              <SizePresetButton label="Small" active={iconPresetActive("small")} onClick={() => patchRoot({ iconSizeCollapsed: ICON_PRESETS.small.collapsed, iconSizeExpanded: ICON_PRESETS.small.expanded })} />
              <SizePresetButton label="Medium" active={iconPresetActive("medium")} onClick={() => patchRoot({ iconSizeCollapsed: ICON_PRESETS.medium.collapsed, iconSizeExpanded: ICON_PRESETS.medium.expanded })} />
              <SizePresetButton label="Large" active={iconPresetActive("large")} onClick={() => patchRoot({ iconSizeCollapsed: ICON_PRESETS.large.collapsed, iconSizeExpanded: ICON_PRESETS.large.expanded })} />
            </div>
          </div>
          <div className="grid gap-5 sm:grid-cols-2">
            <SliderField label="Collapsed (rail)" value={config.iconSizeCollapsed} min={16} max={28} suffix="px" onChange={(v) => patchRoot({ iconSizeCollapsed: v })} />
            <SliderField label="Expanded (panel)" value={config.iconSizeExpanded} min={16} max={28} suffix="px" onChange={(v) => patchRoot({ iconSizeExpanded: v })} />
          </div>
        </section>

        <div className="flex flex-wrap items-center gap-2 rounded-xl border bg-card/50 p-3">
          <Button onClick={() => void save()} loading={saving} disabled={loading || (!dirty && !saving)}>
            {saving ? null : <Save className="h-4 w-4" />}
            Simpan tampilan
          </Button>
          <Button variant="outline" onClick={() => void onReset()} disabled={saving || loading}>
            <RotateCcw className="h-4 w-4" />
            Reset default
          </Button>
          <div className="ml-auto flex items-center gap-2 text-[11px] text-muted-foreground">
            <Pin className="h-3.5 w-3.5" />
            <span>Sidebar {config.pinned ? "terbuka (pinned)" : "ringkas (collapsed)"} — toggle dari sidebar/header.</span>
          </div>
        </div>
        <p className="text-[11px] text-muted-foreground">
          Preferensi disimpan per akun (server-side). Konfigurasi Light dan Dark disimpan terpisah dan mengikuti mode tema aplikasi.
        </p>
      </div>

      {/* Live preview */}
      <div className="xl:sticky xl:top-20 xl:self-start">
        <div className="mb-2 flex items-center justify-between gap-2">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">Live preview</p>
          <span className="rounded-full border px-2 py-0.5 text-[10px] text-muted-foreground">{editMode} mode</span>
        </div>
        <MiniSidebarPreview palette={palette} iconExpanded={config.iconSizeExpanded} iconCollapsed={config.iconSizeCollapsed} />
        <p className="mt-3 text-[10.5px] text-muted-foreground">
          Preview menampilkan mode expanded dan collapsed (pill). Di desktop, sidebar tetap ringkas saat hover; buka/tutup hanya lewat tombol toggle.
        </p>
      </div>
    </div>
  );
}
