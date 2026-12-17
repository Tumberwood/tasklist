import { ensureAuth, ok, parseJson, withApi } from "@/lib/api";
import { addCollaborator, removeCollaborator } from "@/modules/tasks/service";
import { collaboratorSchema } from "@/modules/tasks/schema";

export const runtime = "nodejs";

export const POST = withApi<{ id: string }>(async ({ req, user, params }) => {
  const input = collaboratorSchema.parse(await parseJson(req));
  const task = await addCollaborator(ensureAuth(user), params.id, input.userId);
  return ok(task);
});

export const DELETE = withApi<{ id: string }>(async ({ req, user, params }) => {
  const userId = req.nextUrl.searchParams.get("userId");
  if (!userId) return ok({ error: "userId wajib" });
  const task = await removeCollaborator(ensureAuth(user), params.id, userId);
  return ok(task);
});
