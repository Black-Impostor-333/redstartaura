import { updateFulfilment } from "@/lib/server/commerce";
import { fromError, json } from "@/lib/server/http";
import { requireAdmin } from "@/lib/server/session";
import { fulfilmentSchema } from "@/lib/validators";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function PATCH(request: Request) {
  try {
    await requireAdmin(request);
    const input = fulfilmentSchema.parse(await request.json());
    const order = await updateFulfilment(input.id, input.fulfilmentStatus, input.action === "book");
    return json({ order });
  } catch (error) {
    return fromError(error);
  }
}
