import { fromError, json } from "@/lib/server/http";
import { clearSessionCookie } from "@/lib/server/session";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function POST() {
  try {
    await clearSessionCookie();
    return json({ ok: true });
  } catch (error) {
    return fromError(error);
  }
}
