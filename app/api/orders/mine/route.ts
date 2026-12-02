import { ordersForUser } from "@/lib/server/commerce";
import { fromError, json } from "@/lib/server/http";
import { requireUser } from "@/lib/server/session";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET(request: Request) {
  try {
    const user = await requireUser(request);
    return json({ orders: await ordersForUser(user) });
  } catch (error) {
    return fromError(error);
  }
}
