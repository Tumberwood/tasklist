import { withApi, ok, parseJson } from "@/lib/api";
import { requireUser } from "@/lib/auth/guard";
import { profileSchema } from "@/modules/auth/schema";
import { updateOwnProfile } from "@/modules/admin/users.service";

export const runtime = "nodejs";

export const PATCH = withApi(async ({ req }) => {
  const user = await requireUser();
  const input = profileSchema.parse(await parseJson(req));
  const updated = await updateOwnProfile(user.id, input);
  return ok({ user: updated });
});
