import { ensureAuth, ok, parseJson, withApi } from "@/lib/api";
import { setUserPassword } from "@/modules/admin/users.service";
import { adminResetPasswordSchema } from "@/modules/admin/schema";

export const runtime = "nodejs";

export const POST = withApi<{ id: string }>(
  async ({ req, user, params }) => {
    const input = adminResetPasswordSchema.parse(await parseJson(req));
    const result = await setUserPassword(ensureAuth(user), params.id, input.newPassword);
    return ok(result);
  },
  { permission: "user.manage" }
);
