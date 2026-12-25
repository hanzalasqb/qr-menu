import "server-only";
import { randomUUID } from "node:crypto";
import { rm, writeFile } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";
import { DATA_DIR } from "./db";
import { HttpError } from "./http";

const file = (name: string, size: "sm" | "lg") => path.join(DATA_DIR, "images", `${name}-${size}.webp`);
const IMAGE_ID = /^\d+-[0-9a-f-]{36}$/;

/** Accepts only pictures this hotel uploaded, so one hotel can never touch another's. */
export function ownImage(value: unknown, hotelId: number): string | null {
  if (value === null || value === undefined || value === "") return null;
  if (typeof value !== "string" || !IMAGE_ID.test(value) || !value.startsWith(`${hotelId}-`)) {
    throw new HttpError(400, "That picture is not valid. Upload it again.");
  }
  return value;
}

/** Stores a photo as two small WebP files: a thumbnail and a large view. */
export async function saveImage(hotelId: number, input: Buffer) {
  const name = `${hotelId}-${randomUUID()}`;
  try {
    const base = sharp(input, { limitInputPixels: 50_000_000 }).rotate();
    const [sm, lg] = await Promise.all([
      base.clone().resize(320, 320, { fit: "cover", withoutEnlargement: true }).webp({ quality: 74 }).toBuffer(),
      base.clone().resize(1000, 1000, { fit: "inside", withoutEnlargement: true }).webp({ quality: 78 }).toBuffer(),
    ]);
    await Promise.all([writeFile(file(name, "sm"), sm), writeFile(file(name, "lg"), lg)]);
  } catch {
    throw new HttpError(400, "That file could not be read as a picture. Use JPG, PNG or WebP.");
  }
  return name;
}

export async function deleteImage(name: string | null | undefined) {
  if (!name || !IMAGE_ID.test(name)) return;
  await Promise.all([rm(file(name, "sm"), { force: true }), rm(file(name, "lg"), { force: true })]);
}