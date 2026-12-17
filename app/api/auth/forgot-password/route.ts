import { withApi, ok, parseJson } from "@/lib/api";
import { forgotPasswordSchema } from "@/modules/auth/schema";
import { requestPasswordReset } from "@/modules/auth/service";
import { clientIp } from "@/lib/rate-limit";
import { logger } from "@/lib/logger";

export const runtime = "nodejs";

export const POST = withApi(
  async ({ req }) => {
    const { email } = forgotPasswordSchema.parse(await parseJson(req));
    const result = await requestPasswordReset(email);

    if (result.token && result.user) {
      const base = process.env.APP_URL || req.nextUrl.origin;
      const resetUrl = `${base}/reset-password?token=${encodeURIComponent(result.token)}`;
      // In production wire this URL into your mail provider. It is never exposed
      // to the response outside development.
      logger.info("auth", `Password reset requested for ${email}: ${resetUrl}`);

      return ok({
        message: "Jika email terdaftar, tautan reset password telah dibuat.",
        ...(process.env.NODE_ENV !== "production" ? { devResetUrl: resetUrl } : {}),
      });
    }

    return ok({ message: "Jika email terdaftar, tautan reset password telah dibuat." });
  },
  {
    auth: false,
    rateLimit: { limit: 5, windowMs: 60_000, key: "auth:forgot" },
  }
);
