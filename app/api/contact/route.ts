import { saveMessage } from "@/lib/server/commerce";
import { fromError, json } from "@/lib/server/http";
import { clientKey, rateLimit } from "@/lib/server/rate";
import { contactSchema } from "@/lib/validators";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function POST(request: Request) {
  try {
    rateLimit(clientKey(request, "contact"), 8, 60 * 60 * 1000);
    const input = contactSchema.parse(await request.json());
    if (input.company) return json({ ok: true });
    await saveMessage({ name: input.name, email: input.email, phone: input.phone ?? "", message: input.message });
    return json({ ok: true });
  } catch (error) {
    return fromError(error);
  }
}
