import { z } from "zod";
import { verifyCheckout } from "@/lib/server/commerce";
import { fromError, json } from "@/lib/server/http";
import { currentUser } from "@/lib/server/session";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const schema = z.object({
  checkoutId: z.string().min(4).max(80),
  mock: z.boolean().optional(),
  razorpay_order_id: z.string().optional(),
  razorpay_payment_id: z.string().optional(),
  razorpay_signature: z.string().optional(),
});

export async function POST(request: Request) {
  try {
    const input = schema.parse(await request.json());
    const user = await currentUser(request);
    const order = await verifyCheckout({
      checkoutId: input.checkoutId,
      mock: input.mock,
      razorpayOrderId: input.razorpay_order_id,
      razorpayPaymentId: input.razorpay_payment_id,
      razorpaySignature: input.razorpay_signature,
      userId: user?.id,
    });
    return json({ order });
  } catch (error) {
    return fromError(error);
  }
}
