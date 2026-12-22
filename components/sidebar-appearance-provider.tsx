"use client";

import * as React from "react";
import { toast } from "sonner";
import { api, errorMessage } from "@/lib/client/api";
import type { SidebarThemeConfig, SidebarThemeResponse } from "@/lib/client/types";
import { DEFAULT_SIDEBAR_CONFIG, normalizeSidebarConfig } from "@/modules/sidebar/schema";

type SidebarAppearanceContextValue = {
  config: SidebarThemeConfig;
  savedConfig: SidebarThemeConfig;
  setConfig: React.Dispatch<React.SetStateAction<SidebarThemeConfig>>;
  save: (next?: SidebarThemeConfig, opts?: { silent?: boolean }) => Promise<void>;
  reset: () => Promise<void>;
  saving: boolean;
  loading: boolean;
  dirty: boolean;
};

const SidebarAppearanceContext = React.createContext<SidebarAppearanceContextValue | null>(null);

export function SidebarAppearanceProvider({ children }: { children: React.ReactNode }) {
  const [config, setConfig] = React.useState<SidebarThemeConfig>(DEFAULT_SIDEBAR_CONFIG);
  const [savedConfig, setSavedConfig] = React.useState<SidebarThemeConfig>(DEFAULT_SIDEBAR_CONFIG);
  const [saving, setSaving] = React.useState(false);
  const [loading, setLoading] = React.useState(true);

  React.useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const data = await api.get<SidebarThemeResponse>("/api/sidebar-theme");
        if (!mounted) return;
        const effective = normalizeSidebarConfig(data.effective ?? null);
        setConfig(effective);
        setSavedConfig(effective);
      } catch {
        // fall back to default silently; sidebar must still render
      } finally {
        if (mounted) setLoading(false);
      }
    })();
    return () => {
      mounted = false;
    };
  }, []);

  const save = React.useCallback(async (next?: SidebarThemeConfig, opts?: { silent?: boolean }) => {
    const payload = normalizeSidebarConfig(next ?? config);
    setSaving(true);
    try {
      await api.put("/api/sidebar-theme", { name: "Sidebar Theme", config: payload });
      setSavedConfig(payload);
      setConfig(payload);
      if (!opts?.silent) toast.success("Tampilan sidebar disimpan.");
    } catch (error) {
      toast.error(errorMessage(error));
      throw error;
    } finally {
      setSaving(false);
    }
  }, [config]);

  const reset = React.useCallback(async () => {
    setSaving(true);
    try {
      await api.delete("/api/sidebar-theme");
      setConfig(DEFAULT_SIDEBAR_CONFIG);
      setSavedConfig(DEFAULT_SIDEBAR_CONFIG);
      toast.success("Tampilan sidebar dikembalikan ke default.");
    } catch (error) {
      toast.error(errorMessage(error));
      throw error;
    } finally {
      setSaving(false);
    }
  }, []);

  const dirty = React.useMemo(() => JSON.stringify(config) !== JSON.stringify(savedConfig), [config, savedConfig]);

  const value = React.useMemo(
    () => ({ config, savedConfig, setConfig, save, reset, saving, loading, dirty }),
    [config, savedConfig, save, reset, saving, loading, dirty]
  );

  return <SidebarAppearanceContext.Provider value={value}>{children}</SidebarAppearanceContext.Provider>;
}

export function useSidebarAppearance() {
  const ctx = React.useContext(SidebarAppearanceContext);
  if (!ctx) throw new Error("useSidebarAppearance must be used within SidebarAppearanceProvider");
  return ctx;
}

export function useSidebarAppearanceOptional() {
  return React.useContext(SidebarAppearanceContext);
}
