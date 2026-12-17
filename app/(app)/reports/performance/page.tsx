import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth/session";
import { getUserOptions } from "@/modules/admin/users.service";
import { UserPerformanceView } from "@/components/reports/user-performance-view";

export const metadata: Metadata = { title: "Evaluasi KPI" };
export const dynamic = "force-dynamic";

type SP = Record<string, string | string[] | undefined>;
const str = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value);

export default async function PerformanceReportPage({
  searchParams,
}: {
  searchParams: Promise<SP>;
}) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (!user.permissions.includes("user.manage")) redirect("/dashboard");

  const sp = await searchParams;
  const users = await getUserOptions();
  const now = new Date();
  const currentMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
  const requestedMonth = str(sp.month);
  const requestedUser = str(sp.userId);

  const initialMonth =
    requestedMonth && /^\d{4}-(0[1-9]|1[0-2])$/.test(requestedMonth) ? requestedMonth : currentMonth;
  const initialUserId = users.some((item) => item.id === requestedUser) ? requestedUser! : user.id;

  return (
    <UserPerformanceView
      users={JSON.parse(JSON.stringify(users))}
      initialUserId={initialUserId}
      initialMonth={initialMonth}
    />
  );
}
