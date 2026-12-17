import { ensureAuth, getPagination, ok, withApi } from "@/lib/api";
import { getActivityFeed } from "@/modules/dashboard/service";

export const runtime = "nodejs";

export const GET = withApi<{ id: string }>(async ({ req, user, params }) => {
  const actor = ensureAuth(user);
  const pagination = getPagination(req.nextUrl.searchParams);
  const action = req.nextUrl.searchParams.get("action") || undefined;
  const result = await getActivityFeed(actor, {
    taskId: params.id,
    action,
    page: pagination.page,
    pageSize: pagination.pageSize,
  });
  return ok(result);
});
