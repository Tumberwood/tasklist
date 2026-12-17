import { ok, parseJson, withApi } from "@/lib/api";
import { createCategory, listCategories } from "@/modules/admin/orgs.service";
import { categorySchema } from "@/modules/admin/schema";

export const runtime = "nodejs";

export const GET = withApi(async () => ok(await listCategories()));

export const POST = withApi(
  async ({ req }) => {
    const input = categorySchema.parse(await parseJson(req));
    return ok(await createCategory(input));
  },
  { permission: "department.manage" }
);
