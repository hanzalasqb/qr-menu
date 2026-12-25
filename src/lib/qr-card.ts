import "server-only";
import path from "node:path";
import { PDFDocument } from "pdf-lib";
import QRCode from "qrcode";
import sharp from "sharp";
import { DATA_DIR } from "./db";
import { textOn } from "./format";
import type { Hotel, Table } from "./types";

const W = 827; // A6 at 200 dpi
const H = 1165;
const esc = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

/** Drawn as an image so any script, Urdu included, prints with the PC's own fonts. */
async function renderCard(hotel: Hotel, table: Table, base: string) {
  const qr = QRCode.create(`${base}/t/${table.token}`, { errorCorrectionLevel: "M" });
  const n = qr.modules.size;
  let dots = "";
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (qr.modules.get(y, x)) dots += `M${x} ${y}h1v1h-1z`;

  const size = 500;
  const left = (W - size) / 2;
  const fit = (s: string, px: number, room: number) => Math.min(px, Math.floor(room / (Math.max(s.length, 1) * 0.58)));
  let logo = "";
  if (hotel.logo) {
    const png = await sharp(path.join(DATA_DIR, "images", `${hotel.logo}-lg.webp`))
      .resize(110, 110, { fit: "inside" }).png().toBuffer().catch(() => null);
    if (png) logo = `<image x="${W / 2 - 55}" y="42" width="110" height="110" href="data:image/png;base64,${png.toString("base64")}"/>`;
  }
  const on = textOn(hotel.theme_color);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" font-family="Segoe UI, Arial, sans-serif" text-anchor="middle">
    <rect width="${W}" height="${H}" fill="#fff"/>
    <rect width="${W}" height="290" fill="${hotel.theme_color}"/>
    ${logo}
    <text x="${W / 2}" y="${logo ? 238 : 172}" font-size="${fit(hotel.name, 66, W - 100)}" font-weight="700" fill="${on}">${esc(hotel.name)}</text>
    <text x="${W / 2}" y="376" font-size="42" font-weight="600" fill="#14201b">Scan to see the menu and order</text>
    <g transform="translate(${left} 420) scale(${size / n})" shape-rendering="crispEdges"><path d="${dots}" fill="#000"/></g>
    <text x="${W / 2}" y="1050" font-size="${fit(table.label, 92, W - 120)}" font-weight="700" fill="#14201b">${esc(table.label)}</text>
    <text x="${W / 2}" y="1112" font-size="28" fill="#55635c">No app needed. Just use your phone camera.</text>
  </svg>`;
  return sharp(Buffer.from(svg)).png({ palette: true }).toBuffer();
}

export async function qrPng(hotel: Hotel, table: Table, base: string) {
  return renderCard(hotel, table, base);
}

/** A4 sheets with four cards each and light cutting lines. */
export async function qrPdf(hotel: Hotel, tables: Table[], base: string) {
  const pdf = await PDFDocument.create();
  pdf.setTitle(`${hotel.name} table QR codes`);
  const [pw, ph] = [595.28, 841.89];
  const pad = 14;
  for (let i = 0; i < tables.length; i += 4) {
    const page = pdf.addPage([pw, ph]);
    const cards = await Promise.all(tables.slice(i, i + 4).map((t) => renderCard(hotel, t, base)));
    for (const [slot, png] of cards.entries()) {
      const image = await pdf.embedPng(png);
      const cellW = pw / 2;
      const cellH = ph / 2;
      const scale = Math.min((cellW - pad * 2) / W, (cellH - pad * 2) / H);
      const x = (slot % 2) * cellW + (cellW - W * scale) / 2;
      const y = ph - (Math.floor(slot / 2) + 1) * cellH + (cellH - H * scale) / 2;
      page.drawImage(image, { x, y, width: W * scale, height: H * scale });
      page.drawRectangle({ x, y, width: W * scale, height: H * scale, borderWidth: 0.4, borderOpacity: 0.35, opacity: 0 });
    }
  }
  return pdf.save();
}