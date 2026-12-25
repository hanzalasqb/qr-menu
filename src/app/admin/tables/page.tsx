import { headers } from "next/headers";
import { getTables } from "@/lib/data";
import { publicUrl } from "@/lib/net";
import { pageUser } from "@/lib/page-user";
import { TablesEditor } from "./editor";

export const metadata = { title: "Tables and QR codes" };
export default async function Page() {
  const { hotel } = await pageUser();
  return <TablesEditor tables={getTables(hotel.id)} base={await publicUrl(await headers(), hotel.public_url)} />;
}