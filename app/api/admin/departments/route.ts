import { ok, parseJson, withApi } from "@/lib/api";
import { createDepartment, listDepartments } from "@/modules/admin/orgs.service";
import { departmentSchema } from "@/modules/admin/schema";

export const runtime = "nodejs";

export const GET = withApi(async ({ user }) => {
  return ok({ departments: await listDepartments(), actorId: user?.id });
}, { permission: "department.manage" });

export const POST = withApi(
  async ({ req }) => {
    const input = departmentSchema.parse(await parseJson(req));
    return ok(await createDepartment(input));
  },
  { permission: "department.manage" }
);
