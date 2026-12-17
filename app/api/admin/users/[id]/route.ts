import { ensureAuth, ok, parseJson, withApi } from "@/lib/api";
import { deactivateUser, updateUser } from "@/modules/admin/users.service";
import { updateUserSchema } from "@/modules/admin/schema";

export const runtime = "nodejs";

export const PATCH = withApi<{ id: string }>(
  async ({ req, user, params }) => {
    const input = updateUserSchema.parse(await parseJson(req));
    const updated = await updateUser(ensureAuth(user), params.id, input);
    return ok(updated);
  },
  { permission: "user.manage" }
);

export const DELETE = withApi<{ id: string }>(
  async ({ user, params }) => {
    const result = await deactivateUser(ensureAuth(user), params.id);
    return ok(result);
  },
  { permission: "user.manage" }
);
