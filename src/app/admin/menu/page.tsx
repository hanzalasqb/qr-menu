import { getCategories, getItems } from "@/lib/data";
import { pageUser } from "@/lib/page-user";
import { MenuEditor } from "./editor";

export const metadata = { title: "Menu" };
export default async function Page() {
  const { hotel } = await pageUser();
  return <MenuEditor categories={getCategories(hotel.id)} items={getItems(hotel.id)} currency={hotel.currency} />;
}