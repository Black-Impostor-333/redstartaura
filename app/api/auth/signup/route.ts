import { isLive } from "@/lib/server/mode";
import { signupPreview } from "@/lib/server/commerce";
import { ShopError } from "@/lib/server/errors";
import { fromError, json } from "@/lib/server/http";
import { clientKey, rateLimit } from "@/lib/server/rate";
import { setSessionCookie } from "@/lib/server/session";
import { authSchema } from "@/lib/validators";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function POST(request: Request) {
  try {
    if (isLive()) throw new ShopError("Accounts are handled by Firebase on this deployment.", 400);
    rateLimit(clientKey(request, "auth"), 12, 60 * 60 * 1000);
    const input = authSchema.parse(await request.json());
    if (!input.name) throw new ShopError("Enter your name.");
    const id = await signupPreview({
      name: input.name,
      email: input.email,
      password: input.password,
      phone: input.phone ?? "",
    });
    await setSessionCookie(id);
    return json({ ok: true });
  } catch (error) {
    return fromError(error);
  }
}
