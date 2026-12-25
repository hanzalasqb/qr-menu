import "server-only";
import dgram from "node:dgram";

/** The address phones on the same Wi-Fi can reach. Connecting a UDP socket sends no packets. */
function lanIp(): Promise<string | null> {
  return new Promise((resolve) => {
    const socket = dgram.createSocket("udp4");
    const done = (ip: string | null) => {
      socket.close();
      resolve(ip);
    };
    socket.once("error", () => done(null));
    socket.connect(53, "1.1.1.1", () => done(socket.address().address));
  });
}

/** Base address printed inside the QR codes. */
export async function publicUrl(headers: Headers, override: string | null) {
  if (override) return override;
  const host = headers.get("x-forwarded-host") ?? headers.get("host") ?? "localhost:3000";
  const proto = headers.get("x-forwarded-proto")?.split(",")[0] ?? "http";
  const url = new URL(`${proto}://${host}`);
  if (["localhost", "127.0.0.1", "[::1]"].includes(url.hostname)) url.hostname = (await lanIp()) ?? url.hostname;
  return url.origin;
}