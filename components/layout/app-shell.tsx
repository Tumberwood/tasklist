"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Menu, Moon, Search, Sun, LogOut, UserRound, KeyRound, Palette, ChevronsUpDown, PanelLeftClose, PanelLeftOpen } from "lucide-react";
import { SidebarContent } from "./sidebar";
import { NotificationBell } from "./notification-bell";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTrigger, SheetTitle } from "@/components/ui/sheet";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useTheme } from "@/components/theme-provider";
import { api } from "@/lib/client/api";
import type { SessionUser } from "@/types/auth";
import { cn } from "@/lib/utils";
import { SidebarAppearanceProvider, useSidebarAppearanceOptional } from "@/components/sidebar-appearance-provider";
import { sidebarRootStyle } from "@/modules/sidebar/style";
import { DEFAULT_SIDEBAR_CONFIG, DEFAULT_SIDEBAR_DARK, DEFAULT_SIDEBAR_LIGHT } from "@/modules/sidebar/schema";

const PAGE_TITLES: Record<string, string> = {
  "/dashboard": "Dashboard",
  "/tasks": "Tasks",
  "/activity": "Activity",
  "/notifications": "Notifications",
  "/settings/profile": "Profile",
  "/settings/security": "Security",
  "/settings/chat-theme": "Chat Theme",
  "/settings/sidebar-appearance": "Sidebar Appearance",
  "/admin/users": "User Management",
  "/admin/roles": "Roles & Permissions",
  "/admin/organization": "Organization",
  "/admin/webhooks": "Webhooks",
};

function AppShellInner({
  user,
  unread,
  children,
}: {
  user: SessionUser;
  unread: number;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const { theme, toggleTheme } = useTheme();
  const [mobileOpen, setMobileOpen] = React.useState(false);
  const [query, setQuery] = React.useState("");
  const [mounted, setMounted] = React.useState(false);
  const appearance = useSidebarAppearanceOptional();
  const asideRef = React.useRef<HTMLElement>(null);
  const config = appearance?.config ?? DEFAULT_SIDEBAR_CONFIG;
  const palette = theme === "dark" ? (config.dark ?? DEFAULT_SIDEBAR_DARK) : (config.light ?? DEFAULT_SIDEBAR_LIGHT);
  const pinned = config.pinned ?? false;
  // Collapsed by default on desktop; expands only via manual toggle/pin (no hover-expand).
  const expanded = pinned;

  React.useEffect(() => { setMobileOpen(false); }, [pathname]);

  React.useEffect(() => {
    const t = requestAnimationFrame(() => setMounted(true));
    return () => cancelAnimationFrame(t);
  }, []);


  const toggleExpanded = () => {
    if (!appearance) return;
    const next = { ...config, pinned: !pinned };
    appearance.setConfig(next);
    void appearance.save(next, { silent: true }).catch(() => { appearance.setConfig(config); });
  };

  // When expanded, clicking outside the sidebar collapses it (desktop).
  React.useEffect(() => {
    if (!expanded) return;
    const onPointerDown = (event: PointerEvent) => {
      const target = event.target as HTMLElement | null;
      if (!target) return;
      if (asideRef.current?.contains(target)) return;
      // Let the dedicated toggle button handle its own click.
      if (target.closest("[data-sidebar-toggle='true']")) return;
      // Collapse (unpin) when clicking anywhere outside the sidebar.
      if (!appearance) return;
      const next = { ...config, pinned: false };
      appearance.setConfig(next);
      void appearance.save(next, { silent: true }).catch(() => { appearance.setConfig(config); });
    };
    document.addEventListener("pointerdown", onPointerDown);
    return () => document.removeEventListener("pointerdown", onPointerDown);
  }, [expanded, appearance, config]);

  const title = PAGE_TITLES[pathname] ?? (pathname.startsWith("/tasks/") ? "Task Detail" : "TaskHub");
  const isChatLayout = pathname === "/tasks" || pathname.startsWith("/tasks/");

  const onSearch = (event: React.FormEvent) => {
    event.preventDefault();
    const q = query.trim();
    router.push(q ? `/tasks?q=${encodeURIComponent(q)}` : "/tasks");
  };

  const logout = async () => {
    try { await api.post("/api/auth/logout"); }
    finally { router.replace("/login"); router.refresh(); }
  };

  const sidebarStyle = sidebarRootStyle(palette);
  // Always reserve only the compact rail space; expanded panel overlays to avoid layout shift.
  const reserved = false;

  return (
    <div className="min-h-screen bg-background">
      {/* Desktop morphing sidebar (manual toggle; no hover-expand) */}
      <aside
        ref={asideRef}
        className={cn(
          "group/sidebar fixed z-40 hidden lg:flex lg:flex-col overflow-hidden",
          "transition-[width,height,top,left,border-radius,box-shadow,transform,opacity] duration-200 ease-out motion-reduce:transition-none",
          "left-3 top-3 h-[calc(100vh-1.5rem)]",
          expanded ? "w-[224px] rounded-xl" : "w-[64px] rounded-xl",
          mounted ? "translate-x-0 opacity-100" : "-translate-x-2 opacity-0"
        )}
        style={{
          ...sidebarStyle,
          boxShadow: "0 8px 24px -16px rgba(0,0,0,0.28), 0 0 0 1px rgba(var(--sb-border), var(--sb-border-opacity))",
          willChange: "width",
        }}
      >
        <SidebarContent
          user={user}
          unread={unread}
          collapsed={!expanded}
          pinned={pinned}
          onNavigate={() => {
            if (!appearance || !pinned) return;
            const next = { ...config, pinned: false };
            appearance.setConfig(next);
            void appearance.save(next, { silent: true }).catch(() => { appearance.setConfig(config); });
          }}
          onTogglePin={toggleExpanded}
          onToggleCollapse={toggleExpanded}
        />
      </aside>

      <div className={cn("transition-[padding-left] duration-[420ms] ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none", reserved ? "lg:pl-[286px]" : "lg:pl-[112px]")}>
        <header className="sticky top-0 z-30 flex h-16 items-center gap-3 border-b bg-background/80 px-4 backdrop-blur-xl sm:px-6">
          <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
            <SheetTrigger asChild>
              <Button variant="ghost" size="icon" className="lg:hidden" aria-label="Buka menu">
                <Menu className="h-5 w-5" />
              </Button>
            </SheetTrigger>
            <SheetContent
              side="left"
              className="w-[272px] border-0 p-0 sm:rounded-r-xl"
              hideClose
              style={sidebarStyle}
            >
              <SheetTitle className="sr-only">Navigasi</SheetTitle>
              <div className="h-full" style={sidebarStyle}>
                <SidebarContent user={user} unread={unread} onNavigate={() => setMobileOpen(false)} pinned={pinned} onTogglePin={toggleExpanded} onToggleCollapse={toggleExpanded} />
              </div>
            </SheetContent>
          </Sheet>

          <div className="hidden min-w-0 items-center gap-2 lg:flex">
            <Button variant="ghost" size="icon" data-sidebar-toggle="true" onClick={toggleExpanded} aria-label={expanded ? "Ciutkan sidebar" : "Buka sidebar"} className="text-muted-foreground" title={expanded ? "Collapse sidebar" : "Expand sidebar"}>
              {expanded ? <PanelLeftClose className="h-[18px] w-[18px]" /> : <PanelLeftOpen className="h-[18px] w-[18px]" />}
            </Button>
            <p className="truncate text-[15px] font-semibold tracking-tight">{title}</p>
          </div>

          <form onSubmit={onSearch} className="relative ml-auto w-full max-w-md lg:ml-4">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Cari task, nomor transaksi..."
              className="h-9 w-full rounded-lg border border-input bg-card/70 pl-9 pr-3 text-sm shadow-sm outline-none transition-colors placeholder:text-muted-foreground focus:border-ring focus:ring-2 focus:ring-ring/30"
            />
          </form>

          <div className="ml-auto flex items-center gap-1 lg:ml-0">
            <Button
              variant="ghost"
              size="icon"
              onClick={(e) => toggleTheme(e)}
              aria-label="Ubah tema"
              className="relative overflow-hidden text-muted-foreground"
            >
              <span key={theme} className="theme-icon-enter inline-flex">
                {theme === "dark" ? <Sun className="h-[18px] w-[18px]" /> : <Moon className="h-[18px] w-[18px]" />}
              </span>
            </Button>
            <NotificationBell initialUnread={unread} />
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button className="ml-1 flex items-center gap-2 rounded-lg p-1 pr-2 transition-colors hover:bg-accent">
                  <span className="relative">
                    {user.avatarPath ? (
                      <img src={`/api/avatars/${user.id}`} alt={user.name} className="h-8 w-8 rounded-full object-cover ring-1 ring-border" />
                    ) : (
                      <span className="flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-br from-indigo-500 to-violet-600 text-xs font-semibold text-white">
                        {user.name.slice(0, 1).toUpperCase()}
                      </span>
                    )}
                    <span className="absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full border-2 border-background bg-emerald-500" />
                  </span>
                  <span className="hidden min-w-0 text-left sm:block">
                    <span className="block max-w-[140px] truncate text-[12.5px] font-medium leading-tight">{user.name}</span>
                    <span className="block max-w-[140px] truncate text-[10.5px] text-muted-foreground">{user.role.name}</span>
                  </span>
                  <ChevronsUpDown className="hidden h-3.5 w-3.5 text-muted-foreground sm:block" />
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56">
                <DropdownMenuLabel className="pb-1">
                  <p className="truncate text-[13px] font-semibold text-foreground">{user.name}</p>
                  <p className="truncate text-[11px] font-normal text-muted-foreground">{user.email}</p>
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem asChild><Link href="/settings/profile"><UserRound /> Profil saya</Link></DropdownMenuItem>
                <DropdownMenuItem asChild><Link href="/settings/chat-theme"><Palette /> Tema chat</Link></DropdownMenuItem>
                <DropdownMenuItem asChild><Link href="/settings/security"><KeyRound /> Keamanan</Link></DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={() => void logout()} className="text-destructive focus:bg-destructive/10 focus:text-destructive">
                  <LogOut /> Keluar
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </header>

        <main className={cn(isChatLayout ? "h-[calc(100vh-4rem)] w-full overflow-hidden" : "mx-auto w-full max-w-[1500px] px-4 py-6 sm:px-6 lg:px-8")}>
          {children}
        </main>
      </div>
    </div>
  );
}

export function AppShell(props: { user: SessionUser; unread: number; children: React.ReactNode }) {
  return (
    <SidebarAppearanceProvider>
      <AppShellInner {...props} />
    </SidebarAppearanceProvider>
  );
}
