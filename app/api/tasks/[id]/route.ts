import { ensureAuth, ok, parseJson, withApi } from "@/lib/api";
import { deleteTask, getTaskDetail, updateTask } from "@/modules/tasks/service";
import { updateTaskSchema } from "@/modules/tasks/schema";

export const runtime = "nodejs";

export const GET = withApi<{ id: string }>(async ({ user, params }) => {
  const task = await getTaskDetail(ensureAuth(user), params.id);
  return ok(task);
});

export const PATCH = withApi<{ id: string }>(async ({ req, user, params }) => {
  const input = updateTaskSchema.parse(await parseJson(req));
  const task = await updateTask(ensureAuth(user), params.id, input);
  return ok(task);
});

export const DELETE = withApi<{ id: string }>(async ({ user, params }) => {
  const result = await deleteTask(ensureAuth(user), params.id);
  return ok(result);
});
