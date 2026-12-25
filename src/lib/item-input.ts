import "server-only";
import { get } from "./db";
import { HttpError, text } from "./http";
import { ownImage } from "./images";

export function readItem(data: Record<string, unknown>, hotelId: number) {
  const price = Math.round(Number(data.price) * 100);
  if (data.price === "" || !Number.isFinite(price) || price < 0 || price > 100_000_000) {
    throw new HttpError(400, "Enter a valid price.");
  }
  const category = Number(data.category_id);
  if (!Number.isInteger(category) || !get("SELECT 1 FROM categories WHERE id=? AND hotel_id=?", category, hotelId)) {
    throw new HttpError(400, "Choose a category.");
  }
  return {
    name: text(data.name, "Item name", 80),
    description: text(data.description, "Description", 300, false),
    price,
    category,
    image: ownImage(data.image, hotelId),
    available: data.available === false || data.available === 0 ? 0 : 1,
  };
}