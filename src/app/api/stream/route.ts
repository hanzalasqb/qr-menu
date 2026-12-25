import { requireStaff } from "@/lib/auth";
import { getLive } from "@/lib/data";
import { get } from "@/lib/db";
import { onOrders } from "@/lib/events";
import { api } from "@/lib/http";

/** Server-sent events: pushes the open orders the moment anything changes. */
export const GET = api(async (req) => {
  const user = await requireStaff();
  const encoder = new TextEncoder();
  let stop = () => {};
  const stream = new ReadableStream({
    start(controller) {
      const push = (chunk: string) => {
        try {
          controller.enqueue(encoder.encode(chunk));
        } catch {
          stop();
        }
      };
      const send = () => {
        if (!get("SELECT 1 FROM users WHERE id=?", user.id)) return stop();
        push(`data: ${JSON.stringify(getLive(user.hotel_id))}\n\n`);
      };
      const off = onOrders(user.hotel_id, send);
      const beat = setInterval(() => push("event: ping\ndata: 1\n\n"), 15_000);
      stop = () => {
        off();
        clearInterval(beat);
        try {
          controller.close();
        } catch {}
      };
      req.signal.addEventListener("abort", () => stop());
      send();
    },
    cancel: () => stop(),
  });
  return new Response(stream, {
    // no-transform keeps gzip from holding events back.
    headers: { "Content-Type": "text/event-stream", "Cache-Control": "no-cache, no-transform", "X-Accel-Buffering": "no" },
  });
});