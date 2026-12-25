import { getLive, getTables } from "@/lib/data";
import { pageUser } from "@/lib/page-user";
import { LiveOrders } from "./live-orders";

export const metadata = { title: "Orders" };
export default async function Page() {
  const { hotel } = await pageUser();
  return <LiveOrders initial={getLive(hotel.id)} hotel={hotel} tables={getTables(hotel.id).map(({ id, label }) => ({ id, label }))} />;
}