import { ensureAuth, ok, parseJson, withApi } from "@/lib/api";
import { themeSaveSchema } from "@/modules/chat/schema";
import { getThemes, resetTheme, saveTheme } from "@/modules/chat/theme.service";

export const runtime = "nodejs";

export const GET = withApi(async ({ req, user }) => {
  const actor = ensureAuth(user);
  const taskId = req.nextUrl.searchParams.get("taskId");
  const themes = await getThemes(actor, taskId);
  return ok(themes);
});

export const PUT = withApi(async ({ req, user }) => {
  const actor = ensureAuth(user);
  const input = themeSaveSchema.parse(await parseJson(req));
  const theme = await saveTheme(actor, input);
  return ok(theme);
});

export const DELETE = withApi(async ({ req, user }) => {
  const actor = ensureAuth(user);
  const taskId = req.nextUrl.searchParams.get("taskId");
  const result = await resetTheme(actor, taskId);
  return ok(result);
});
