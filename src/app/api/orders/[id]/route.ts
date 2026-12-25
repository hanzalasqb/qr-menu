import { requireStaff } from "@/lib/auth";
import { get, run, transaction } from "@/lib/db";
import { notifyOrders } from "@/lib/events";
import { NEXT_STATUS, STATUS_LABEL } from "@/lib/format";
import { api, body, HttpError } from "@/lib/http";
import type { OrderStatus } from "@/lib/types";

export const PATCH = api(async (req, { id }) => {
  const user = await requireStaff();
  const data = await body(req);
  const to = data.status as OrderStatus;
  transaction(() => {
    const order = get<{ id: number; status: OrderStatus }>("SELECT id,status FROM orders WHERE id=? AND hotel_id=?", Number(id), user.hotel_id);
    if (!order) throw new HttpError(404, "Order not found.");
    // "from" stops two screens from moving the same order twice.
    if (data.from !== order.status || !NEXT_STATUS[order.status].includes(to)) {
      throw new HttpError(409, `This order is already ${STATUS_LABEL[order.status].toLowerCase()}.`);
    }
    run("UPDATE orders SET status=?,updated_at=? WHERE id=?", to, Date.now(), order.id);
    run("INSERT INTO order_status (order_id,status,user_id,at) VALUES (?,?,?,?)", order.id, to, user.id, Date.now());
  });
  notifyOrders(user.hotel_id);
  return { ok: true };
});