import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth/session";
import { unreadNotificationCount } from "@/modules/notifications/service";
import { AppShell } from "@/components/layout/app-shell";
import { SocketProvider } from "@/hooks/use-socket";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const unread = await unreadNotificationCount(user.id);

  return (
    <SocketProvider>
      <AppShell user={user} unread={unread}>
        {children}
      </AppShell>
    </SocketProvider>
  );
}
