import { ensureAuth, ok, parseJson, withApi } from "@/lib/api";
import { toggleReaction } from "@/modules/chat/service";
import { reactionSchema } from "@/modules/chat/schema";

export const runtime = "nodejs";

export const POST = withApi<{ id: string; messageId: string }>(
  async ({ req, user, params }) => {
    const input = reactionSchema.parse(await parseJson(req));
    const message = await toggleReaction(
      ensureAuth(user),
      params.id,
      params.messageId,
      input.emoji
    );
    return ok(message);
  }
);
