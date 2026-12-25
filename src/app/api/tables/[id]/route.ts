import { randomBytes } from "node:crypto";
import { requireOwner } from "@/lib/auth";
import { getTables } from "@/lib/data";
import { get, run } from "@/lib/db";
import { api, body, HttpError, text } from "@/lib/http";

function find(id: string, hotelId: number) {
  const table = getTables(hotelId).find((t) => t.id === Number(id));
  if (!table) throw new HttpError(404, "Table not found.");
  return table;
}

export const PATCH = api(async (req, { id }) => {
  const user = await requireOwner();
  const table = find(id, user.hotel_id);
  const data = await body(req);
  if (data.newCode) {
    run("UPDATE qr_codes SET token=?,created_at=? WHERE table_id=?", randomBytes(16).toString("base64url"), Date.now(), table.id);
  }
  if ("label" in data) run("UPDATE tables SET label=? WHERE id=?", text(data.label, "Table name", 24), table.id);
  return { ok: true };
});

export const DELETE = api(async (_req, { id }) => {
  const user = await requireOwner();
  const table = find(id, user.hotel_id);
  if (get("SELECT 1 FROM orders WHERE table_id=? AND status IN ('pending','preparing','ready')", table.id)) {
    throw new HttpError(409, "This table has an open order. Finish it before deleting the table.");
  }
  run("DELETE FROM tables WHERE id=?", table.id);
  return { ok: true };
});