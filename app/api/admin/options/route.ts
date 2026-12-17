import { ok, withApi } from "@/lib/api";
import { getOrgOptions } from "@/modules/admin/orgs.service";
import { getUserOptions } from "@/modules/admin/users.service";

export const runtime = "nodejs";

export const GET = withApi(async () => {
  const [org, users] = await Promise.all([getOrgOptions(), getUserOptions()]);
  return ok({ ...org, users });
});
