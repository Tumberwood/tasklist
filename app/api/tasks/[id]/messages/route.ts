import { ensureAuth, ok, parseJson, withApi } from "@/lib/api";
import { listMessages, sendMessage } from "@/modules/chat/service";

export const runtime = "nodejs";

export const GET = withApi<{ id: string }>(async ({ req, user, params }) => {
  const actor = ensureAuth(user);
  const before = req.nextUrl.searchParams.get("before") || undefined;
  const q = req.nextUrl.searchParams.get("q") || undefined;
  const pinned = req.nextUrl.searchParams.get("pinned") === "true";
  const limit = Number(req.nextUrl.searchParams.get("limit") || 40);

  const result = await listMessages(actor, params.id, { before, q, pinned, limit });
  return ok(result);
});

export const POST = withApi<{ id: string }>(async ({ req, user, params }) => {
  const actor = ensureAuth(user);
  const message = await sendMessage(actor, params.id, await parseJson(req));
  return ok(message);
});
