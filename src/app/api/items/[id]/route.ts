import { requireOwner } from "@/lib/auth";
import { get, run } from "@/lib/db";
import { api, body, HttpError } from "@/lib/http";
import { deleteImage } from "@/lib/images";
import { readItem } from "@/lib/item-input";

function find(id: string, hotelId: number) {
  const item = get<{ id: number; image: string | null }>("SELECT id,image FROM menu_items WHERE id=? AND hotel_id=?", Number(id), hotelId);
  if (!item) throw new HttpError(404, "Item not found.");
  return item;
}

export const PATCH = api(async (req, { id }) => {
  const user = await requireOwner();
  const item = find(id, user.hotel_id);
  const data = await body(req);
  // The stock switch sends only { available }.
  if (Object.keys(data).length === 1 && "available" in data) {
    run("UPDATE menu_items SET available=? WHERE id=?", data.available ? 1 : 0, item.id);
    return { ok: true };
  }
  const i = readItem(data, user.hotel_id);
  run(
    "UPDATE menu_items SET category_id=?,name=?,description=?,price=?,image=?,available=? WHERE id=?",
    i.category, i.name, i.description, i.price, i.image, i.available, item.id,
  );
  if (item.image !== i.image) await deleteImage(item.image);
  return { ok: true };
});

export const DELETE = api(async (_req, { id }) => {
  const user = await requireOwner();
  const item = find(id, user.hotel_id);
  run("DELETE FROM menu_items WHERE id=?", item.id);
  await deleteImage(item.image);
  return { ok: true };
});