import { saveOrderReview } from "@/lib/server/commerce";
import { fromError, json } from "@/lib/server/http";
import { clientKey, rateLimit } from "@/lib/server/rate";
import { orderReviewSchema } from "@/lib/validators";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function POST(request: Request) {
  try {
    rateLimit(clientKey(request, "order-review"), 12, 60 * 60 * 1000);
    const input = orderReviewSchema.parse(await request.json());
    const order = await saveOrderReview(input);
    return json({ ok: true, order });
  } catch (error) {
    return fromError(error);
  }
}
