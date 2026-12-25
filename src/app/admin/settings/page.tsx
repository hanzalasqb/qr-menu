import { all } from "@/lib/db";
import { pageUser } from "@/lib/page-user";
import { SettingsForm } from "./form";

export const metadata = { title: "Settings" };
export default async function Page() {
  const { hotel } = await pageUser();
  const staff = all<{ id: number; name: string; email: string }>("SELECT id,name,email FROM users WHERE hotel_id=? AND role='kitchen' ORDER BY id", hotel.id);
  return <SettingsForm hotel={hotel} staff={staff} />;
}