import { createHmac, timingSafeEqual } from "crypto";
import { confirmPaymentLinkWebhook } from "@/lib/server/commerce";
import { ShopError } from "@/lib/server/errors";
import { fromError, json } from "@/lib/server/http";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

function signaturesMatch(expected: string, given: string) {
  const left = Buffer.from(expected);
  const right = Buffer.from(given);
  return left.length === right.length && timingSafeEqual(left, right);
}

export async function POST(request: Request) {
  try {
    const raw = await request.text();
    const secret = process.env.RAZORPAY_WEBHOOK_SECRET;
    if (secret) {
      const given = request.headers.get("x-razorpay-signature") ?? "";
      const expected = createHmac("sha256", secret).update(raw).digest("hex");
      if (!signaturesMatch(expected, given)) return json({ error: "Invalid signature." }, 400);
    }
    const event = JSON.parse(raw) as {
      event?: string;
      payload?: { payment_link?: { entity?: { id?: string } } };
    };
    if (event.event !== "payment_link.paid") return json({ ok: true });
    const linkId = event.payload?.payment_link?.entity?.id;
    if (!linkId) throw new ShopError("Payment link id was missing.", 400);
    await confirmPaymentLinkWebhook(linkId);
    return json({ ok: true });
  } catch (error) {
    return fromError(error);
  }
}
