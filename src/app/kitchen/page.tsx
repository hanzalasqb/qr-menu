import { getLive } from "@/lib/data";
import { pageUser } from "@/lib/page-user";
import { KitchenBoard } from "./board";

export const metadata = { title: "Kitchen" };
export default async function Page() {
  const { user, hotel } = await pageUser(false);
  return <KitchenBoard initial={getLive(hotel.id)} hotel={hotel.name} currency={hotel.currency} owner={user.role === "owner"} />;
}