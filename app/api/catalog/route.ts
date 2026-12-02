import { publicCatalog } from "@/lib/server/commerce";
import { fromError, json } from "@/lib/server/http";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET() {
  try {
    return json(await publicCatalog());
  } catch (error) {
    return fromError(error);
  }
}
