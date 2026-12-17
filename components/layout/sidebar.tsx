"use client";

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
  ShieldCheck,
  UserCog,
  UserRound,
  Webhook,
  KeyRound,
} from "lucide-react";
import { cn } from "@/lib/utils";
import type { SessionUser } from "@/types/auth";
import { Logo } from "./logo";

type NavItem = {
  href: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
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

  const renderGroup = (section: NavItem["section"], label?: string) => {
    const group = visible.filter((item) => item.section === section);
    if (group.length === 0) return null;
    return (
      <div className="mt-5 first:mt-0">
        {label && !collapsed ? (
          <p className="mb-1.5 px-3 text-[10px] font-semibold uppercase tracking-[0.14em] text-sidebar-muted/60">
            {label}
          </p>
        ) : null}
        <div className="space-y-0.5">
          {group.map((item) => {
            const active = isActive(item);
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={onNavigate}
                title={collapsed ? item.label : undefined}
                className={cn(
                  "group flex items-center rounded-lg py-2 text-[13px] font-medium transition-all",
                  collapsed ? "justify-center px-2" : "gap-2.5 px-3",
                  active
                    ? "bg-white/[0.09] text-white shadow-[inset_0_1px_0_rgba(255,255,255,.06)]"
                    : "text-sidebar-foreground/70 hover:bg-white/[0.05] hover:text-white"
                )}
              >
                <Icon
                  className={cn(
                    "h-4 w-4 shrink-0 transition-colors",
                    active ? "text-indigo-300" : "text-sidebar-muted/80 group-hover:text-indigo-200"
                  )}
                />
                {!collapsed ? <span className="flex-1 truncate">{item.label}</span> : null}
                {!collapsed && item.badge ? (
                  <span className="flex h-4 min-w-4 items-center justify-center rounded-full bg-indigo-500 px-1 text-[10px] font-semibold text-white">
                    {item.badge > 99 ? "99+" : item.badge}
                  </span>
                ) : (!collapsed && active ? (
                  <ChevronRight className="h-3.5 w-3.5 text-white/30" />
                ) : null)}
                {collapsed && item.badge ? (
                  <span className="absolute ml-5 -mt-5 flex h-4 min-w-4 items-center justify-center rounded-full bg-indigo-500 px-1 text-[9px] font-semibold text-white">
                    {item.badge > 9 ? "9+" : item.badge}
                  </span>
                ) : null}
              </Link>
            );
          })}
        </div>
      </div>
    );
  };

  return (
    <div className="flex h-full flex-col bg-sidebar text-sidebar-foreground">
      <div className={cn("flex h-16 items-center border-b border-white/[0.06]", collapsed ? "justify-center px-2" : "gap-2.5 px-5")}>
        <Logo size={32} />
        {!collapsed ? (
          <div className="min-w-0">
            <p className="text-[15px] font-semibold tracking-tight text-white">TaskHub</p>
            <p className="truncate text-[10px] uppercase tracking-[0.16em] text-sidebar-muted/70">
              Workspace
            </p>
          </div>
        ) : null}
      </div>

      <nav className={cn("scrollbar-thin flex-1 overflow-y-auto py-5", collapsed ? "px-2" : "px-3")}>
        {renderGroup("main")}
        {renderGroup("admin", "Administration")}
        {renderGroup("settings", "Preferences")}
      </nav>

      <div className="border-t border-white/[0.06] p-3">
        <div className={cn("flex items-center rounded-lg bg-white/[0.04]", collapsed ? "justify-center p-2" : "gap-2.5 p-2.5")}>
          <div className="relative" title={collapsed ? user.name : undefined}>
            {user.avatarPath ? (
              <img
                src={`/api/avatars/${user.id}`}
                alt={user.name}
                className="h-8 w-8 rounded-full object-cover ring-1 ring-white/20"
              />
            ) : (
              <div className="flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-br from-indigo-500 to-violet-600 text-xs font-semibold text-white">
                {user.name.slice(0, 1).toUpperCase()}
              </div>
            )}
            <span className="absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full border-2 border-sidebar bg-emerald-400" />
          </div>
          {!collapsed ? (
            <>
              <div className="min-w-0 flex-1">
                <p className="truncate text-[12.5px] font-medium text-white">{user.name}</p>
                <p className="truncate text-[10.5px] text-sidebar-muted">{user.role.name}</p>
              </div>
              <Link
                href="/settings/profile"
                onClick={onNavigate}
                className="rounded-md p-1.5 text-sidebar-muted hover:bg-white/10 hover:text-white"
                aria-label="Pengaturan profil"
              >
                <UserRound className="h-3.5 w-3.5" />
              </Link>
            </>
          ) : null}
        </div>
      </div>
    </div>
  );
}
