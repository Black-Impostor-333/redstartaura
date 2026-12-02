import { adminSnapshot } from "@/lib/server/commerce";
import { fromError, json } from "@/lib/server/http";
import { requireAdmin } from "@/lib/server/session";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET(request: Request) {
  try {
    await requireAdmin(request);
    return json(await adminSnapshot());
  } catch (error) {
    return fromError(error);
  }
}
