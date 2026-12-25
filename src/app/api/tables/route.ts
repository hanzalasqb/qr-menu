import { randomBytes } from "node:crypto";
import { requireOwner } from "@/lib/auth";
import { getTables } from "@/lib/data";
import { run, transaction } from "@/lib/db";
import { api, body, HttpError, int, text } from "@/lib/http";

export const POST = api(async (req) => {
  const user = await requireOwner();
  const data = await body(req);
  const existing = new Set(getTables(user.hotel_id).map((t) => t.label.toLowerCase()));
  const labels: string[] = [];
  if (data.label) {
    labels.push(text(data.label, "Table name", 24));
    if (existing.has(labels[0].toLowerCase())) throw new HttpError(409, "A table with that name already exists.");
  } else {
    const count = int(data.count, "Number of tables", 1, 100);
    for (let n = 1; labels.length < count; n++) {
      const label = `Table ${String(n).padStart(2, "0")}`;
      if (!existing.has(label.toLowerCase())) labels.push(label);
    }
  }
  if (existing.size + labels.length > 500) throw new HttpError(400, "You can have up to 500 tables.");
  transaction(() => {
    for (const label of labels) {
      const id = run("INSERT INTO tables (hotel_id,label,created_at) VALUES (?,?,?)", user.hotel_id, label, Date.now()).id;
      run("INSERT INTO qr_codes (table_id,token,created_at) VALUES (?,?,?)", id, randomBytes(16).toString("base64url"), Date.now());
    }
  });
  return { added: labels.length };
});