import { ok, parseJson, withApi } from "@/lib/api";
import { createPosition, listPositions } from "@/modules/admin/orgs.service";
import { positionSchema } from "@/modules/admin/schema";

export const runtime = "nodejs";

export const GET = withApi(async () => ok(await listPositions()), {
  permission: "department.manage",
});

export const POST = withApi(
  async ({ req }) => {
    const input = positionSchema.parse(await parseJson(req));
    return ok(await createPosition(input));
  },
  { permission: "department.manage" }
);
