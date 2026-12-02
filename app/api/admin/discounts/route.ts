import { z } from "zod";
import { saveDiscounts } from "@/lib/server/commerce";
import { fromError, json } from "@/lib/server/http";
import { requireAdmin } from "@/lib/server/session";
import { discountSchema } from "@/lib/validators";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function PUT(request: Request) {
  try {
    await requireAdmin(request);
    const body = z.object({ discounts: z.array(discountSchema).max(40) }).parse(await request.json());
    await saveDiscounts(body.discounts);
    return json({ ok: true });
  } catch (error) {
    return fromError(error);
  }
}
