import { redirect } from "next/navigation";
import { currentUser } from "@/lib/auth";

export default async function Home() {
  const user = await currentUser();
  redirect(!user ? "/login" : user.role === "owner" ? "/admin" : "/kitchen");
}