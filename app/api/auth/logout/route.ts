import { withApi, ok } from "@/lib/api";
import { logout } from "@/modules/auth/service";

export const runtime = "nodejs";

export const POST = withApi(
  async () => {
    await logout();
    return ok({ loggedOut: true });
  },
  { auth: false }
);
