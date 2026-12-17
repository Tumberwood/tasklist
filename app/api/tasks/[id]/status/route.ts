import { ensureAuth, ok, parseJson, withApi } from "@/lib/api";
import { changeTaskStatus } from "@/modules/tasks/service";
import { changeStatusSchema } from "@/modules/tasks/schema";

export const runtime = "nodejs";

export const POST = withApi<{ id: string }>(async ({ req, user, params }) => {
  const input = changeStatusSchema.parse(await parseJson(req));
  const task = await changeTaskStatus(ensureAuth(user), params.id, input.status, input.note);
  return ok(task);
});
