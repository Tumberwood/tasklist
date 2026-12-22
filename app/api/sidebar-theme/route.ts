import { ensureAuth, ok, parseJson, withApi } from "@/lib/api";
import { sidebarThemeSaveSchema } from "@/modules/sidebar/schema";
import { getSidebarTheme, resetSidebarTheme, saveSidebarTheme } from "@/modules/sidebar/theme.service";

export const runtime = "nodejs";

export const GET = withApi(async ({ user }) => {
  const actor = ensureAuth(user);
  const data = await getSidebarTheme(actor);
  return ok(data);
});

export const PUT = withApi(async ({ req, user }) => {
  const actor = ensureAuth(user);
  const input = sidebarThemeSaveSchema.parse(await parseJson(req));
  const theme = await saveSidebarTheme(actor, input);
  return ok(theme);
});

export const DELETE = withApi(async ({ user }) => {
  const actor = ensureAuth(user);
  const result = await resetSidebarTheme(actor);
  return ok(result);
});
