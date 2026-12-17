import { created, ensureAuth, getPagination, ok, parseJson, withApi } from "@/lib/api";
import { createTask } from "@/modules/tasks/service";
import { listTasks } from "@/modules/tasks/service";
import { createTaskSchema, taskQuerySchema } from "@/modules/tasks/schema";

export const runtime = "nodejs";

export const GET = withApi(async ({ req, user }) => {
  const actor = ensureAuth(user);
  const params = Object.fromEntries(req.nextUrl.searchParams.entries());
  const query = taskQuerySchema.parse(params);
  const pagination = getPagination(req.nextUrl.searchParams);
  const result = await listTasks(actor, { ...query, ...pagination });
  return ok(result);
});

export const POST = withApi(async ({ req, user }) => {
  const actor = ensureAuth(user);
  const input = createTaskSchema.parse(await parseJson(req));
  const task = await createTask(actor, input);
  return created(task);
});
