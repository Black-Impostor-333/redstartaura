import { z } from "zod";
import { confirmPaymentLink } from "@/lib/server/commerce";
import { fromError, json } from "@/lib/server/http";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const schema = z.object({
  orderId: z.string().trim().max(80).optional().default(""),
  razorpay_payment_id: z.string().trim().min(1).max(80),
  razorpay_payment_link_id: z.string().trim().min(1).max(80),
  razorpay_payment_link_reference_id: z.string().trim().min(1).max(80),
  razorpay_payment_link_status: z.string().trim().min(1).max(40),
  razorpay_signature: z.string().trim().min(1).max(200),
});

export async function POST(request: Request) {
  try {
    const input = schema.parse(await request.json());
    const result = await confirmPaymentLink({
      orderId: input.orderId || undefined,
      paymentId: input.razorpay_payment_id,
      paymentLinkId: input.razorpay_payment_link_id,
      referenceId: input.razorpay_payment_link_reference_id,
      status: input.razorpay_payment_link_status,
      signature: input.razorpay_signature,
    });
    return json(result);
  } catch (error) {
    return fromError(error);
  }
}
