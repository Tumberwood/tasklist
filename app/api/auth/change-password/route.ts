import { withApi, ok, parseJson } from "@/lib/api";
import { requireUser } from "@/lib/auth/guard";
import { changePasswordSchema } from "@/modules/auth/schema";
import { changePassword } from "@/modules/auth/service";
import { clientIp } from "@/lib/rate-limit";

export const runtime = "nodejs";

export const POST = withApi(
  async ({ req }) => {
    const user = await requireUser();
    const input = changePasswordSchema.parse(await parseJson(req));
    await changePassword(user, input.currentPassword, input.newPassword);
    return ok({ message: "Password berhasil diubah." });
  },
  { rateLimit: { limit: 5, windowMs: 60_000, key: "auth:change" } }
);
