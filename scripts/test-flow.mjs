// End-to-end check of the built app on its own port with a throwaway database.
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import sharp from "sharp";

const DATA_DIR = fs.mkdtempSync(path.join(os.tmpdir(), "qr-menu-test-"));
const BASE = "http://localhost:3199";
const server = spawn(process.execPath, ["node_modules/next/dist/bin/next", "start", "-p", "3199"], { env: { ...process.env, DATA_DIR }, stdio: ["ignore", "pipe", "pipe"] });
let log = "";
server.stdout.on("data", (d) => (log += d));
server.stderr.on("data", (d) => (log += d));

const client = () => {
  let cookie = "";
  return async (url, method = "GET", data, headers = {}) => {
    const form = data instanceof FormData;
    const res = await fetch(BASE + url, {
      method, redirect: "manual", body: form ? data : data && JSON.stringify(data),
      headers: { cookie, ...(data && !form ? { "content-type": "application/json" } : {}), ...headers },
    });
    const set = res.headers.get("set-cookie");
    if (set) cookie = set.split(";")[0];
    const type = res.headers.get("content-type") ?? "";
    return { status: res.status, headers: res.headers, cookie, body: type.includes("json") ? await res.json() : Buffer.from(await res.arrayBuffer()) };
  };
};
let passed = 0;
const check = async (name, work) => {
  await work();
  passed++;
  console.log(`ok  ${name}`);
};

let failed = false;
try {
  for (let i = 0; ; i++) {
    if (await fetch(BASE + "/login").then((r) => r.ok, () => false)) break;
    if (i > 60) throw new Error("Server did not start");
    await new Promise((r) => setTimeout(r, 250));
  }
  const owner = client(), rival = client(), kitchen = client(), guest = client();
  const password = "test-password-1";
  let items, tables, token, burger, fries, cat;
  const menuOf = async () => (await guest(`/t/${token}`)).body.toString();

  await check("owner signs up, bad logins are refused", async () => {
    assert.equal((await owner("/api/auth/signup", "POST", { hotel: "Test Hotel", name: "A", email: "a@x.test", password })).status, 200);
    assert.equal((await guest("/api/auth/login", "POST", { email: "a@x.test", password: "wrong" })).status, 401);
    assert.equal((await guest("/api/orders")).status, 401);
    await rival("/api/auth/signup", "POST", { hotel: "Rival", name: "B", email: "b@x.test", password });
  });
  await check("category, picture upload and items", async () => {
    cat = (await owner("/api/categories", "POST", { name: "Burgers" })).body.id;
    const form = new FormData();
    form.set("file", new File([await sharp({ create: { width: 1600, height: 1200, channels: 3, background: "#c50" } }).jpeg().toBuffer()], "a.jpg"));
    const { image } = (await owner("/api/upload", "POST", form)).body;
    burger = (await owner("/api/items", "POST", { name: "Chicken Burger", price: "550", category_id: cat, image })).body.id;
    fries = (await owner("/api/items", "POST", { name: "Fries", price: "300.50", category_id: cat })).body.id;
    const img = await guest(`/img/${image}-sm.webp`);
    assert.equal(img.headers.get("content-type"), "image/webp");
    assert.match(img.headers.get("cache-control"), /immutable/);
    const bad = new FormData();
    bad.set("file", new File(["<script>"], "x.png"));
    assert.equal((await owner("/api/upload", "POST", bad)).status, 400);
    assert.equal((await owner("/api/items", "POST", { name: "X", price: "", category_id: cat })).status, 400);
    assert.equal((await rival("/api/items", "POST", { name: "X", price: "1", category_id: cat, image })).status, 400);
  });
  await check("tables with unique codes, PDF and PNG", async () => {
    assert.equal((await owner("/api/tables", "POST", { count: 5 })).body.added, 5);
    const html = (await owner("/admin/tables")).body.toString();
    tables = [...new Set([...html.matchAll(/token\\?":\\?"([\w-]{22})/g)].map((m) => m[1]))];
    assert.equal(tables.length, 5);
    token = tables[4];
    assert.equal((await owner("/api/tables/pdf")).body.subarray(0, 5).toString(), "%PDF-");
    assert.equal((await owner("/api/tables/5/qr")).headers.get("content-type"), "image/png");
    assert.equal((await rival("/api/tables/5/qr")).status, 404);
  });
  await check("customer menu opens without login and names the table", async () => {
    const html = await menuOf();
    assert.match(html, /Table 05/);
    assert.match(html, /Chicken Burger/);
    assert.equal((await guest("/t/not-a-real-code")).status, 404);
  });

  const order = (over = {}) => ({ token, clientKey: "k1", note: "less spicy", total: 140050, items: [{ id: burger, quantity: 2 }, { id: fries, quantity: 1 }], ...over });
  const live = async () => (await owner("/api/orders")).body.orders;
  let placed;
  await check("order reaches a live kitchen screen in under 3 seconds", async () => {
    await owner("/api/staff", "POST", { name: "Cook", email: "k@x.test", password });
    const { cookie, body } = await kitchen("/api/auth/login", "POST", { email: "k@x.test", password });
    assert.equal(body.redirect, "/kitchen");
    const abort = new AbortController();
    const reader = (await fetch(BASE + "/api/stream", { headers: { cookie, "accept-encoding": "gzip" }, signal: abort.signal })).body.getReader();
    const next = async () => new TextDecoder().decode((await reader.read()).value);
    assert.match(await next(), /"orders":\[\]/);
    const start = performance.now();
    placed = (await guest("/api/public/orders", "POST", order())).body.order;
    assert.match(await next(), /Table 05.*Chicken Burger/);
    const ms = performance.now() - start;
    assert.ok(ms < 3000);
    console.log(`    order to kitchen: ${Math.round(ms)} ms`);
    abort.abort();
  });
  await check("a retry does not create a second order", async () => {
    assert.equal((await guest("/api/public/orders", "POST", order())).body.order, placed);
    assert.equal((await live()).length, 1);
  });
  await check("wrong totals, bad quantities and sold-out items are refused", async () => {
    assert.equal((await guest("/api/public/orders", "POST", order({ clientKey: "k2", total: 100 }))).status, 409);
    assert.equal((await guest("/api/public/orders", "POST", order({ clientKey: "k3", items: [{ id: burger, quantity: -2 }] }))).status, 400);
    await owner(`/api/items/${fries}`, "PATCH", { available: false });
    const res = await guest("/api/public/orders", "POST", order({ clientKey: "k4" }));
    assert.equal(res.status, 409);
    assert.ok(res.body.items);
    assert.equal((await live()).length, 1);
  });
  await check("kitchen moves the order, customer sees it, double taps are refused", async () => {
    const [o] = await live();
    assert.equal((await rival(`/api/orders/${o.id}`, "PATCH", { from: "pending", status: "preparing" })).status, 404);
    for (const [from, status] of [["pending", "preparing"], ["preparing", "ready"]]) {
      assert.equal((await kitchen(`/api/orders/${o.id}`, "PATCH", { from, status })).status, 200);
      assert.equal((await guest(`/api/public/orders/${placed}`)).body.status, status);
      assert.equal((await kitchen(`/api/orders/${o.id}`, "PATCH", { from, status })).status, 409);
    }
    assert.equal((await owner("/api/tables/5", "DELETE")).status, 409);
    await kitchen(`/api/orders/${o.id}`, "PATCH", { from: "ready", status: "completed" });
    assert.equal((await live()).length, 0);
  });
  await check("price edits and deletes keep old bills the same", async () => {
    await owner(`/api/items/${burger}`, "PATCH", { name: "New Burger", price: "999", category_id: cat });
    await owner(`/api/items/${fries}`, "DELETE");
    const { body } = await guest(`/api/public/orders/${placed}`);
    assert.deepEqual(body.items.map((i) => [i.name, i.price]), [["Chicken Burger", 55000], ["Fries", 30050]]);
  });
  await check("kitchen login cannot change the menu, cross-site writes are blocked", async () => {
    assert.equal((await kitchen("/api/categories", "POST", { name: "X" })).status, 403);
    assert.equal((await kitchen("/admin")).status, 307);
    assert.equal((await owner("/api/categories", "POST", { name: "X" }, { origin: "http://evil.test" })).status, 403);
  });
  await check("paused kitchen and replaced QR codes stop orders", async () => {
    const next = order({ clientKey: "k5", total: 99900, items: [{ id: burger, quantity: 1 }] });
    await owner("/api/hotel", "PATCH", { accepting: false });
    assert.equal((await guest("/api/public/orders", "POST", next)).status, 409);
    await owner("/api/hotel", "PATCH", { accepting: true });
    await owner("/api/tables/5", "PATCH", { newCode: true });
    assert.equal((await guest("/api/public/orders", "POST", next)).status, 404);
  });
  await check("every dashboard page loads", async () => {
    for (const page of ["/admin", "/admin/menu", "/admin/tables", "/admin/history", "/admin/settings", "/kitchen"]) {
      assert.equal((await owner(page)).status, 200, page);
    }
    assert.match((await owner("/admin/history?table=Table+05")).body.toString(), /Chicken Burger/);
  });
  console.log(`\nAll ${passed} checks passed.`);
} catch (error) {
  failed = true;
  console.error("\nFAILED:", error, "\n--- server log ---\n", log.slice(-3000));
} finally {
  server.kill();
  await new Promise((r) => server.once("exit", r));
  fs.rmSync(DATA_DIR, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
}
process.exit(failed ? 1 : 0);