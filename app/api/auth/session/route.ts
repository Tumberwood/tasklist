import { withApi, ok } from "@/lib/api";
import { getCurrentUser } from "@/lib/auth/session";

export const runtime = "nodejs";

export const GET = withApi(
  async () => {
    const user = await getCurrentUser();
    return ok({ user });
  },
  { auth: false }
);
