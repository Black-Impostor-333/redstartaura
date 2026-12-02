import { saveContent } from "@/lib/server/commerce";
import { fromError, json } from "@/lib/server/http";
import { requireAdmin } from "@/lib/server/session";
import { contentSchema } from "@/lib/validators";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function PUT(request: Request) {
  try {
    await requireAdmin(request);
    const content = contentSchema.parse(await request.json());
    await saveContent(content);
    return json({ ok: true });
  } catch (error) {
    return fromError(error);
  }
}
