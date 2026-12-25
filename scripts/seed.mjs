// Creates one demo hotel with a menu, drawn pictures, 5 tables and two logins.
// Safe to run again: it stops if the demo hotel already exists.
import { createHmac, randomBytes, randomUUID, scryptSync } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import sharp from "sharp";

const DATA = path.resolve(process.env.DATA_DIR ?? "data");
fs.mkdirSync(path.join(DATA, "images"), { recursive: true });
const db = new DatabaseSync(path.join(DATA, "app.db"));
db.exec("PRAGMA journal_mode=WAL; PRAGMA foreign_keys=ON; PRAGMA busy_timeout=5000;");
db.exec(fs.readFileSync("db/schema.sql", "utf8"));
const OWNER = "owner@demo.test";
if (db.prepare("SELECT 1 FROM users WHERE email=?").get(OWNER)) {
  console.log("Demo hotel already exists. Nothing changed.");
  process.exit(0);
}

let s = 7;
const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
const spread = (n, r, draw, cx = 50, cy = 50) =>
  Array.from({ length: n }, () => {
    const a = rnd() * Math.PI * 2;
    const d = Math.sqrt(rnd()) * r;
    return draw(cx + Math.cos(a) * d, cy + Math.sin(a) * d, rnd() * 180);
  }).join("");
const plate = `<circle cx="51" cy="53" r="40" fill="#000" opacity=".18"/><circle cx="50" cy="50" r="40" fill="#fff"/><circle cx="50" cy="50" r="32" fill="#eef0ee"/>`;
const leaf = (x, y, a) => `<ellipse cx="${x}" cy="${y}" rx="2.6" ry="1.2" fill="#3f9b45" transform="rotate(${a} ${x} ${y})"/>`;
const burger = (patty, extra) => `<ellipse cx="50" cy="82" rx="34" ry="4" fill="#000" opacity=".18"/>
  <path d="M20 66h60v6a9 9 0 01-9 9H29a9 9 0 01-9-9z" fill="#d98f3c"/><rect x="17" y="56" width="66" height="11" rx="5.500" fill="${patty}"/>${extra}
  <path d="M16 50c4-4 7 3 11 0s7 3 11 0 7 3 12 0 7 3 11 0 7 3 11 0 8 0 12 0v3c-4 5-8 0-12 3s-7-2-11 1-7-3-11 0-8-3-12 0-7-3-11 0-9 0-11-3z" fill="#69b13f"/>
  <path d="M18 47c0-18 14-28 32-28s32 10 32 28z" fill="#e6a04a"/><path d="M26 38c3-8 10-12 17-13" stroke="#f6c986" stroke-width="3" stroke-linecap="round" fill="none"/>
  ${[[40, 29], [52, 25], [63, 31], [57, 37], [46, 38], [70, 40]].map(([x, y]) => `<ellipse cx="${x}" cy="${y}" rx="1.800" ry="1.100" fill="#fff3d6"/>`).join("")}`;
const glass = (liquid, extra) => `<ellipse cx="50" cy="88" rx="22" ry="3" fill="#000" opacity=".18"/><path d="M31 18h38l-5 68a3 3 0 01-3 3H39a3 3 0 01-3-3z" fill="#fff" opacity=".55"/>
  <path d="M33 30h34l-4 54a2 2 0 01-2 2H39a2 2 0 01-2-2z" fill="${liquid}"/>${extra}<path d="M57 8l-8 60" stroke="#e8483f" stroke-width="3.500" stroke-linecap="round"/><path d="M38 36l3 40" stroke="#fff" stroke-width="2" opacity=".5" stroke-linecap="round"/>`;
const cube = (x, y, a) => `<rect x="${x}" y="${y}" width="9" height="9" rx="2" fill="#fff" opacity=".55" transform="rotate(${a} ${x + 4} ${y + 4})"/>`;

const art = {
  chickenBurger: ["#f7c948", burger("#c9762b", `<path d="M20 56h60l-10 7-8-5-10 6-9-6-9 5z" fill="#ffd34d"/>`)],
  beefBurger: ["#8fc7c0", burger("#5b3222", `<rect x="21" y="52" width="58" height="5" rx="2.500" fill="#d8402f"/>`)],
  fries: ["#e2574c", `<ellipse cx="50" cy="88" rx="26" ry="3" fill="#000" opacity=".18"/>${Array.from({ length: 13 }, (_, i) => `<rect x="${26 + i * 3.6}" y="${16 + rnd() * 16}" width="5" height="50" rx="1" fill="${i % 2 ? "#ffd65c" : "#f5bd35"}" transform="rotate(${(i - 6) * 2.2} ${28 + i * 3.6} 70)"/>`).join("")}<path d="M24 46c14 9 38 9 52 0l-6 40a3 3 0 01-3 2H33a3 3 0 01-3-2z" fill="#fff"/><path d="M28 70l2 16a3 3 0 003 2h34a3 3 0 003-2l2-16c-13 6-31 6-44 0z" fill="#c22f27"/>`],
  karahi: ["#f0b56a", `<rect x="2" y="44" width="16" height="12" rx="6" fill="#2b2b2d"/><rect x="82" y="44" width="16" height="12" rx="6" fill="#2b2b2d"/><circle cx="51" cy="53" r="38" fill="#000" opacity=".18"/><circle cx="50" cy="50" r="38" fill="#2b2b2d"/><circle cx="50" cy="50" r="32" fill="#c5401c"/>${spread(26, 29, (x, y) => `<circle cx="${x}" cy="${y}" r="${1 + rnd() * 2.500}" fill="#ea7a2c" opacity=".7"/>`)}${[[38, 40, 20], [60, 38, 100], [50, 58, 60], [34, 60, 140], [66, 58, 10]].map(([x, y, a]) => `<ellipse cx="${x}" cy="${y}" rx="10" ry="7" fill="#9c4a1a" transform="rotate(${a} ${x} ${y})"/><ellipse cx="${x - 2}" cy="${y - 2}" rx="5" ry="2.500" fill="#d3803d" transform="rotate(${a} ${x} ${y})"/>`).join("")}${spread(16, 27, leaf)}${spread(6, 24, (x, y, a) => `<rect x="${x}" y="${y}" width="9" height="1.300" fill="#ffe28a" transform="rotate(${a} ${x} ${y})"/>`)}`],
  biryani: ["#2f7d6b", `${plate}${spread(420, 28, (x, y, a) => `<rect x="${x}" y="${y}" width="4.600" height="1.300" rx=".6" fill="${["#fff6de", "#f9b233", "#f4d58a", "#e98a1c"][Math.floor(rnd() * 4)]}" transform="rotate(${a} ${x} ${y})"/>`)}${[[42, 42, 30], [60, 48, 110], [46, 62, 70]].map(([x, y, a]) => `<ellipse cx="${x}" cy="${y}" rx="9" ry="6" fill="#a5521f" transform="rotate(${a} ${x} ${y})"/><ellipse cx="${x - 1}" cy="${y - 1.500}" rx="5" ry="2" fill="#d88845" transform="rotate(${a} ${x} ${y})"/>`).join("")}${spread(14, 25, leaf)}`],
  kebab: ["#efd9b4", `${plate}${[34, 46, 58].map((y) => `<rect x="14" y="${y + 2.500}" width="74" height="1.600" fill="#b9b9b9"/><rect x="24" y="${y - 1}" width="50" height="8.500" rx="4.200" fill="#7d3c1c"/>${[30, 40, 50, 60].map((x) => `<rect x="${x}" y="${y}" width="3" height="6.500" rx="1.500" fill="#4e2310" transform="rotate(20 ${x} ${y})"/>`).join("")}`).join("")}${spread(5, 7, (x, y) => `<circle cx="${x}" cy="${y}" r="3.500" fill="none" stroke="#c65a8b" stroke-width="1.300"/>`, 42, 73)}${spread(9, 6, leaf, 60, 73)}`],
  naan: ["#5b6f8f", `${plate}<path d="M50 20c16 4 24 22 20 38-3 14-14 20-24 17-13-3-19-18-15-32 3-12 9-21 19-23z" fill="#ecc68a"/>${spread(20, 20, (x, y) => `<ellipse cx="${x}" cy="${y}" rx="${1.500 + rnd() * 2.500}" ry="${1 + rnd() * 1.500}" fill="#a8672c" opacity=".7"/>`, 50, 48)}${spread(12, 18, leaf, 50, 48)}`],
  pizza: ["#3d8f6e", `<circle cx="51" cy="53" r="40" fill="#000" opacity=".18"/><circle cx="50" cy="50" r="40" fill="#d99a4a"/><circle cx="50" cy="50" r="35" fill="#cf3f26"/><circle cx="50" cy="50" r="33" fill="#ffd166"/>${[[36, 36], [58, 30], [70, 50], [50, 50], [32, 58], [56, 70]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="6" fill="#fff4d8"/><circle cx="${x + 6}" cy="${y + 7}" r="4" fill="#d8402f"/>`).join("")}${spread(12, 28, leaf)}<path d="M50 10v80M10 50h80M22 22l56 56M78 22L22 78" stroke="#b8752c" stroke-width=".7"/>`],
  cola: ["#f3b0a5", glass("#4a2113", cube(39, 34, 12) + cube(52, 40, -15) + cube(42, 48, 30))],
  lemonade: ["#f6e27a", glass("#a9d86e", cube(39, 34, 12) + cube(51, 44, -15) + spread(9, 12, leaf, 50, 58) + `<circle cx="68" cy="22" r="10" fill="#fff"/><circle cx="68" cy="22" r="8.500" fill="#cfe86b"/><path d="M68 14v16M60 22h16M62 16l12 12M74 16L62 28" stroke="#fff"/>`)],
  chai: ["#a9c4b1", `<circle cx="51" cy="54" r="38" fill="#000" opacity=".15"/><circle cx="50" cy="50" r="38" fill="#fff"/><circle cx="50" cy="50" r="29" fill="#e2e7e4"/><rect x="70" y="44" width="20" height="11" rx="5.500" fill="#fff" stroke="#cfd6d2"/><circle cx="50" cy="50" r="25" fill="#fff"/><circle cx="50" cy="50" r="22" fill="#b5713a"/><path d="M36 48a15 15 0 0118-12" stroke="#dba36c" stroke-width="2.500" fill="none" stroke-linecap="round"/>`],
  gulab: ["#7b3f61", `${plate}<circle cx="50" cy="50" r="28" fill="#f0c169" opacity=".6"/>${[[40, 42], [60, 42], [50, 60]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="11.500" fill="#7a3413"/><ellipse cx="${x - 3}" cy="${y - 4}" rx="4" ry="2.500" fill="#d08a52"/>`).join("")}${spread(16, 24, (x, y, a) => `<rect x="${x}" y="${y}" width="3" height="1.200" fill="#8fbf4d" transform="rotate(${a} ${x} ${y})"/>`)}`],
};
const svg = ([bg, inner]) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="1000" height="1000"><rect width="100" height="100" fill="${bg}"/>${inner}</svg>`;
const logo = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="600" height="600"><rect width="100" height="100" rx="20" fill="#fff"/><path d="M14 52h72v6a24 24 0 01-24 24H38a24 24 0 01-24-24z" fill="#0b6b4f"/><path d="M36 42c-6-8 6-12 0-22M50 42c-6-8 6-12 0-22M64 42c-6-8 6-12 0-22" stroke="#f5b301" stroke-width="5" fill="none" stroke-linecap="round"/></svg>`;

const now = Date.now();
const add = (sql, ...args) => Number(db.prepare(sql).run(...args).lastInsertRowid);
const hash = (p) => {
  const salt = randomBytes(16);
  return `${salt.toString("hex")}:${scryptSync(p, salt, 64).toString("hex")}`;
};
const picture = async (hotelId, source) => {
  const name = `${hotelId}-${randomUUID()}`;
  await Promise.all([["sm", 320, 76], ["lg", 1000, 80]].map(([size, px, quality]) =>
    sharp(Buffer.from(source)).resize(px, px).webp({ quality }).toFile(path.join(DATA, "images", `${name}-${size}.webp`))));
  return name;
};

const menu = {
  Burgers: [
    ["Chicken Burger", "Crispy chicken fillet, cheese, lettuce and garlic mayo in a toasted bun.", 550, "chickenBurger"],
    ["Beef Burger", "Grilled beef patty with tomato, lettuce and house sauce.", 690, "beefBurger"],
    ["French Fries", "Golden, salted and served hot.", 300, "fries"],
  ],
  "Desi Specials": [
    ["Chicken Karahi (Half)", "Cooked to order with tomatoes, green chilli and ginger. Serves two.", 1450, "karahi"],
    ["Chicken Biryani", "Long grain rice layered with spiced chicken. Comes with raita.", 480, "biryani"],
    ["Seekh Kebab (4 pcs)", "Charcoal grilled beef skewers with onion and mint.", 720, "kebab"],
    ["Garlic Naan", "Fresh from the tandoor with garlic butter.", 120, "naan"],
  ],
  Pizza: [["Margherita Pizza", "Tomato sauce, mozzarella and basil. Medium, 10 inch.", 1250, "pizza"]],
  Drinks: [
    ["Cold Drink", "Chilled cola, 345 ml.", 150, "cola"],
    ["Mint Lemonade", "Fresh lemon, mint and crushed ice.", 280, "lemonade"],
    ["Doodh Patti Chai", "Strong tea slow cooked in milk.", 160, "chai"],
  ],
  Desserts: [["Gulab Jamun (3 pcs)", "Warm, soft and soaked in cardamom syrup.", 260, "gulab"]],
};

const hotelId = add("INSERT INTO hotels (name,tagline,theme_color,created_at) VALUES (?,?,?,?)", "Zaiqa House", "Desi food, burgers and fresh drinks", "#0b6b4f", now);
db.prepare("UPDATE hotels SET logo=? WHERE id=?").run(await picture(hotelId, logo), hotelId);
let position = 0;
for (const [category, items] of Object.entries(menu)) {
  const categoryId = add("INSERT INTO categories (hotel_id,name,position) VALUES (?,?,?)", hotelId, category, ++position);
  for (const [name, description, rupees, key] of items) {
    add("INSERT INTO menu_items (hotel_id,category_id,name,description,price,image,created_at) VALUES (?,?,?,?,?,?,?)",
      hotelId, categoryId, name, description, rupees * 100, await picture(hotelId, svg(art[key])), now);
  }
}
// With DEMO_SECRET set, table codes are the same after every reset, so printed QR codes keep working.
const secret = process.env.DEMO_SECRET;
const code = (n) =>
  (secret ? createHmac("sha256", secret).update(`table-${n}`).digest().subarray(0, 16) : randomBytes(16)).toString("base64url");
for (let n = 1; n <= 5; n++) {
  const id = add("INSERT INTO tables (hotel_id,label,created_at) VALUES (?,?,?)", hotelId, `Table ${String(n).padStart(2, "0")}`, now);
  add("INSERT INTO qr_codes (table_id,token,created_at) VALUES (?,?,?)", id, code(n), now);
}
// Random passwords, because this server is open to everyone on the same Wi-Fi.
const passwords = [process.env.DEMO_OWNER_PASSWORD, process.env.DEMO_KITCHEN_PASSWORD].map((p) => p || randomBytes(6).toString("hex"));
const user = "INSERT INTO users (hotel_id,email,name,role,password_hash,created_at) VALUES (?,?,?,?,?,?)";
add(user, hotelId, OWNER, "Demo owner", "owner", hash(passwords[0]), now);
add(user, hotelId, "kitchen@demo.test", "Demo kitchen", "kitchen", hash(passwords[1]), now);
fs.writeFileSync(path.join(DATA, "demo-login.txt"),
  `Demo hotel logins\r\n\r\nOwner (dashboard)\r\n  Email:    ${OWNER}\r\n  Password: ${passwords[0]}\r\n\r\nKitchen screen\r\n  Email:    kitchen@demo.test\r\n  Password: ${passwords[1]}\r\n`);
console.log("Demo hotel created. Logins are in data/demo-login.txt");