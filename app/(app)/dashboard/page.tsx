import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth/session";
import { getDashboardData } from "@/modules/dashboard/service";
import { DashboardContent } from "@/components/dashboard/dashboard-content";
import type { DashboardData } from "@/lib/client/types";

export const metadata: Metadata = { title: "Dashboard" };
export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  const data = await getDashboardData(user);
  const serialized = JSON.parse(JSON.stringify(data)) as DashboardData;
  return <DashboardContent data={serialized} user={user} />;
}
