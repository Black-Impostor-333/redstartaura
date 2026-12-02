import { z } from "zod";
import { saveProducts } from "@/lib/server/commerce";
import { fromError, json } from "@/lib/server/http";
import { requireAdmin } from "@/lib/server/session";
import { productSchema } from "@/lib/validators";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function PUT(request: Request) {
  try {
    await requireAdmin(request);
    const body = z.object({ products: z.array(productSchema).max(40) }).parse(await request.json());
    await saveProducts(body.products);
    return json({ ok: true });
  } catch (error) {
    return fromError(error);
  }
}
