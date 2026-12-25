import type { ReactNode } from "react";
import { Toaster } from "@/components/ui";
import { pageUser } from "@/lib/page-user";
import { AdminNav } from "./nav";

export default async function AdminLayout({ children }: { children: ReactNode }) {
  const { hotel } = await pageUser();
  return (
    <div className="min-h-dvh lg:grid lg:grid-cols-[15rem_1fr]">
      <AdminNav hotel={hotel.name} logo={hotel.logo} />
      <main className="mx-auto w-full max-w-6xl min-w-0 p-4 pb-28 sm:p-6 lg:p-8">{children}</main>
      <Toaster />
    </div>
  );
}