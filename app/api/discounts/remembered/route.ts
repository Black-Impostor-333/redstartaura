import { z } from "zod";
import { hasPaidRemembered } from "@/lib/remembered";
import { fromError, json } from "@/lib/server/http";
import { readState } from "@/lib/server/persist";
import { clientKey, rateLimit } from "@/lib/server/rate";
import { currentUser } from "@/lib/server/session";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const schema = z.object({
  email: z.string().trim().max(120).optional().default(""),
  phone: z.string().trim().max(16).optional().default(""),
});

export async function POST(request: Request) {
  try {
    rateLimit(clientKey(request, "code"), 60, 60 * 60 * 1000);
    const input = schema.parse(await request.json());
    const user = await currentUser(request);
    const state = await readState();
    const used = hasPaidRemembered(state.orders, {
      userId: user?.id,
      email: input.email || user?.email,
      phone: input.phone || user?.phone,
    });
    return json({ used });
  } catch (error) {
    return fromError(error);
  }
}
