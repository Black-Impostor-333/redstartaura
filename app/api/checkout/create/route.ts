import { createCheckout, fillProfileFromCheckout } from "@/lib/server/commerce";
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
    const checkout = await createCheckout({
      items: input.items,
      address: input.address,
      discountCode: input.discountCode,
      shippingMode: input.shippingMode,
      userId: user?.id,
    });
    if (user) {
      void fillProfileFromCheckout(user, input.address.fullName, input.address.phone).catch((error) => {
        console.error("Could not save the checkout name on the profile.", error);
      });
    }
    return json(checkout);
  } catch (error) {
    return fromError(error);
  }
}
