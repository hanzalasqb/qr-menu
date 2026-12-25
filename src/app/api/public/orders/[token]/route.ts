import { all, get } from "@/lib/db";
import { api, HttpError } from "@/lib/http";
import type { OrderLine } from "@/lib/types";

export const GET = api((_req, { token }) => {
  const order = get<{ id: number }>("SELECT id,order_no,status,total,note,created_at FROM orders WHERE public_token=?", token);
  if (!order) throw new HttpError(404, "Order not found.");
  const { id, ...rest } = order;
  return { ...rest, items: all<OrderLine>("SELECT name,price,quantity FROM order_items WHERE order_id=? ORDER BY id", id) };
});