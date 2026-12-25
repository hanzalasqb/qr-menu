import { requireOwner } from "@/lib/auth";
import { getHotel, getTables } from "@/lib/data";
import { api, HttpError } from "@/lib/http";
import { publicUrl } from "@/lib/net";
import { qrPdf } from "@/lib/qr-card";

export const GET = api(async (req) => {
  const user = await requireOwner();
  const hotel = getHotel(user.hotel_id);
  const only = req.nextUrl.searchParams.get("id");
  const tables = getTables(user.hotel_id).filter((t) => !only || t.id === Number(only));
  if (!tables.length) throw new HttpError(404, "Add a table first.");
  const pdf = await qrPdf(hotel, tables, await publicUrl(req.headers, hotel.public_url));
  return new Response(new Uint8Array(pdf), {
    headers: { "Content-Type": "application/pdf", "Content-Disposition": 'inline; filename="table-qr-codes.pdf"', "Cache-Control": "no-store" },
  });
});