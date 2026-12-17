import { ensureAuth, ok, withApi } from "@/lib/api";
import { getDashboardData } from "@/modules/dashboard/service";

export const runtime = "nodejs";

export const GET = withApi(async ({ user }) => {
  const actor = ensureAuth(user);
  return ok(await getDashboardData(actor));
});
