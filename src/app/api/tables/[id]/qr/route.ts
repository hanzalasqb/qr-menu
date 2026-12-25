import { requireOwner } from "@/lib/auth";
import { getHotel, getTables } from "@/lib/data";
import { api, HttpError } from "@/lib/http";
import { publicUrl } from "@/lib/net";
import { qrPng } from "@/lib/qr-card";

export const GET = api(async (req, { id }) => {
  const user = await requireOwner();
  const hotel = getHotel(user.hotel_id);
  const table = getTables(user.hotel_id).find((t) => t.id === Number(id));
  if (!table) throw new HttpError(404, "Table not found.");
  const png = await qrPng(hotel, table, await publicUrl(req.headers, hotel.public_url));
  return new Response(new Uint8Array(png), { headers: { "Content-Type": "image/png", "Cache-Control": "no-store" } });
});