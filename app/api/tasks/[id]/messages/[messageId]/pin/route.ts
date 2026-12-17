import { ensureAuth, ok, withApi } from "@/lib/api";
import { togglePinMessage } from "@/modules/chat/service";

export const runtime = "nodejs";

export const POST = withApi<{ id: string; messageId: string }>(
  async ({ user, params }) => {
    const message = await togglePinMessage(ensureAuth(user), params.id, params.messageId);
    return ok(message);
  }
);
