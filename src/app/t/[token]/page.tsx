import type { Metadata } from "next";
import { notFound } from "next/navigation";
import type { CSSProperties } from "react";
import { findTable, getCategories, getHotel, getItems } from "@/lib/data";
import { textOn } from "@/lib/format";
import { MenuApp } from "./menu-app";

type Props = { params: Promise<{ token: string }> };
export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const table = findTable((await params).token);
  return { title: table ? `${getHotel(table.hotel_id).name} menu` : "Menu" };
}

export default async function TablePage({ params }: Props) {
  const { token } = await params;
  const table = findTable(token);
  if (!table) notFound();
  const { public_url: _private, ...hotel } = getHotel(table.hotel_id);
  return (
    <div style={{ "--brand": hotel.theme_color, "--on-brand": textOn(hotel.theme_color) } as CSSProperties}>
      <MenuApp hotel={hotel} table={table.label} token={token} categories={getCategories(hotel.id)} items={getItems(hotel.id)} />
    </div>
  );
}