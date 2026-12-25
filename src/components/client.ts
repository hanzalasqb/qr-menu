"use client";

export class ApiError extends Error {
  constructor(message: string, public status: number, public data: any) {
    super(message);
  }
}

export async function call<T = any>(url: string, method = "GET", data?: unknown): Promise<T> {
  let res: Response;
  try {
    res = await fetch(url, {
      method,
      cache: "no-store",
      body: data instanceof FormData ? data : data === undefined ? undefined : JSON.stringify(data),
      headers: data === undefined || data instanceof FormData ? undefined : { "Content-Type": "application/json" },
      signal: AbortSignal.timeout(30_000),
    });
  } catch {
    throw new ApiError("Could not reach the server. Check the Wi-Fi and try again.", 0, null);
  }
  const json = await res.json().catch(() => null);
  if (!res.ok) throw new ApiError(json?.error ?? "Something went wrong. Try again.", res.status, json);
  return json as T;
}

export async function uploadPicture(file: File) {
  const form = new FormData();
  form.set("file", file);
  return (await call<{ image: string }>("/api/upload", "POST", form)).image;
}

export const toast = (message: string, bad = false) =>
  window.dispatchEvent(new CustomEvent("toast", { detail: { message, bad } }));