import { withApi, ok, parseJson } from "@/lib/api";
import { loginSchema } from "@/modules/auth/schema";
import { login } from "@/modules/auth/service";
import { clientIp } from "@/lib/rate-limit";

export const runtime = "nodejs";

export const POST = withApi(
  async ({ req }) => {
    const input = loginSchema.parse(await parseJson(req));
    const { user } = await login(input.identifier, input.password, {
      ip: clientIp(req),
      userAgent: req.headers.get("user-agent"),
    });

    return ok({
      user: {
        id: user.id,
        name: user.name,
        username: user.username,
        email: user.email,
        role: user.role.name,
      },
    });
  },
  {
    auth: false,
    rateLimit: { limit: 10, windowMs: 60_000, key: "auth:login" },
  }
);
