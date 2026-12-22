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
} from "lucide-react";
import { cn } from "@/lib/utils";
import type { SessionUser } from "@/types/auth";
import { Logo } from "./logo";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { useSidebarAppearanceOptional } from "@/components/sidebar-appearance-provider";
import { DEFAULT_SIDEBAR_THEME } from "@/modules/sidebar/schema";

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
  onToggleCollapse,
}: {
  user: SessionUser;
  unread?: number;
  onNavigate?: () => void;
  collapsed?: boolean;
  onToggleCollapse?: () => void;
}) {
  const pathname = usePathname();
  const appearance = useSidebarAppearanceOptional();
  const theme = appearance?.config ?? DEFAULT_SIDEBAR_THEME;
  const [hovered, setHovered] = React.useState<string | null>(null);
  // for stagger reveal on mode switch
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
    {
      href: "/reports/performance",
      label: "Evaluasi KPI",
      icon: BarChart3,
      permission: "user.manage",
      section: "main",
    },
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

  const visible = items.filter(
    (item) => !item.permission || user.permissions.includes(item.permission)
  );

  const isActive = (item: NavItem) => {
    if (item.href === "/tasks") return pathname === "/tasks" || pathname.startsWith("/tasks/");
    if (item.href === "/admin/organization") return pathname.startsWith("/admin/organization");
    return pathname === item.href || pathname.startsWith(`${item.href}/`);
  };

  const borderColor = `rgba(var(--sb-border), var(--sb-border-opacity))`;
  const muted = "var(--sb-muted)";
  const text = "var(--sb-text)";
  const accent = "var(--sb-accent)";

  const navLink = (item: NavItem, index: number) => {
    const active = isActive(item);
    const Icon = item.icon;
    const isHover = hovered === item.href;

    const linkInner = (
      <Link
        href={item.href}
        onClick={onNavigate}
        onMouseEnter={() => setHovered(item.href)}
        onMouseLeave={() => setHovered(null)}
        className={cn(
          "group relative flex items-center rounded-xl text-[13px] font-medium outline-none",
          "transition-[background-color,color,transform,box-shadow,padding] duration-300 ease-[cubic-bezier(0.25,0.8,0.25,1)]",
          collapsed ? "mx-auto h-11 w-11 justify-center" : "gap-3 px-3 py-2.5",
          active ? "shadow-[0_8px_20px_-10px_rgba(0,0,0,0.45)]" : "hover:translate-x-[1px]",
          collapsed ? "sb-item-reveal-collapsed" : "sb-item-reveal"
        )}
        style={{
          backgroundColor: active
            ? "rgba(var(--sb-active-bg-rgb), 0.22)"
            : isHover
              ? `rgba(var(--sb-text-rgb), var(--sb-hover-opacity))`
              : "transparent",
          color: active ? "var(--sb-active-text)" : isHover ? text : `rgba(var(--sb-text-rgb), 0.78)`,
          animationDelay: `${Math.min(index * 28, 260)}ms`,
        }}
      >
        <span
          className="absolute left-0 top-1/2 -translate-y-1/2 rounded-full transition-all duration-300 ease-[cubic-bezier(0.34,1.56,0.64,1)]"
          style={{
            width: 3,
            height: active ? (collapsed ? 18 : 22) : 0,
            backgroundColor: accent,
            opacity: active ? 1 : 0,
            boxShadow: active ? `0 0 10px ${accent}` : "none",
          }}
        />
        <span className={cn("relative flex shrink-0 items-center justify-center transition-transform duration-300 h-5 w-5", active ? "scale-100" : "group-hover:scale-[1.06]")}>
          <Icon className="h-[18px] w-[18px] transition-colors duration-300" style={{ color: active ? accent : isHover ? text : muted }} />
          {collapsed && item.badge ? (
            <span className="absolute -right-2 -top-1.5 flex h-4 min-w-4 items-center justify-center rounded-full px-1 text-[9px] font-semibold" style={{ backgroundColor: "var(--sb-active-bg)", color: "var(--sb-active-text)" }}>
              {item.badge > 9 ? "9+" : item.badge}
            </span>
          ) : null}
        </span>
        <span className={cn("flex min-w-0 flex-1 items-center gap-2 overflow-hidden whitespace-nowrap transition-all duration-300 ease-[cubic-bezier(0.25,0.8,0.25,1)]", collapsed ? "max-w-0 opacity-0 -translate-x-1" : "max-w-[180px] opacity-100 translate-x-0")}>
          <span className="flex-1 truncate">{item.label}</span>
          {item.badge ? (
            <span className="flex h-[18px] min-w-[18px] items-center justify-center rounded-full px-1.5 text-[10px] font-semibold" style={{ backgroundColor: "var(--sb-active-bg)", color: "var(--sb-active-text)" }}>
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
          <TooltipContent side="right" sideOffset={14} className="rounded-lg border-0 px-3 py-1.5 text-[12px] font-medium shadow-lg" style={{ backgroundColor: "var(--sb-bg-color)", color: "var(--sb-text)" }}>
            <span className="flex items-center gap-2">
              {item.label}
              {item.badge ? (
                <span className="inline-flex h-4 min-w-4 items-center justify-center rounded-full px-1 text-[9px] font-semibold" style={{ backgroundColor: "var(--sb-active-bg)", color: "var(--sb-active-text)" }}>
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
            <p className="text-[10px] font-semibold uppercase tracking-[0.16em]" style={{ color: muted, opacity: 0.7 }}>{label}</p>
          ) : <div className="h-0" />}
        </div>
        <div className={cn("space-y-1", collapsed && "space-y-2")}>
          {group.map((item, i) => navLink(item, Math.max(0, baseIndex) + i))}
        </div>
      </div>
    );
  };

  return (
    <TooltipProvider delayDuration={0}>
      <div key={revealKey} className="flex h-full flex-col overflow-hidden" style={{ color: text }}>
        <div className={cn("flex h-[72px] shrink-0 items-center border-b transition-[padding,gap] duration-300", collapsed ? "justify-center px-2" : "gap-3 px-5")} style={{ borderColor }}>
          <div className="relative shrink-0">
            <Logo size={collapsed ? 38 : 34} className="ring-1 ring-white/10" />
          </div>
          <div className={cn("min-w-0 overflow-hidden transition-all duration-300 ease-[cubic-bezier(0.25,0.8,0.25,1)]", collapsed ? "max-w-0 opacity-0 -translate-x-2" : "max-w-[180px] opacity-100 translate-x-0")}>
            <p className="truncate text-[16px] font-semibold tracking-tight" style={{ color: text }}>TaskHub</p>
            <p className="truncate text-[10px] uppercase tracking-[0.18em]" style={{ color: muted, opacity: 0.75 }}>Workspace</p>
          </div>
        </div>

        <nav className={cn("flex-1 overflow-y-auto overflow-x-hidden py-5 scrollbar-thin", collapsed ? "px-2" : "px-3")} style={{ scrollbarColor: `rgba(var(--sb-text-rgb), 0.2) transparent` }}>
          {renderGroup("main")}
          {renderGroup("admin", "Administration")}
          {renderGroup("settings", "Preferences")}
        </nav>

        <div className="mt-auto shrink-0 border-t p-3" style={{ borderColor }}>
          <div className={cn("flex items-center rounded-2xl transition-all duration-300", collapsed ? "flex-col gap-2 p-2" : "gap-3 p-2.5")} style={{ backgroundColor: `rgba(var(--sb-text-rgb), 0.04)` }}>
            <Link href="/settings/profile" onClick={onNavigate} className="relative shrink-0 rounded-full outline-none transition-transform duration-300 hover:scale-[1.04]" title={collapsed ? user.name : undefined}>
              {user.avatarPath ? (
                <img src={`/api/avatars/${user.id}`} alt={user.name} className="h-9 w-9 rounded-full object-cover" style={{ boxShadow: `0 0 0 2px rgba(var(--sb-accent-rgb), 0.35)` }} />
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

            {onToggleCollapse ? (
              <button
                type="button"
                onClick={onToggleCollapse}
                className={cn("flex shrink-0 items-center justify-center rounded-xl transition-all duration-300 hover:scale-[1.04]", collapsed ? "h-9 w-9" : "h-8 w-8")}
                style={{ color: muted, backgroundColor: `rgba(var(--sb-text-rgb), 0.04)` }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.backgroundColor = `rgba(var(--sb-text-rgb), var(--sb-hover-opacity))`;
                  e.currentTarget.style.color = text;
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.backgroundColor = `rgba(var(--sb-text-rgb), 0.04)`;
                  e.currentTarget.style.color = muted;
                }}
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
