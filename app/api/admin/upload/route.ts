import { saveUpload } from "@/lib/server/commerce";
import { ShopError } from "@/lib/server/errors";
import { fromError, json } from "@/lib/server/http";
import { requireAdmin } from "@/lib/server/session";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function POST(request: Request) {
  try {
    await requireAdmin(request);
    const form = await request.formData();
    const file = form.get("file");
    const productId = String(form.get("productId") ?? "product");
    if (!(file instanceof File)) throw new ShopError("Choose an image.");
    if (!/^[a-z0-9-]{1,80}$/i.test(productId)) throw new ShopError("Unknown product.");
    const url = await saveUpload(productId, file);
    return json({ url });
  } catch (error) {
    return fromError(error);
  }
}
