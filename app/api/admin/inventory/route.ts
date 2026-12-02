import { z } from "zod";
import { saveInventory } from "@/lib/server/commerce";
import { fromError, json } from "@/lib/server/http";
import { requireAdmin } from "@/lib/server/session";
import { inventoryItemSchema } from "@/lib/validators";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function PUT(request: Request) {
  try {
    await requireAdmin(request);
    const body = z.object({ inventory: z.array(inventoryItemSchema).max(80) }).parse(await request.json());
    await saveInventory(body.inventory);
    return json({ ok: true });
  } catch (error) {
    return fromError(error);
  }
}
