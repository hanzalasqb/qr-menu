"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { call } from "@/components/client";
import { Icon, type IconName } from "@/components/ui";
import { imageUrl } from "@/lib/format";

const LINKS: { href: string; label: string; icon: IconName }[] = [
  { href: "/admin", label: "Orders", icon: "orders" },
  { href: "/admin/menu", label: "Menu", icon: "menu" },
  { href: "/admin/tables", label: "Tables", icon: "qr" },
  { href: "/admin/history", label: "History", icon: "history" },
  { href: "/admin/settings", label: "Settings", icon: "settings" },
];

export function AdminNav({ hotel, logo }: { hotel: string; logo: string | null }) {
  const path = usePathname();
  const logout = async () => window.location.assign((await call("/api/auth/logout", "POST", {})).redirect);
  const extra = "flex min-h-11 items-center gap-3 rounded-xl px-3 font-semibold hover:bg-paper";
  return (
    <aside className="border-line bg-white lg:sticky lg:top-0 lg:flex lg:h-dvh lg:flex-col lg:border-r lg:p-4">
      <div className="flex items-center gap-3 border-b border-line px-4 py-3 lg:border-0 lg:px-2 lg:pb-6">
        {logo && <img src={imageUrl(logo, "lg")} alt="" className="size-10 rounded-lg object-contain" />}
        <p className="font-display min-w-0 flex-1 text-lg leading-tight font-bold break-words">{hotel}</p>
        <Link href="/kitchen" className="btn px-2 underline lg:hidden">Kitchen</Link>
      </div>
      <nav aria-label="Dashboard" className="fixed inset-x-0 bottom-0 z-20 grid grid-cols-5 border-t border-line bg-white pb-[env(safe-area-inset-bottom)] lg:static lg:flex lg:flex-col lg:gap-1 lg:border-0">
        {LINKS.map((l) => {
          const active = path === l.href;
          return (
            <Link key={l.href} href={l.href} aria-current={active ? "page" : undefined}
              className={`flex min-h-14 flex-col items-center justify-center gap-0.5 text-xs font-semibold lg:min-h-11 lg:flex-row lg:justify-start lg:gap-3 lg:rounded-xl lg:px-3 lg:text-base ${active ? "text-brand lg:bg-brand lg:text-on-brand" : "text-muted lg:text-ink lg:hover:bg-paper"}`}>
              <Icon name={l.icon} /> {l.label}
            </Link>
          );
        })}
      </nav>
      <div className="hidden lg:mt-auto lg:grid lg:gap-1">
        <Link href="/kitchen" className={extra}><Icon name="kitchen" /> Kitchen screen</Link>
        <button onClick={logout} className={extra}><Icon name="logout" /> Log out</button>
      </div>
    </aside>
  );
}