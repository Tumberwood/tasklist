import { ok, parseJson, withApi } from "@/lib/api";
import { deletePosition, updatePosition } from "@/modules/admin/orgs.service";
import { positionSchema } from "@/modules/admin/schema";

export const runtime = "nodejs";

export const PATCH = withApi<{ id: string }>(
  async ({ req, params }) => {
    const input = positionSchema.partial().parse(await parseJson(req));
    return ok(await updatePosition(params.id, input));
  },
  { permission: "department.manage" }
);

export const DELETE = withApi<{ id: string }>(
  async ({ params }) => ok(await deletePosition(params.id)),
  { permission: "department.manage" }
);
