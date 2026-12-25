import { requireOwner } from "@/lib/auth";
import { run } from "@/lib/db";
import { api, body } from "@/lib/http";
import { readItem } from "@/lib/item-input";

export const POST = api(async (req) => {
  const user = await requireOwner();
  const i = readItem(await body(req), user.hotel_id);
  return {
    id: run(
      "INSERT INTO menu_items (hotel_id,category_id,name,description,price,image,available,created_at) VALUES (?,?,?,?,?,?,?,?)",
      user.hotel_id, i.category, i.name, i.description, i.price, i.image, i.available, Date.now(),
    ).id,
  };
});