import { AuthForm } from "@/components/auth-form";

export const metadata = { title: "Staff login" };
export const dynamic = "force-dynamic";
export default function Page() {
  return <AuthForm canSignup={process.env.SIGNUP !== "off"} />;
}