import { ensureAuth, ok, parseJson, withApi } from "@/lib/api";
import { markMessagesRead } from "@/modules/chat/service";
import { readSchema } from "@/modules/chat/schema";

export const runtime = "nodejs";

export const POST = withApi<{ id: string }>(async ({ req, user, params }) => {
  const input = readSchema.parse(await parseJson(req).catch(() => ({})));
  const result = await markMessagesRead(ensureAuth(user), params.id, input.lastMessageId);
  return ok(result);
});
