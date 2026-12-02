import { ShopError } from "@/lib/server/errors";

const hits = new Map<string, number[]>();

export function clientKey(request: Request, bucket: string) {
  const forwarded = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  return `${bucket}:${forwarded || "local"}`;
}

export function rateLimit(key: string, limit: number, windowMs: number) {
  const now = Date.now();
  const recent = (hits.get(key) ?? []).filter((time) => now - time < windowMs);
  if (recent.length >= limit) throw new ShopError("Too many attempts. Wait a moment and try again.", 429);
  recent.push(now);
  hits.set(key, recent);
}
