import "server-only";
import { createHash, randomBytes, scrypt, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
import { cookies } from "next/headers";
import { get, run } from "./db";
import { HttpError } from "./http";
import type { User } from "./types";

const derive = promisify(scrypt) as (p: string, s: Buffer, n: number) => Promise<Buffer>;
const COOKIE = "session";
const WEEK = 7 * 24 * 3600 * 1000;
const sha = (value: string) => createHash("sha256").update(value).digest("hex");

export async function hashPassword(password: string) {
  const salt = randomBytes(16);
  return `${salt.toString("hex")}:${(await derive(password, salt, 64)).toString("hex")}`;
}
// Used when the email is unknown, so timing does not reveal which emails exist.
const DUMMY = `${"0".repeat(32)}:${"0".repeat(128)}`;
export async function checkPassword(password: string, stored = DUMMY) {
  const [salt, hash] = stored.split(":");
  return timingSafeEqual(await derive(password, Buffer.from(salt, "hex"), 64), Buffer.from(hash, "hex"));
}

export async function startSession(userId: number, secure: boolean) {
  const token = randomBytes(32).toString("base64url");
  run("DELETE FROM sessions WHERE expires_at < ?", Date.now());
  run("INSERT INTO sessions (token_hash, user_id, expires_at) VALUES (?,?,?)", sha(token), userId, Date.now() + WEEK);
  (await cookies()).set(COOKIE, token, { httpOnly: true, sameSite: "lax", secure, path: "/", maxAge: WEEK / 1000 });
}

export async function endSession() {
  const jar = await cookies();
  const token = jar.get(COOKIE)?.value;
  if (token) run("DELETE FROM sessions WHERE token_hash = ?", sha(token));
  jar.delete(COOKIE);
}

export async function currentUser(): Promise<User | undefined> {
  const token = (await cookies()).get(COOKIE)?.value;
  if (!token) return undefined;
  return get<User>(
    `SELECT u.id, u.hotel_id, u.name, u.email, u.role FROM sessions s
     JOIN users u ON u.id = s.user_id WHERE s.token_hash = ? AND s.expires_at > ?`,
    sha(token), Date.now(),
  );
}

export async function requireStaff() {
  const user = await currentUser();
  if (!user) throw new HttpError(401, "Please log in again.");
  return user;
}
export async function requireOwner() {
  const user = await requireStaff();
  if (user.role !== "owner") throw new HttpError(403, "Only the owner can do this.");
  return user;
}