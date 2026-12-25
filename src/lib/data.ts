import "server-only";
import { all, get } from "./db";
import type { Category, Hotel, MenuItem, Order, OrderLine, Table } from "./types";

export const getHotel = (id: number) =>
  get<Hotel>("SELECT id,name,tagline,logo,theme_color,currency,accepting,public_url FROM hotels WHERE id=?", id)!;

export const getCategories = (hotelId: number) =>
  all<Category>("SELECT id,name,position FROM categories WHERE hotel_id=? ORDER BY position,id", hotelId);

export const getItems = (hotelId: number) =>
  all<MenuItem>(
    "SELECT id,category_id,name,description,price,image,available FROM menu_items WHERE hotel_id=? ORDER BY id",
    hotelId,
  );

export const getTables = (hotelId: number) =>
  all<Table>(
    `SELECT t.id,t.label,q.token FROM tables t JOIN qr_codes q ON q.table_id=t.id WHERE t.hotel_id=? ORDER BY t.id`,
    hotelId,
  );

export const findTable = (token: string) =>
  get<{ id: number; label: string; hotel_id: number }>(
    "SELECT t.id,t.label,t.hotel_id FROM qr_codes q JOIN tables t ON t.id=q.table_id WHERE q.token=?",
    token,
  );

const COLUMNS = "id,order_no,table_id,table_label,status,total,note,created_at,updated_at";

function withItems(orders: Omit<Order, "items">[]): Order[] {
  if (!orders.length) return [];
  const lines = all<OrderLine & { order_id: number }>(
    "SELECT order_id,name,price,quantity FROM order_items WHERE order_id IN (SELECT value FROM json_each(?)) ORDER BY id",
    JSON.stringify(orders.map((o) => o.id)),
  );
  const byOrder = new Map<number, OrderLine[]>();
  for (const { order_id, ...line } of lines) {
    const list = byOrder.get(order_id);
    if (list) list.push(line);
    else byOrder.set(order_id, [line]);
  }
  return orders.map((o) => ({ ...o, items: byOrder.get(o.id) ?? [] }));
}

export const getActiveOrders = (hotelId: number) =>
  withItems(
    all(
      `SELECT ${COLUMNS} FROM orders WHERE hotel_id=? AND status IN ('pending','preparing','ready') ORDER BY id`,
      hotelId,
    ),
  );

export function getOrderHistory(hotelId: number, from: number, to: number, status: string, table: string) {
  return withItems(
    all(
      `SELECT ${COLUMNS} FROM orders WHERE hotel_id=? AND created_at>=? AND created_at<?
       AND (?='' OR status=?) AND (?='' OR table_label=?) ORDER BY id DESC LIMIT 500`,
      hotelId, from, to, status, status, table, table,
    ),
  );
}

export function getTodayStats(hotelId: number) {
  const start = new Date().setHours(0, 0, 0, 0);
  return get<{ orders: number; sales: number }>(
    `SELECT COUNT(*) AS orders, COALESCE(SUM(total),0) AS sales FROM orders
     WHERE hotel_id=? AND created_at>=? AND status<>'cancelled'`,
    hotelId, start,
  )!;
}
/** Everything the live screens need. "now" lets a tablet with a wrong clock show correct waiting times. */
export const getLive = (hotelId: number) => ({
  orders: getActiveOrders(hotelId),
  stats: getTodayStats(hotelId),
  now: Date.now(),
});
export type Live = ReturnType<typeof getLive>;