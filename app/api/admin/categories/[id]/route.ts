import { ok, parseJson, withApi } from "@/lib/api";
import { deleteCategory, updateCategory } from "@/modules/admin/orgs.service";
import { categorySchema } from "@/modules/admin/schema";

export const runtime = "nodejs";

export const PATCH = withApi<{ id: string }>(
  async ({ req, params }) => {
    const input = categorySchema.partial().parse(await parseJson(req));
    return ok(await updateCategory(params.id, input));
  },
  { permission: "department.manage" }
);

export const DELETE = withApi<{ id: string }>(
  async ({ params }) => ok(await deleteCategory(params.id)),
  { permission: "department.manage" }
);
