import { ensureAuth, ok, withApi } from "@/lib/api";
import { getUserPerformance } from "@/modules/reports/service";
import { userPerformanceQuerySchema } from "@/modules/reports/schema";

export const runtime = "nodejs";

export const GET = withApi(
  async ({ req, user }) => {
    const actor = ensureAuth(user);
    const query = userPerformanceQuerySchema.parse(
      Object.fromEntries(req.nextUrl.searchParams)
    );
    return ok(await getUserPerformance(actor, query));
  },
  { permission: "user.manage" }
);
