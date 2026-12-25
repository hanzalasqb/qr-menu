import { readFile } from "node:fs/promises";
import path from "node:path";
import { DATA_DIR } from "@/lib/db";

export async function GET(_req: Request, ctx: { params: Promise<{ file: string }> }) {
  const { file } = await ctx.params;
  if (!/^\d+-[0-9a-f-]{36}-(sm|lg)\.webp$/.test(file)) return new Response(null, { status: 404 });
  try {
    const data = await readFile(path.join(DATA_DIR, "images", file));
    // The name changes with every upload, so browsers may keep it forever.
    return new Response(new Uint8Array(data), {
      headers: { "Content-Type": "image/webp", "Cache-Control": "public, max-age=31536000, immutable" },
    });
  } catch {
    return new Response(null, { status: 404 });
  }
}