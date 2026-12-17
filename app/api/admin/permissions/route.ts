import { ok, withApi } from "@/lib/api";
import { listPermissions } from "@/modules/admin/roles.service";

export const runtime = "nodejs";

export const GET = withApi(async () => ok(await listPermissions()), {
  permission: "role.manage",
});
