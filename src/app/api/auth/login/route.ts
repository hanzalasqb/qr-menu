import { checkPassword, startSession } from "@/lib/auth";
import { get } from "@/lib/db";
import { api, body, clearLimit, HttpError, rateLimit, text } from "@/lib/http";

export const POST = api(async (req) => {
  const data = await body(req);
  const email = text(data.email, "Email", 120).toLowerCase();
  const password = typeof data.password === "string" ? data.password.slice(0, 200) : "";
  const key = `login:${email}`;
  rateLimit(key, 8, 10 * 60_000, "Too many tries. Wait 10 minutes and try again.");
  const user = get<{ id: number; role: string; password_hash: string }>(
    "SELECT id, role, password_hash FROM users WHERE email=?", email,
  );
  const ok = await checkPassword(password, user?.password_hash);
  if (!user || !ok) throw new HttpError(401, "Email or password is wrong.");
  clearLimit(key);
  await startSession(user.id, req.headers.get("x-forwarded-proto") === "https");
  return { redirect: user.role === "owner" ? "/admin" : "/kitchen" };
});