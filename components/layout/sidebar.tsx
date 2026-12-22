"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Activity,
  BarChart3,
  Bell,
  Building2,
  ChevronRight,
  LayoutDashboard,
  ListTodo,
  Palette,
  PanelLeftClose,
  PanelLeftOpen,
  ShieldCheck,
  UserCog,
  UserRound,
  Webhook,
  KeyRound,
  Paintbrush,
  Pin,
  PinOff,
} from "lucide-react";
import { cn } from "@/lib/utils";
import type { SessionUser } from "@/types/auth";
import { Logo } from "./logo";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { useSidebarAppearanceOptional } from "@/components/sidebar-appearance-provider";
import { DEFAULT_SIDEBAR_DARK, DEFAULT_SIDEBAR_LIGHT } from "@/modules/sidebar/schema";
import { useTheme } from "@/components/theme-provider";

type NavItem = {
  href: string;
  label: string;
  icon: React.ComponentType<{ className?: string; style?: React.CSSProperties }>;
  permission?: string;
  exact?: boolean;
  badge?: number;
  section: "main" | "admin" | "settings";
};

export function SidebarContent({
  user,
  unread = 0,
  onNavigate,
  collapsed = false,
  pinned = false,
  onTogglePin,
  onToggleCollapse, // back-compat (unused by new shell, kept safe)
}: {
  user: SessionUser;
  unread?: number;
  onNavigate?: () => void;
  collapsed?: boolean;
  pinned?: boolean;
  onTogglePin?: () => void;
  onToggleCollapse?: () => void;
}) {
  const pathname = usePathname();
  const { theme: appTheme } = useTheme();
  const appearance = useSidebarAppearanceOptional();
  const config = appearance?.config;
  const palette = appTheme === "dark"
    ? (config?.dark ?? DEFAULT_SIDEBAR_DARK)
    : (config?.light ?? DEFAULT_SIDEBAR_LIGHT);
  const [hoveredItem, setHoveredItem] = React.useState<string | null>(null);
  const [revealKey, setRevealKey] = React.useState(0);
  const prevCollapsed = React.useRef(collapsed);
  React.useEffect(() => {
    if (prevCollapsed.current !== collapsed) {
      prevCollapsed.current = collapsed;
      setRevealKey((k) => k + 1);
    }
  }, [collapsed]);

  const items: NavItem[] = [
    { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard, permission: "dashboard.view", section: "main" },
    { href: "/tasks", label: "Tasks", icon: ListTodo, permission: "task.read", section: "main" },
    { href: "/activity", label: "Activity", icon: Activity, section: "main" },
    { href: "/reports/performance", label: "Evaluasi KPI", icon: BarChart3, permission: "user.manage", section: "main" },
    { href: "/notifications", label: "Notifications", icon: Bell, section: "main", badge: unread },
    { href: "/admin/users", label: "Users", icon: UserCog, permission: "user.manage", section: "admin" },
    { href: "/admin/roles", label: "Roles & Permissions", icon: ShieldCheck, permission: "role.manage", section: "admin" },
    { href: "/admin/organization", label: "Organization", icon: Building2, permission: "department.manage", section: "admin" },
    { href: "/admin/webhooks", label: "Webhooks", icon: Webhook, permission: "webhook.manage", section: "admin" },
    { href: "/settings/profile", label: "Profile", icon: UserRound, section: "settings" },
    { href: "/settings/chat-theme", label: "Chat Theme", icon: Palette, section: "settings" },
    { href: "/settings/sidebar-appearance", label: "Sidebar Appearance", icon: Paintbrush, section: "settings" },
    { href: "/settings/security", label: "Security", icon: KeyRound, section: "settings" },
  ];

  const visible = items.filter((item) => !item.permission || user.permissions.includes(item.permission));

  const isActive = (item: NavItem) => {
    if (item.href === "/tasks") return pathname === "/tasks" || pathname.startsWith("/tasks/");
    if (item.href === "/admin/organization") return pathname.startsWith("/admin/organization");
    return pathname === item.href || pathname.startsWith(`${item.href}/`);
  };

  const borderColor = `rgba(var(--sb-border), var(--sb-border-opacity))`;
  const muted = "var(--sb-muted)";
  const text = "var(--sb-text)";
  const accent = "var(--sb-accent)";
  const iconColor = "var(--sb-icon)";

  const navLink = (item: NavItem, index: number) => {
    const active = isActive(item);
    const Icon = item.icon;
    const isHover = hoveredItem === item.href;

    const linkInner = (
      <Link
        href={item.href}
        onClick={onNavigate}
        onMouseEnter={() => setHoveredItem(item.href)}
        onMouseLeave={() => setHoveredItem(null)}
        onFocus={() => setHoveredItem(item.href)}
        onBlur={() => setHoveredItem(null)}
        className={cn(
          "group relative flex items-center rounded-xl text-[13px] font-medium outline-none",
          "transition-[background-color,color,padding] duration-250 ease-[cubic-bezier(0.22,1,0.36,1)]",
          collapsed ? "mx-auto h-11 w-11 justify-center" : "gap-3 px-3 py-2.5",
          active ? "shadow-[0_6px_16px_-10px_rgba(0,0,0,0.35)]" : "",
          collapsed ? "sb-item-reveal-collapsed" : "sb-item-reveal"
        )}
        style={{
          backgroundColor: active
            ? "rgba(var(--sb-active-bg-rgb), 0.18)"
            : isHover
              ? `rgba(var(--sb-hover-bg-rgb), var(--sb-hover-opacity))`
              : "transparent",
          color: active ? "var(--sb-active-text)" : isHover ? text : `rgba(var(--sb-text-rgb), 0.82)`,
          animationDelay: `${Math.min(index * 22, 220)}ms`,
        }}
      >
        {/* Active indicator (independent of hover) */}
        <span
          className="pointer-events-none absolute left-0 top-1/2 -translate-y-1/2 rounded-full transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]"
          style={{
            width: 3,
            height: active ? (collapsed ? 18 : 20) : 0,
            backgroundColor: accent,
            opacity: active ? 1 : 0,
            boxShadow: active ? `0 0 0 1px rgba(var(--sb-accent-rgb),0.12)` : "none",
          }}
        />

        {/* Icon: ONLY this icon scales on hover */}
        <span
          className="relative flex h-5 w-5 shrink-0 items-center justify-center overflow-visible"
          style={{
            transform: isHover ? "scale(1.18) translateY(-1px)" : "scale(1) translateY(0px)",
            transition: "transform 200ms cubic-bezier(0.22,1,0.36,1)",
            willChange: "transform",
          }}
        >
          <Icon
            className="h-[18px] w-[18px] transition-colors duration-200"
            style={{ color: active ? accent : isHover ? text : iconColor }}
          />
          {collapsed && item.badge ? (
            <span
              className="absolute -right-1.5 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full px-1 text-[9px] font-semibold ring-2"
              style={{ backgroundColor: "var(--sb-active-bg)", color: "var(--sb-active-text)", ['--tw-ring-color' as any]: 'var(--sb-bg-color)' }}
            >
              {item.badge > 9 ? "9+" : item.badge}
            </span>
          ) : null}
        </span>

        {/* Label + meta (expanded only) */}
        <span
          className={cn(
            "flex min-w-0 flex-1 items-center gap-2 overflow-hidden whitespace-nowrap transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]",
            collapsed ? "max-w-0 opacity-0 -translate-x-1" : "max-w-[180px] opacity-100 translate-x-0"
          )}
        >
          <span className="flex-1 truncate">{item.label}</span>
          {item.badge ? (
            <span
              className="flex h-[18px] min-w-[18px] items-center justify-center rounded-full px-1.5 text-[10px] font-semibold"
              style={{ backgroundColor: "var(--sb-active-bg)", color: "var(--sb-active-text)" }}
            >
              {item.badge > 99 ? "99+" : item.badge}
            </span>
          ) : active ? (
            <ChevronRight className="h-3.5 w-3.5 shrink-0" style={{ color: muted, opacity: 0.7 }} />
          ) : null}
        </span>
      </Link>
    );

    if (collapsed) {
      return (
        <Tooltip key={item.href}>
          <TooltipTrigger asChild>{linkInner}</TooltipTrigger>
          <TooltipContent
            side="right"
            sideOffset={14}
            className="rounded-lg border px-3 py-1.5 text-[12px] font-medium shadow-lg"
            style={{ backgroundColor: "var(--sb-bg-color)", color: "var(--sb-text)", borderColor }}
          >
            <span className="flex items-center gap-2">
              {item.label}
              {item.badge ? (
                <span
                  className="inline-flex h-4 min-w-4 items-center justify-center rounded-full px-1 text-[9px] font-semibold"
                  style={{ backgroundColor: "var(--sb-active-bg)", color: "var(--sb-active-text)" }}
                >
                  {item.badge > 99 ? "99+" : item.badge}
                </span>
              ) : null}
            </span>
          </TooltipContent>
        </Tooltip>
      );
    }
    return <React.Fragment key={item.href}>{linkInner}</React.Fragment>;
  };

  const renderGroup = (section: NavItem["section"], label?: string) => {
    const group = visible.filter((item) => item.section === section);
    if (group.length === 0) return null;
    const baseIndex = visible.findIndex((i) => i.section === section);
    return (
      <div className={cn("mt-5 first:mt-0", collapsed && "mt-4 first:mt-0")}>
        <div className={cn("mb-2 overflow-hidden transition-all duration-300", collapsed ? "max-h-3 opacity-100 px-2" : "max-h-6 opacity-100 px-3")}>
          {collapsed ? (
            <div className="mx-auto h-px w-6 rounded-full" style={{ backgroundColor: borderColor }} />
          ) : label ? (
            <p className="text-[10px] font-semibold uppercase tracking-[0.16em]" style={{ color: muted, opacity: 0.75 }}>{label}</p>
          ) : <div className="h-0" />}
        </div>
        <div className={cn("space-y-1", collapsed && "space-y-2")}>
          {group.map((item, i) => navLink(item, Math.max(0, baseIndex) + i))}
        </div>
      </div>
    );
  };

  return (
    <TooltipProvider delayDuration={120} disableHoverableContent={false}>
      <div key={revealKey} className="flex h-full flex-col overflow-hidden" style={{ color: text }}>
        {/* Header / brand */}
        <div className={cn("flex h-[72px] shrink-0 items-center border-b transition-[padding,gap] duration-300", collapsed ? "justify-center px-2" : "gap-3 px-5")} style={{ borderColor }}>
          <div className="relative shrink-0">
            <Logo size={collapsed ? 38 : 34} className="ring-1 ring-black/5" />
          </div>
          <div className={cn("min-w-0 overflow-hidden transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]", collapsed ? "max-w-0 opacity-0 -translate-x-2" : "max-w-[180px] opacity-100 translate-x-0")}> 
            <p className="truncate text-[16px] font-semibold tracking-tight" style={{ color: text }}>TaskHub</p>
            <p className="truncate text-[10px] uppercase tracking-[0.18em]" style={{ color: muted, opacity: 0.8 }}>Workspace</p>
          </div>
        </div>

        {/* Nav */}
        <nav className={cn("flex-1 overflow-y-auto overflow-x-hidden py-5", collapsed ? "px-2" : "px-3")} style={{ scrollbarColor: `rgba(var(--sb-text-rgb), 0.2) transparent` }}>
          {renderGroup("main")}
          {renderGroup("admin", "Administration")}
          {renderGroup("settings", "Preferences")}
        </nav>

        {/* Footer: profile + pin */}
        <div className="mt-auto shrink-0 border-t p-3" style={{ borderColor }}>
          <div className={cn("flex items-center rounded-2xl transition-all duration-300", collapsed ? "flex-col gap-2 p-2" : "gap-3 p-2.5")} style={{ backgroundColor: `rgba(var(--sb-text-rgb), 0.04)` }}>
            <Link href="/settings/profile" onClick={onNavigate} className="relative shrink-0 rounded-full outline-none transition-transform duration-200 hover:scale-[1.03]" title={collapsed ? user.name : undefined}>
              {user.avatarPath ? (
                <img src={`/api/avatars/${user.id}`} alt={user.name} className="h-9 w-9 rounded-full object-cover" style={{ boxShadow: `0 0 0 2px rgba(var(--sb-accent-rgb), 0.28)` }} />
              ) : (
                <div className="flex h-9 w-9 items-center justify-center rounded-full text-xs font-semibold" style={{ background: `linear-gradient(135deg, ${accent}, var(--sb-active-bg))`, color: "var(--sb-active-text)" }}>
                  {user.name.slice(0, 1).toUpperCase()}
                </div>
              )}
              <span className="absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full border-2" style={{ backgroundColor: "#34d399", borderColor: "var(--sb-bg-color)" }} />
            </Link>

            <div className={cn("min-w-0 flex-1 overflow-hidden transition-all duration-300", collapsed ? "hidden" : "block")}>
              <p className="truncate text-[12.5px] font-medium" style={{ color: text }}>{user.name}</p>
              <p className="truncate text-[10.5px]" style={{ color: muted }}>{user.role.name}</p>
            </div>

            {onTogglePin && !onNavigate ? (
              <button
                type="button"
                onClick={onTogglePin}
                className={cn("flex shrink-0 items-center justify-center rounded-xl transition-all duration-200 hover:scale-[1.03]", collapsed ? "h-9 w-9" : "h-8 w-8")}
                style={{ color: pinned ? "var(--sb-active-text)" : muted, backgroundColor: pinned ? "rgba(var(--sb-active-bg-rgb), 0.28)" : `rgba(var(--sb-text-rgb), 0.04)` }}
                onMouseEnter={(e) => {
                  if (!pinned) {
                    e.currentTarget.style.backgroundColor = "rgba(var(--sb-hover-bg-rgb), var(--sb-hover-opacity))";
                    e.currentTarget.style.color = text;
                  }
                }}
                onMouseLeave={(e) => {
                  if (!pinned) {
                    e.currentTarget.style.backgroundColor = "rgba(var(--sb-text-rgb), 0.04)";
                    e.currentTarget.style.color = muted;
                  }
                }}
                aria-label={pinned ? "Lepas pin sidebar" : "Pin sidebar agar tetap terbuka"}
                title={pinned ? "Unpin sidebar" : "Pin sidebar"}
              >
                {pinned ? <PinOff className="h-4 w-4" /> : <Pin className="h-4 w-4" />}
              </button>
            ) : onToggleCollapse ? (
              <button
                type="button"
                onClick={onToggleCollapse}
                className={cn("flex shrink-0 items-center justify-center rounded-xl transition-all duration-200", collapsed ? "h-9 w-9" : "h-8 w-8")}
                style={{ color: muted, backgroundColor: `rgba(var(--sb-text-rgb), 0.04)` }}
                aria-label={collapsed ? "Buka sidebar" : "Tutup sidebar"}
                title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
              >
                {collapsed ? <PanelLeftOpen className="h-4 w-4" /> : <PanelLeftClose className="h-4 w-4" />}
              </button>
            ) : null}
          </div>
        </div>
      </div>
    </TooltipProvider>
  );
}

