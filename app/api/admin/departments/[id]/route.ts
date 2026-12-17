import { ok, parseJson, withApi } from "@/lib/api";
import { deleteDepartment, updateDepartment } from "@/modules/admin/orgs.service";
import { departmentSchema } from "@/modules/admin/schema";

export const runtime = "nodejs";

export const PATCH = withApi<{ id: string }>(
  async ({ req, params }) => {
    const input = departmentSchema.partial().parse(await parseJson(req));
    return ok(await updateDepartment(params.id, input));
  },
  { permission: "department.manage" }
);

export const DELETE = withApi<{ id: string }>(
  async ({ params }) => ok(await deleteDepartment(params.id)),
  { permission: "department.manage" }
);
