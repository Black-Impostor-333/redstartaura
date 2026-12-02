import { trackOrder } from "@/lib/server/commerce";
import { fromError, json } from "@/lib/server/http";
import { clientKey, rateLimit } from "@/lib/server/rate";
import { normalizePhone } from "@/lib/india";
import { trackSchema } from "@/lib/validators";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function POST(request: Request) {
  try {
    rateLimit(clientKey(request, "track"), 30, 60 * 60 * 1000);
    const input = trackSchema.parse(await request.json());
    const order = await trackOrder(input.orderId, input.email ?? "", input.phone ? normalizePhone(input.phone) : "");
    return json({ order });
  } catch (error) {
    return fromError(error);
  }
}
