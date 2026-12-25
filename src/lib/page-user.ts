import "server-only";
import { redirect } from "next/navigation";
import { currentUser } from "./auth";
import { getHotel } from "./data";

export async function pageUser(ownerOnly = true) {
  const user = await currentUser();
  if (!user) redirect("/login");
  if (ownerOnly && user.role !== "owner") redirect("/kitchen");
  return { user, hotel: getHotel(user.hotel_id) };
}