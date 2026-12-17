"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Menu, Moon, Search, Sun, LogOut, UserRound, KeyRound, Palette, ChevronsUpDown, PanelLeftClose, PanelLeftOpen } from "lucide-react";
import { Logo } from "./logo";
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

const PAGE_TITLES: Record<string, string> = {
  "/dashboard": "Dashboard",
  "/tasks": "Tasks",
  "/activity": "Activity",
  "/notifications": "Notifications",
  "/settings/profile": "Profile",
  "/settings/security": "Security",
  "/settings/chat-theme": "Chat Theme",
  "/admin/users": "User Management",
  "/admin/roles": "Roles & Permissions",
  "/admin/organization": "Organization",
  "/admin/webhooks": "Webhooks",
};

export function AppShell({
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
  const [sidebarCollapsed, setSidebarCollapsed] = React.useState(false);

  React.useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  React.useEffect(() => {
    try {
      const v = localStorage.getItem("taskhub:sidebar-collapsed");
      if (v === "1") setSidebarCollapsed(true);
    } catch {}
  }, []);

  const toggleSidebar = () => {
    setSidebarCollapsed((v) => {
      const next = !v;
      try { localStorage.setItem("taskhub:sidebar-collapsed", next ? "1" : "0"); } catch {}
      return next;
    });
  };

  const title =
    PAGE_TITLES[pathname] ??
    (pathname.startsWith("/tasks/") ? "Task Detail" : "TaskHub");

  // WhatsApp-web style: full-bleed for task chat pages.
  const isChatLayout = pathname === "/tasks" || pathname.startsWith("/tasks/");

  const onSearch = (event: React.FormEvent) => {
    event.preventDefault();
    const q = query.trim();
    router.push(q ? `/tasks?q=${encodeURIComponent(q)}` : "/tasks");
  };

  const logout = async () => {
    try {
      await api.post("/api/auth/logout");
    } finally {
      router.replace("/login");
      router.refresh();
    }
  };

  return (
    <div className="min-h-screen bg-background">
      <aside className={cn("fixed inset-y-0 left-0 z-40 hidden border-r border-white/5 transition-[width] duration-200 lg:block", sidebarCollapsed ? "w-[72px]" : "w-64")}>
        <SidebarContent user={user} unread={unread} collapsed={sidebarCollapsed} onToggleCollapse={toggleSidebar} />
      </aside>

      <div className={cn("transition-[padding-left] duration-200", sidebarCollapsed ? "lg:pl-[72px]" : "lg:pl-64")}>
        <header className="sticky top-0 z-30 flex h-16 items-center gap-3 border-b bg-background/80 px-4 backdrop-blur-xl sm:px-6">
          <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
            <SheetTrigger asChild>
              <Button variant="ghost" size="icon" className="lg:hidden" aria-label="Buka menu">
                <Menu className="h-5 w-5" />
              </Button>
            </SheetTrigger>
            <SheetContent side="left" className="w-[280px] border-0 bg-sidebar p-0" hideClose>
              <SheetTitle className="sr-only">Navigasi</SheetTitle>
              <SidebarContent user={user} unread={unread} onNavigate={() => setMobileOpen(false)} />
            </SheetContent>
          </Sheet>

          <div className="hidden min-w-0 items-center gap-2 lg:flex">
            <Button variant="ghost" size="icon" onClick={toggleSidebar} aria-label={sidebarCollapsed ? "Buka sidebar" : "Tutup sidebar"} className="text-muted-foreground">
              {sidebarCollapsed ? <PanelLeftOpen className="h-[18px] w-[18px]" /> : <PanelLeftClose className="h-[18px] w-[18px]" />}
            </Button>
            <p className="truncate text-[15px] font-semibold tracking-tight">{title}</p>
          </div>

          <form onSubmit={onSearch} className="relative ml-auto w-full max-w-md lg:ml-4">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Cari task, nomor transaksi…"
              className="h-9 w-full rounded-lg border border-input bg-card/70 pl-9 pr-3 text-sm shadow-sm outline-none transition-colors placeholder:text-muted-foreground focus:border-ring focus:ring-2 focus:ring-ring/30"
            />
          </form>

          <div className="ml-auto flex items-center gap-1 lg:ml-0">
            <Button
              variant="ghost"
              size="icon"
              onClick={toggleTheme}
              aria-label="Ubah tema"
              className="text-muted-foreground"
            >
              {theme === "dark" ? <Sun className="h-[18px] w-[18px]" /> : <Moon className="h-[18px] w-[18px]" />}
            </Button>
            <NotificationBell initialUnread={unread} />
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button className="ml-1 flex items-center gap-2 rounded-lg p-1 pr-2 transition-colors hover:bg-accent">
                  <span className="relative">
                    {user.avatarPath ? (
                      <img
                        src={`/api/avatars/${user.id}`}
                        alt={user.name}
                        className="h-8 w-8 rounded-full object-cover ring-1 ring-border"
                      />
                    ) : (
                      <span className="flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-br from-indigo-500 to-violet-600 text-xs font-semibold text-white">
                        {user.name.slice(0, 1).toUpperCase()}
                      </span>
                    )}
                    <span className="absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full border-2 border-background bg-emerald-500" />
                  </span>
                  <span className="hidden min-w-0 text-left sm:block">
                    <span className="block max-w-[140px] truncate text-[12.5px] font-medium leading-tight">
                      {user.name}
                    </span>
                    <span className="block max-w-[140px] truncate text-[10.5px] text-muted-foreground">
                      {user.role.name}
                    </span>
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
                <DropdownMenuItem asChild>
                  <Link href="/settings/profile">
                    <UserRound /> Profil saya
                  </Link>
                </DropdownMenuItem>
                <DropdownMenuItem asChild>
                  <Link href="/settings/chat-theme">
                    <Palette /> Tema chat
                  </Link>
                </DropdownMenuItem>
                <DropdownMenuItem asChild>
                  <Link href="/settings/security">
                    <KeyRound /> Keamanan
                  </Link>
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  onClick={() => void logout()}
                  className="text-destructive focus:bg-destructive/10 focus:text-destructive"
                >
                  <LogOut /> Keluar
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </header>

        <main
          className={cn(
            isChatLayout
              ? "h-[calc(100vh-4rem)] w-full overflow-hidden"
              : "mx-auto w-full max-w-[1500px] px-4 py-6 sm:px-6 lg:px-8"
          )}
        >
          {children}
        </main>
      </div>
    </div>
  );
}
