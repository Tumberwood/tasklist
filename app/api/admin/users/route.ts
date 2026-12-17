import { ensureAuth, ok, parseJson, withApi } from "@/lib/api";
import { listUsers, createUser } from "@/modules/admin/users.service";
import { createUserSchema, userQuerySchema } from "@/modules/admin/schema";

export const runtime = "nodejs";

export const GET = withApi(
  async ({ req, user }) => {
    ensureAuth(user);
    const query = userQuerySchema.parse(Object.fromEntries(req.nextUrl.searchParams));
    return ok(await listUsers(query));
  },
  { permission: "user.manage" }
);

export const POST = withApi(
  async ({ req, user }) => {
    const actor = ensureAuth(user);
    const input = createUserSchema.parse(await parseJson(req));
    void actor;
    const created = await createUser(input);
    return ok(created);
  },
  { permission: "user.manage" }
);
