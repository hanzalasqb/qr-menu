import { requireOwner } from "@/lib/auth";
import { api, HttpError } from "@/lib/http";
import { saveImage } from "@/lib/images";

const MAX = 10 * 1024 * 1024;

export const POST = api(async (req) => {
  const user = await requireOwner();
  if (Number(req.headers.get("content-length") ?? 0) > MAX + 10_000) throw new HttpError(413, "Use a picture under 10 MB.");
  const file = (await req.formData().catch(() => null))?.get("file");
  if (!(file instanceof File)) throw new HttpError(400, "Choose a picture first.");
  if (file.size > MAX) throw new HttpError(413, "Use a picture under 10 MB.");
  return { image: await saveImage(user.hotel_id, Buffer.from(await file.arrayBuffer())) };
});