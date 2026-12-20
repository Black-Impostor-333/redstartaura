import { matchPaidPurchase, saveMessage } from "@/lib/server/commerce";
import { fromError, json } from "@/lib/server/http";
import { readState } from "@/lib/server/persist";
import { clientKey, rateLimit } from "@/lib/server/rate";
import { currentUser } from "@/lib/server/session";
import { feedbackSchema } from "@/lib/validators";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function POST(request: Request) {
  try {
    rateLimit(clientKey(request, "feedback"), 8, 60 * 60 * 1000);
    const input = feedbackSchema.parse(await request.json());
    if (input.company) return json({ ok: true, fromBuyer: false });
    const user = await currentUser(request);
    let purchase = null;
    try {
      const state = await readState();
      purchase = matchPaidPurchase(state.orders, {
        email: input.email,
        phone: input.phone,
        orderId: input.orderId,
        userId: user?.id,
      });
    } catch (error) {
      console.error("Could not check whether this feedback is from a buyer.", error instanceof Error ? error.message : error);
    }
    await saveMessage({
      name: input.name,
      email: input.email,
      phone: input.phone ?? "",
      message: input.message,
      kind: "feedback",
      fragrance: input.fragrance,
      fromBuyer: Boolean(purchase),
      orderId: purchase?.id,
    });
    return json({ ok: true, fromBuyer: Boolean(purchase) });
  } catch (error) {
    return fromError(error);
  }
}
