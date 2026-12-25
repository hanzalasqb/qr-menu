import { hashPassword, requireOwner } from "@/lib/auth";
import { run } from "@/lib/db";
import { api, body, HttpError, text } from "@/lib/http";

export const POST = api(async (req) => {
  const user = await requireOwner();
  const data = await body(req);
  const name = text(data.name, "Name", 60);
  const email = text(data.email, "Email", 120).toLowerCase();
  const password = typeof data.password === "string" ? data.password : "";
  if (!/^\S+@\S+\.\S+$/.test(email)) throw new HttpError(400, "Enter a valid email address.");
  if (password.length < 8 || password.length > 200) throw new HttpError(400, "Use a password of at least 8 characters.");
  run(
    "INSERT INTO users (hotel_id,email,name,role,password_hash,created_at) VALUES (?,?,?,'kitchen',?,?)",
    user.hotel_id, email, name, await hashPassword(password), Date.now(),
  );
  return { ok: true };
});