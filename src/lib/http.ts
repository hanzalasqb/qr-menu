import "server-only";
import { NextResponse, type NextRequest } from "next/server";

export class HttpError extends Error {
  constructor(public status: number, message: string, public extra: object = {}) {
    super(message);
  }
}

type Params = Record<string, string>;
type Handler = (req: NextRequest, params: Params) => Promise<Response | object> | Response | object;

/** Wraps a route: blocks cross-site writes and turns errors into JSON. */
export function api(handler: Handler) {
  return async (req: NextRequest, ctx: { params: Promise<any> }) => {
    try {
      const origin = req.headers.get("origin");
      if (req.method !== "GET" && origin) {
        const host = req.headers.get("x-forwarded-host") ?? req.headers.get("host");
        if (!URL.canParse(origin) || new URL(origin).host !== host) throw new HttpError(403, "Request blocked.");
      }
      const result = await handler(req, (await ctx.params) ?? {});
      return result instanceof Response ? result : NextResponse.json(result);
    } catch (error) {
      if (error instanceof HttpError) {
        return NextResponse.json({ error: error.message, ...error.extra }, { status: error.status });
      }
      if (error instanceof Error && /UNIQUE constraint failed/.test(error.message)) {
        return NextResponse.json({ error: "That already exists." }, { status: 409 });
      }
      console.error(error);
      return NextResponse.json({ error: "Something went wrong. Try again." }, { status: 500 });
    }
  };
}

export async function body(req: NextRequest): Promise<Record<string, unknown>> {
  const data = await req.json().catch(() => null);
  if (!data || typeof data !== "object" || Array.isArray(data)) throw new HttpError(400, "Invalid request.");
  return data as Record<string, unknown>;
}

export function text(value: unknown, field: string, max: number, required = true): string {
  const clean = typeof value === "string" ? value.trim() : "";
  if (required && !clean) throw new HttpError(400, `${field} is required.`);
  if (clean.length > max) throw new HttpError(400, `${field} must be ${max} characters or fewer.`);
  return clean;
}

export function int(value: unknown, field: string, min: number, max: number): number {
  const n = Number(value);
  if (value === null || value === "" || !Number.isInteger(n) || n < min || n > max) {
    throw new HttpError(400, `${field} is not valid.`);
  }
  return n;
}

const hits = ((globalThis as any).__hits ??= new Map<string, number[]>()) as Map<string, number[]>;

export function rateLimit(key: string, max: number, windowMs: number, message: string) {
  const now = Date.now();
  if (hits.size > 5000) hits.clear();
  const recent = (hits.get(key) ?? []).filter((t) => now - t < windowMs);
  if (recent.length >= max) throw new HttpError(429, message);
  recent.push(now);
  hits.set(key, recent);
}
export const clearLimit = (key: string) => hits.delete(key);