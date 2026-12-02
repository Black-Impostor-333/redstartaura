import { z } from "zod";
import { checkServiceability } from "@/lib/server/commerce";
import { fromError, json } from "@/lib/server/http";
import { clientKey, rateLimit } from "@/lib/server/rate";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const schema = z.object({
  pincode: z.string().trim(),
  units: z.number().int().min(1).max(20).optional().default(1),
  merchandise: z.number().int().min(0).max(500000).optional().default(0),
});

export async function POST(request: Request) {
  try {
    rateLimit(clientKey(request, "pin"), 40, 60 * 60 * 1000);
    const input = schema.parse(await request.json());
    return json(await checkServiceability(input.pincode, input.units, input.merchandise));
  } catch (error) {
    return fromError(error);
  }
}
