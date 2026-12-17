import { withApi, ok, parseJson } from "@/lib/api";
import { resetPasswordSchema } from "@/modules/auth/schema";
import { resetPassword } from "@/modules/auth/service";
import { clientIp } from "@/lib/rate-limit";

export const runtime = "nodejs";

export const POST = withApi(
  async ({ req }) => {
    const input = resetPasswordSchema.parse(await parseJson(req));
    await resetPassword(input.token, input.password);
    return ok({
      message: "Password berhasil diubah. Silakan masuk dengan password baru.",
    });
  },
  {
    auth: false,
    rateLimit: { limit: 10, windowMs: 60_000, key: "auth:reset" },
  }
);
