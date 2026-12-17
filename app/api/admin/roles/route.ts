import { ok, parseJson, withApi } from "@/lib/api";
import { createRole, listRoles } from "@/modules/admin/roles.service";
import { roleSchema } from "@/modules/admin/schema";

export const runtime = "nodejs";

export const GET = withApi(async () => ok(await listRoles()), { permission: "role.manage" });

export const POST = withApi(
  async ({ req }) => {
    const input = roleSchema.parse(await parseJson(req));
    return ok(await createRole(input));
  },
  { permission: "role.manage" }
);
