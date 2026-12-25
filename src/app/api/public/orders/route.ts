import { randomBytes } from "node:crypto";
import { findTable, getCategories, getHotel, getItems } from "@/lib/data";
import { get, run, transaction } from "@/lib/db";
import { notifyOrders } from "@/lib/events";
import { api, body, HttpError, int, rateLimit, text } from "@/lib/http";

export const POST = api(async (req) => {
  const data = await body(req);
  const table = findTable(text(data.token, "Table code", 64));
  if (!table) throw new HttpError(404, "This QR code is no longer valid. Please ask the staff.");

  // A retry after a lost reply returns the first order instead of making a second one.
  const clientKey = `${table.id}:${text(data.clientKey, "Order key", 64)}`;
  const repeat = () => get<{ public_token: string }>("SELECT public_token FROM orders WHERE client_key=?", clientKey);
  const before = repeat();
  if (before) return { order: before.public_token };

  rateLimit(`order:${table.id}`, 12, 5 * 60_000, "Too many orders from this table. Please call the staff.");
  const hotel = getHotel(table.hotel_id);
  if (!hotel.accepting) throw new HttpError(409, "The kitchen is not taking orders right now.");

  const note = text(data.note, "Note", 200, false);
  const cart = new Map<number, number>();
  if (!Array.isArray(data.items) || !data.items.length || data.items.length > 60) throw new HttpError(400, "Your cart is empty.");
  for (const line of data.items) {
    cart.set(int(line?.id, "Item", 1, Number.MAX_SAFE_INTEGER), int(line?.quantity, "Quantity", 1, 50));
  }

  // Prices always come from the database, never from the phone.
  const menu = getItems(hotel.id);
  const lines = [...cart].map(([id, quantity]) => ({ quantity, item: menu.find((i) => i.id === id && i.available) }));
  const total = lines.reduce((sum, l) => sum + (l.item?.price ?? 0) * l.quantity, 0);
  const fresh = { categories: getCategories(hotel.id), items: menu };
  if (lines.some((l) => !l.item)) {
    throw new HttpError(409, "Something in your cart just sold out. We removed it, please check your order.", fresh);
  }
  if (total !== data.total) {
    throw new HttpError(409, "A price changed. Please check the new total before ordering.", fresh);
  }

  const publicToken = randomBytes(16).toString("base64url");
  const now = Date.now();
  transaction(() => {
    const { next_order_no } = get<{ next_order_no: number }>("SELECT next_order_no FROM hotels WHERE id=?", hotel.id)!;
    run("UPDATE hotels SET next_order_no=next_order_no+1 WHERE id=?", hotel.id);
    const { id } = run(
      `INSERT INTO orders (hotel_id,table_id,table_label,order_no,total,note,public_token,client_key,created_at,updated_at)
       VALUES (?,?,?,?,?,?,?,?,?,?)`,
      hotel.id, table.id, table.label, next_order_no, total, note, publicToken, clientKey, now, now,
    );
    for (const { item, quantity } of lines) {
      run("INSERT INTO order_items (order_id,menu_item_id,name,price,quantity) VALUES (?,?,?,?,?)", id, item!.id, item!.name, item!.price, quantity);
    }
    run("INSERT INTO order_status (order_id,status,at) VALUES (?,'pending',?)", id, now);
  });
  notifyOrders(hotel.id);
  return { order: publicToken };
});