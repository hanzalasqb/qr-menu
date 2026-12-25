import { requireOwner } from "@/lib/auth";
import { getHotel } from "@/lib/data";
import { run } from "@/lib/db";
import { api, body, HttpError, text } from "@/lib/http";
import { deleteImage, ownImage } from "@/lib/images";

export const PATCH = api(async (req) => {
  const user = await requireOwner();
  const data = await body(req);
  const hotel = getHotel(user.hotel_id);

  const next = { ...hotel };
  if ("name" in data) next.name = text(data.name, "Hotel name", 60);
  if ("tagline" in data) next.tagline = text(data.tagline, "Tagline", 100, false);
  if ("currency" in data) next.currency = text(data.currency, "Currency", 6);
  if ("accepting" in data) next.accepting = data.accepting ? 1 : 0;
  if ("logo" in data) next.logo = ownImage(data.logo, user.hotel_id);
  if ("theme_color" in data) {
    if (!/^#[0-9a-f]{6}$/i.test(String(data.theme_color))) throw new HttpError(400, "Pick a valid colour.");
    next.theme_color = String(data.theme_color).toLowerCase();
  }
  if ("public_url" in data) {
    const url = text(data.public_url, "Website address", 200, false);
    if (url && (!URL.canParse(url) || !/^https?:$/.test(new URL(url).protocol))) {
      throw new HttpError(400, "The address must start with http:// or https://");
    }
    next.public_url = url ? new URL(url).origin : null;
  }
  run(
    "UPDATE hotels SET name=?,tagline=?,currency=?,accepting=?,logo=?,theme_color=?,public_url=? WHERE id=?",
    next.name, next.tagline, next.currency, next.accepting, next.logo, next.theme_color, next.public_url, hotel.id,
  );
  if (hotel.logo !== next.logo) await deleteImage(hotel.logo);
  return next;
});