import { after } from "next/server";
import { ensureLiveProfile } from "@/lib/server/commerce";
import { fromError, json } from "@/lib/server/http";
import { isLive } from "@/lib/server/mode";
import { currentUser } from "@/lib/server/session";
import { profileSchema } from "@/lib/validators";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET(request: Request) {
  try {
    const user = await currentUser(request);
    if (user && isLive()) {
      after(() => {
        void ensureLiveProfile(user).catch((error) => {
          console.error("Could not save the account profile.", error);
        });
      });
    }
    return json({ user, preview: !isLive() });
  } catch (error) {
    return fromError(error);
  }
}

export async function PATCH(request: Request) {
  try {
    const user = await currentUser(request);
    if (!user) return json({ user: null }, 401);
    const input = profileSchema.parse(await request.json());
    const { updateProfile } = await import("@/lib/server/commerce");
    const next = await updateProfile(user, input.name, input.phone);
    return json({ user: next });
  } catch (error) {
    return fromError(error);
  }
}
