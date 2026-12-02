import { createHmac, timingSafeEqual } from "crypto";
import { cookies } from "next/headers";
import { ShopError } from "@/lib/server/errors";
import { liveUser, userFromId } from "@/lib/server/commerce";
import { authSecret, isLive } from "@/lib/server/mode";
import type { SessionUser } from "@/lib/types";

type Payload = { uid: string; exp: number };

function sign(value: string) {
  return createHmac("sha256", authSecret()).update(value).digest("base64url");
}

export function encodeSession(uid: string) {
  const body = Buffer.from(JSON.stringify({ uid, exp: Date.now() + 14 * 24 * 60 * 60 * 1000 } satisfies Payload)).toString("base64url");
  return `${body}.${sign(body)}`;
}

export function decodeSession(token?: string) {
  if (!token) return null;
  const [body, signature] = token.split(".");
  if (!body || !signature) return null;
  const expected = sign(body);
  const left = Buffer.from(signature);
  const right = Buffer.from(expected);
  if (left.length !== right.length || !timingSafeEqual(left, right)) return null;
  try {
    const payload = JSON.parse(Buffer.from(body, "base64url").toString()) as Payload;
    if (!payload.uid || payload.exp < Date.now()) return null;
    return payload.uid;
  } catch {
    return null;
  }
}

export async function setSessionCookie(uid: string) {
  const jar = await cookies();
  jar.set("aura_session", encodeSession(uid), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 14 * 24 * 60 * 60,
  });
}

export async function clearSessionCookie() {
  const jar = await cookies();
  jar.delete("aura_session");
}

export async function currentUser(request: Request): Promise<SessionUser | null> {
  const header = request.headers.get("authorization");
  if (header?.toLowerCase().startsWith("bearer ") && isLive()) {
    return liveUser(header.slice(7).trim());
  }
  const jar = await cookies();
  const uid = decodeSession(jar.get("aura_session")?.value);
  if (!uid) return null;
  return userFromId(uid);
}

export async function requireUser(request: Request) {
  const user = await currentUser(request);
  if (!user) throw new ShopError("Sign in to continue.", 401);
  return user;
}

export async function requireAdmin(request: Request) {
  const user = await requireUser(request);
  if (!user.admin) throw new ShopError("This atelier is for the house only.", 403);
  return user;
}
