import { withApi, ok } from "@/lib/api";
import { requireUser } from "@/lib/auth/guard";
import { listSessions } from "@/modules/auth/service";

export const runtime = "nodejs";

export const GET = withApi(async () => {
  const user = await requireUser();
  const sessions = await listSessions(user.id, user.sessionId);
  return ok({ sessions });
});
