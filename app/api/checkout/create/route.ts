import { createCheckout } from "@/lib/server/commerce";
import { fromError, json } from "@/lib/server/http";
import { clientKey, rateLimit } from "@/lib/server/rate";
import { currentUser } from "@/lib/server/session";
import { checkoutSchema } from "@/lib/validators";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function POST(request: Request) {
  try {
    rateLimit(clientKey(request, "checkout"), 20, 60 * 60 * 1000);
    const input = checkoutSchema.parse(await request.json());
    const user = await currentUser(request);
    return json(
      await createCheckout({
        items: input.items,
        address: input.address,
        discountCode: input.discountCode,
        userId: user?.id,
      }),
    );
  } catch (error) {
    return fromError(error);
  }
}
