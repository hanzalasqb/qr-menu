"use client";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { call } from "@/components/client";
import { Confirm, Icon, Toaster } from "@/components/ui";
import { useLiveOrders, useNow, waited } from "@/components/use-live-orders";
import type { Live } from "@/lib/data";
import { clock, money } from "@/lib/format";
import type { Order, OrderStatus } from "@/lib/types";

const COLUMNS: { status: OrderStatus; title: string; empty: string; bar: string; next: OrderStatus; action: string; button: string; back?: OrderStatus }[] = [
  { status: "pending", title: "Pending", empty: "New orders appear here.", bar: "bg-new", next: "preparing", action: "Start preparing", button: "bg-new text-ink" },
  { status: "preparing", title: "Preparing", empty: "Nothing is being prepared.", bar: "bg-cook", next: "ready", action: "Mark ready", button: "bg-[#1f66bf] text-white", back: "pending" },
  { status: "ready", title: "Ready", empty: "Nothing is waiting to be served.", bar: "bg-done", next: "completed", action: "Mark served", button: "bg-[#13774a] text-white", back: "preparing" },
];

export function KitchenBoard({ initial, hotel, currency, owner }: { initial: Live; hotel: string; currency: string; owner: boolean }) {
  const audio = useRef<AudioContext | null>(null);
  const [sound, setSound] = useState(false);
  const [cancelling, setCancelling] = useState<Order | null>(null);

  const ring = useCallback(() => {
    const ctx = audio.current;
    if (!ctx || ctx.state !== "running") return;
    [0, 0.22, 0.44].forEach((at, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.frequency.value = [880, 1108, 1318][i];
      gain.gain.setValueAtTime(0.35, ctx.currentTime + at);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + at + 0.35);
      osc.connect(gain).connect(ctx.destination);
      osc.start(ctx.currentTime + at);
      osc.stop(ctx.currentTime + at + 0.36);
    });
  }, []);
  const { orders, connected, skew, move } = useLiveOrders(initial, ring);
  const now = useNow(skew);
  const pending = orders.filter((o) => o.status === "pending").length;

  useEffect(() => {
    document.title = pending ? `(${pending}) New orders` : "Kitchen";
  }, [pending]);

  return (
    <div className="flex min-h-dvh flex-col bg-[#0f1714] text-white">
      <header className="flex flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3">
        <h1 className="font-display text-2xl font-bold">{hotel} kitchen</h1>
        <p role="status" className="flex items-center gap-2 text-sm text-[#c3cfc9]">
          <span className={`size-2.5 rounded-full ${connected ? "bg-done" : "bg-new"}`} />
          {connected ? "Live" : "Reconnecting, checking every 3 seconds"}
        </p>
        <div className="ml-auto flex flex-wrap gap-2">
          <button
            className={`btn ${sound ? "bg-white/10" : "bg-white text-ink"}`}
            onClick={async () => {
              if (sound) {
                await audio.current?.suspend();
                return setSound(false);
              }
              audio.current ??= new AudioContext();
              await audio.current.resume();
              setSound(true);
              ring();
            }}
          >
            <Icon name={sound ? "sound" : "mute"} /> {sound ? "Sound is on" : "Turn on sound"}
          </button>
          {owner ? (
            <Link className="btn bg-white/10" href="/admin">Dashboard</Link>
          ) : (
            <button className="btn bg-white/10" onClick={async () => window.location.assign((await call("/api/auth/logout", "POST", {})).redirect)}>Log out</button>
          )}
        </div>
      </header>

      <main className="grid flex-1 items-start gap-4 p-4 pt-1 md:grid-cols-3">
        {COLUMNS.map((col) => {
          const list = orders.filter((o) => o.status === col.status);
          return (
            <section key={col.status} aria-label={col.title}>
              <h2 className="flex items-center gap-2.5 pb-3 text-xl font-bold">
                <span className={`h-5 w-2 rounded-full ${col.bar}`} /> {col.title} <span className="num text-[#c3cfc9]">{list.length}</span>
              </h2>
              {!list.length && <p className="rounded-2xl border border-dashed border-white/25 px-4 py-8 text-center text-[#c3cfc9]">{col.empty}</p>}
              <ul className="grid gap-3">
                {list.map((order) => {
                  const late = now !== null && order.status !== "ready" && now - order.created_at > 20 * 60_000;
                  return (
                    <li key={order.id} className="overflow-hidden rounded-2xl bg-white text-ink">
                      <div className={`h-1.5 ${col.bar}`} />
                      <div className="p-4">
                        <div className="flex items-start justify-between gap-3">
                          <div>
                            <p className="font-display text-3xl leading-none font-bold break-words">{order.table_label}</p>
                            <p className="num mt-1.5 text-muted" suppressHydrationWarning>#{order.order_no} at {clock(order.created_at)}</p>
                          </div>
                          <p className={`num rounded-lg px-2.5 py-1 font-bold whitespace-nowrap ${late ? "bg-danger text-white" : "bg-paper"}`}>{waited(now, order.created_at)}</p>
                        </div>
                        <ul className="mt-3 divide-y divide-line border-y border-line">
                          {order.items.map((line, i) => (
                            <li key={i} className="flex gap-3 py-2 text-lg leading-snug">
                              <b className="num w-9 shrink-0">{line.quantity} ×</b> <span className="font-medium">{line.name}</span>
                            </li>
                          ))}
                        </ul>
                        {order.note && <p className="mt-3 rounded-lg bg-new/25 px-3 py-2 font-semibold">{order.note}</p>}
                        <p className="num mt-3 text-muted">Total: {money(order.total, currency)}</p>
                        <MoveButton className={`btn mt-3 h-14 w-full text-lg ${col.button}`} onClick={() => move(order, col.next)}>{col.action}</MoveButton>
                        <div className="mt-1 flex justify-between">
                          {col.back ? <MoveButton className="btn px-2 text-muted underline" onClick={() => move(order, col.back!)}>Move back</MoveButton> : <span />}
                          {order.status !== "ready" && <button className="btn px-2 text-danger underline" onClick={() => setCancelling(order)}>Cancel order</button>}
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ul>
            </section>
          );
        })}
      </main>
      {cancelling && (
        <Confirm title={`Cancel order #${cancelling.order_no}?`} text={`${cancelling.table_label} will see that the order was cancelled.`} action="Cancel order"
          onClose={() => setCancelling(null)} onYes={() => move(orders.find((o) => o.id === cancelling.id) ?? cancelling, "cancelled")} />
      )}
      <Toaster />
    </div>
  );
}

function MoveButton({ onClick, ...rest }: { onClick: () => Promise<void>; className: string; children: React.ReactNode }) {
  const [busy, setBusy] = useState(false);
  return <button {...rest} disabled={busy} onClick={async () => { setBusy(true); await onClick(); setBusy(false); }} />;
}