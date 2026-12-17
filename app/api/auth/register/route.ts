import { withApi, ok, parseJson } from "@/lib/api";
import { registerSchema } from "@/modules/auth/schema";
import { register, login } from "@/modules/auth/service";
import { clientIp } from "@/lib/rate-limit";

export const runtime = "nodejs";

export const POST = withApi(
  async ({ req }) => {
    const input = registerSchema.parse(await parseJson(req));
    const user = await register(input);
    await login(input.email, input.password, {
      ip: clientIp(req),
      userAgent: req.headers.get("user-agent"),
    });
    return ok({ id: user.id, username: user.username, name: user.name });
  },
  {
    auth: false,
    rateLimit: { limit: 5, windowMs: 60_000, key: "auth:register" },
  }
);
