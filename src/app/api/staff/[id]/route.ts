import { requireOwner } from "@/lib/auth";
import { run } from "@/lib/db";
import { api, HttpError } from "@/lib/http";

export const DELETE = api(async (_req, { id }) => {
  const user = await requireOwner();
  const { changes } = run("DELETE FROM users WHERE id=? AND hotel_id=? AND role='kitchen'", Number(id), user.hotel_id);
  if (!changes) throw new HttpError(404, "Login not found.");
  return { ok: true };
});