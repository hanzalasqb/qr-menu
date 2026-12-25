import { requireOwner } from "@/lib/auth";
import { get, run } from "@/lib/db";
import { api, body, text } from "@/lib/http";

export const POST = api(async (req) => {
  const user = await requireOwner();
  const name = text((await body(req)).name, "Category name", 40);
  const last = get<{ p: number }>("SELECT COALESCE(MAX(position),0) AS p FROM categories WHERE hotel_id=?", user.hotel_id)!;
  return { id: run("INSERT INTO categories (hotel_id,name,position) VALUES (?,?,?)", user.hotel_id, name, last.p + 1).id };
});