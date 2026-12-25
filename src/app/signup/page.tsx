import { redirect } from "next/navigation";
import { AuthForm } from "@/components/auth-form";

export const metadata = { title: "Set up your hotel" };
export const dynamic = "force-dynamic";
export default function Page() {
  if (process.env.SIGNUP === "off") redirect("/login");
  return <AuthForm signup />;
}