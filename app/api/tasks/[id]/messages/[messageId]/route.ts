import { ensureAuth, ok, parseJson, withApi } from "@/lib/api";
import { deleteMessage, editMessage } from "@/modules/chat/service";
import { editMessageSchema } from "@/modules/chat/schema";

export const runtime = "nodejs";

export const PATCH = withApi<{ id: string; messageId: string }>(
  async ({ req, user, params }) => {
    const input = editMessageSchema.parse(await parseJson(req));
    const message = await editMessage(ensureAuth(user), params.id, params.messageId, input.body);
    return ok(message);
  }
);

export const DELETE = withApi<{ id: string; messageId: string }>(
  async ({ user, params }) => {
    const message = await deleteMessage(ensureAuth(user), params.id, params.messageId);
    return ok(message);
  }
);
