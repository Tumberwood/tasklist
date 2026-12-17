import { ok, parseJson, withApi } from "@/lib/api";
import { deleteRole, updateRole } from "@/modules/admin/roles.service";
import { roleSchema } from "@/modules/admin/schema";

export const runtime = "nodejs";

export const PATCH = withApi<{ id: string }>(
  async ({ req, params }) => {
    const input = roleSchema.partial().parse(await parseJson(req));
    return ok(await updateRole(params.id, input));
  },
  { permission: "role.manage" }
);

export const DELETE = withApi<{ id: string }>(
  async ({ params }) => ok(await deleteRole(params.id)),
  { permission: "role.manage" }
);
