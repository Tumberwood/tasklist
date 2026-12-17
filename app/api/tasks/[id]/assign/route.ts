import { ensureAuth, ok, parseJson, withApi } from "@/lib/api";
import { assignTask } from "@/modules/tasks/service";
import { assignTaskSchema } from "@/modules/tasks/schema";

export const runtime = "nodejs";

export const POST = withApi<{ id: string }>(async ({ req, user, params }) => {
  const input = assignTaskSchema.parse(await parseJson(req));
  const task = await assignTask(ensureAuth(user), params.id, input.assigneeId, input.note);
  return ok(task);
});
