import { hashPassword, startSession } from "@/lib/auth";
import { get, run, transaction } from "@/lib/db";
import { api, body, HttpError, rateLimit, text } from "@/lib/http";

export const POST = api(async (req) => {
  if (process.env.SIGNUP === "off") throw new HttpError(403, "New accounts are turned off on this demo.");
  rateLimit("signup", 20, 3600_000, "Too many new accounts. Try again later.");
  const data = await body(req);
  const hotel = text(data.hotel, "Hotel name", 60);
  const name = text(data.name, "Your name", 60);
  const email = text(data.email, "Email", 120).toLowerCase();
  const password = typeof data.password === "string" ? data.password : "";
  if (!/^\S+@\S+\.\S+$/.test(email)) throw new HttpError(400, "Enter a valid email address.");
  if (password.length < 8 || password.length > 200) throw new HttpError(400, "Use a password of at least 8 characters.");
  if (get("SELECT 1 FROM users WHERE email=?", email)) throw new HttpError(409, "That email already has an account.");

  const hash = await hashPassword(password);
  const now = Date.now();
  const userId = transaction(() => {
    const hotelId = run("INSERT INTO hotels (name, created_at) VALUES (?,?)", hotel, now).id;
    return run(
      "INSERT INTO users (hotel_id,email,name,role,password_hash,created_at) VALUES (?,?,?,'owner',?,?)",
      hotelId, email, name, hash, now,
    ).id;
  });
  await startSession(userId, req.headers.get("x-forwarded-proto") === "https");
  return { redirect: "/admin/menu" };
});