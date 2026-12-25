"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { call, toast } from "@/components/client";
import { StatusTag } from "@/components/status-tag";
import { useLiveOrders, useNow, waited } from "@/components/use-live-orders";
import type { Live } from "@/lib/data";
import { money, NEXT_STATUS } from "@/lib/format";
import type { Hotel, OrderStatus } from "@/lib/types";

const ACTION: Partial<Record<OrderStatus, string>> = { pending: "Start preparing", preparing: "Mark ready", ready: "Mark served" };
const RANK: OrderStatus[] = ["ready", "pending", "preparing"];

export function LiveOrders({ initial, hotel, tables }: { initial: Live; hotel: Hotel; tables: { id: number; label: string }[] }) {
  const router = useRouter();
  const { orders, stats, connected, skew, move } = useLiveOrders(initial, () => toast("New order received"));
  const now = useNow(skew);
  const [table, setTable] = useState<number | null>(null);
  const shown = table === null ? orders : orders.filter((o) => o.table_id === table);
  const picked = tables.find((t) => t.id === table);

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-3xl font-bold">Orders</h1>
          <p role="status" className="mt-1 flex items-center gap-2 text-sm text-muted">
            <span className={`size-2.5 rounded-full ${connected ? "bg-done" : "bg-new"}`} />
            {connected ? "Live" : "Reconnecting, checking every 3 seconds"}
          </p>
        </div>
        <button className="btn-plain" onClick={async () => {
          try {
            await call("/api/hotel", "PATCH", { accepting: !hotel.accepting });
            router.refresh();
          } catch (e) {
            toast((e as Error).message, true);
          }
        }}>
          {hotel.accepting ? "Pause new orders" : "Start taking orders"}
        </button>
      </div>
      {!hotel.accepting && <p className="mt-4 rounded-xl border border-new bg-new/15 px-4 py-3 font-medium">New orders are paused. Customers can see the menu but cannot order.</p>}

      <dl className="panel mt-5 grid grid-cols-3 divide-x divide-line">
        {[["Sales today", money(stats.sales, hotel.currency)], ["Orders today", stats.orders], ["Open now", orders.length]].map(([label, value]) => (
          <div key={label} className="p-4">
            <dt className="text-sm text-muted">{label}</dt>
            <dd className="num font-display mt-1 text-xl font-bold sm:text-3xl">{value}</dd>
          </div>
        ))}
      </dl>

      <h2 className="font-display mt-8 text-xl font-bold">Tables</h2>
      {tables.length ? (
        <ul className="mt-3 grid grid-cols-[repeat(auto-fill,minmax(8.5rem,1fr))] gap-2">
          {tables.map((t) => {
            const own = orders.filter((o) => o.table_id === t.id);
            const status = RANK.find((s) => own.some((o) => o.status === s));
            return (
              <li key={t.id}>
                <button aria-pressed={table === t.id} onClick={() => setTable(table === t.id ? null : t.id)}
                  className={`flex h-full min-h-28 w-full flex-col items-start rounded-2xl border bg-white p-3 text-left ${table === t.id ? "border-brand ring-2 ring-brand" : "border-line"}`}>
                  <span className="font-bold break-words">{t.label}</span>
                  <span className="mt-auto pt-2">{status ? <StatusTag status={status} /> : <span className="text-sm text-muted">No open order</span>}</span>
                  {own.length > 0 && <span className="num mt-1 text-sm font-semibold">{money(own.reduce((n, o) => n + o.total, 0), hotel.currency)}</span>}
                </button>
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="panel mt-3 p-5">No tables yet. <Link className="font-semibold text-brand underline" href="/admin/tables">Add tables and print their QR codes</Link></p>
      )}

      <div className="mt-8 flex items-center justify-between gap-3">
        <h2 className="font-display text-xl font-bold">{picked ? `Open orders for ${picked.label}` : "Open orders"}</h2>
        {picked && <button className="btn-plain" onClick={() => setTable(null)}>Show all tables</button>}
      </div>
      {!shown.length && <p className="panel mt-3 p-8 text-center text-muted">No open orders. New ones show up here on their own.</p>}
      <ul className="mt-3 grid gap-3 md:grid-cols-2">
        {shown.map((o) => (
          <li key={o.id} className="panel flex flex-col p-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-lg font-bold">{o.table_label}</p>
                <p className="num text-sm text-muted">#{o.order_no} {now !== null && `· ${waited(now, o.created_at)}`}</p>
              </div>
              <StatusTag status={o.status} />
            </div>
            <ul className="my-3 grid gap-1">
              {o.items.map((l, i) => <li key={i}><b className="num">{l.quantity} ×</b> {l.name}</li>)}
            </ul>
            {o.note && <p className="mb-3 rounded-lg bg-new/20 px-3 py-2 font-medium">{o.note}</p>}
            <div className="mt-auto flex items-center justify-between gap-3 border-t border-line pt-3">
              <span className="num font-bold">{money(o.total, hotel.currency)}</span>
              <button className="btn-brand" onClick={() => move(o, NEXT_STATUS[o.status][0])}>{ACTION[o.status]}</button>
            </div>
          </li>
        ))}
      </ul>
    </>
  );
}