import { NextResponse } from "next/server";
import { ZodError } from "zod";
import { ShopError } from "@/lib/server/errors";
import { fieldErrors } from "@/lib/validators";

export function json(data: unknown, status = 200) {
  return NextResponse.json(data, {
    status,
    headers: { "Cache-Control": "no-store" },
  });
}

export function fail(message: string, status = 400, fields?: Record<string, string>) {
  return json({ error: message, fields }, status);
}

export function fromError(error: unknown) {
  if (error instanceof ShopError) return fail(error.message, error.status);
  if (error instanceof ZodError) {
    const fields = fieldErrors(error);
    const first = Object.values(fields)[0] ?? "Check the form and try again.";
    return fail(first, 400, fields);
  }
  console.error(error);
  return fail("Something went wrong. Please try again.", 500);
}
