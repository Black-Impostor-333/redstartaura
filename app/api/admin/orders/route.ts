import { updateFulfilment } from "@/lib/server/commerce";
import { notifyOwnerOfOrder } from "@/lib/server/owner-email";
import { readState } from "@/lib/server/persist";
import { fromError, json } from "@/lib/server/http";
import { requireAdmin } from "@/lib/server/session";
import { fulfilmentSchema } from "@/lib/validators";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function PATCH(request: Request) {
  try {
    await requireAdmin(request);
    const input = fulfilmentSchema.parse(await request.json());
    if (input.action === "notify") {
      const state = await readState();
      const current = state.orders.find((entry) => entry.id === input.id);
      if (!current) return json({ error: "Order not found." }, 404);
      const result = await notifyOwnerOfOrder(current, { force: true });
      if (!result.sent) return json({ error: result.reason || "The order email could not be sent." }, 502);
      return json({ order: current, notified: true });
    }
    const order = await updateFulfilment(input.id, input.fulfilmentStatus, input.action === "book");
    return json({ order });
  } catch (error) {
    return fromError(error);
  }
}
