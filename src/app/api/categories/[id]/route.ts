import { requireOwner } from "@/lib/auth";
import { getCategories } from "@/lib/data";
import { get, run, transaction } from "@/lib/db";
import { api, body, HttpError, text } from "@/lib/http";

export const PATCH = api(async (req, { id }) => {
  const user = await requireOwner();
  const data = await body(req);
  const list = getCategories(user.hotel_id);
  const index = list.findIndex((c) => c.id === Number(id));
  if (index < 0) throw new HttpError(404, "Category not found.");
  if ("name" in data) run("UPDATE categories SET name=? WHERE id=?", text(data.name, "Category name", 40), list[index].id);
  if (data.move === "up" || data.move === "down") {
    const target = index + (data.move === "up" ? -1 : 1);
    if (list[target]) {
      [list[index], list[target]] = [list[target], list[index]];
      transaction(() => list.forEach((c, i) => run("UPDATE categories SET position=? WHERE id=?", i + 1, c.id)));
    }
  }
  return { ok: true };
});

export const DELETE = api(async (_req, { id }) => {
  const user = await requireOwner();
  const used = get<{ n: number }>("SELECT COUNT(*) AS n FROM menu_items WHERE category_id=? AND hotel_id=?", Number(id), user.hotel_id)!;
  if (used.n) throw new HttpError(409, `Move or delete the ${used.n} item${used.n > 1 ? "s" : ""} in this category first.`);
  if (!run("DELETE FROM categories WHERE id=? AND hotel_id=?", Number(id), user.hotel_id).changes) {
    throw new HttpError(404, "Category not found.");
  }
  return { ok: true };
});