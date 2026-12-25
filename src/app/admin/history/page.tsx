import { StatusTag } from "@/components/status-tag";
import { getOrderHistory, getTables } from "@/lib/data";
import { clock, money, STATUS_LABEL } from "@/lib/format";
import { pageUser } from "@/lib/page-user";
import type { OrderStatus } from "@/lib/types";

export const metadata = { title: "Order history" };
const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const { hotel } = await pageUser();
  const query = await searchParams;
  const read = (key: string) => (typeof query[key] === "string" ? (query[key] as string) : "");
  const valid = /^\d{4}-\d{2}-\d{2}$/.test(read("date")) && !Number.isNaN(new Date(`${read("date")}T00:00`).getTime());
  const date = valid ? read("date") : iso(new Date());
  const start = new Date(`${date}T00:00`);
  const end = new Date(start);
  end.setDate(end.getDate() + 1);
  const table = read("table");
  const status = read("status");
  const orders = getOrderHistory(hotel.id, start.getTime(), end.getTime(), status, table);
  const sales = orders.filter((o) => o.status !== "cancelled").reduce((n, o) => n + o.total, 0);

  return (
    <>
      <h1 className="font-display text-3xl font-bold">Order history</h1>
      <form className="panel mt-5 grid gap-3 p-4 sm:grid-cols-[1fr_1fr_1fr_auto] sm:items-end">
        <div><label className="label" htmlFor="date">Date</label><input key={date} className="field" type="date" id="date" name="date" defaultValue={date} /></div>
        <div>
          <label className="label" htmlFor="table">Table</label>
          <select key={table} className="field" id="table" name="table" defaultValue={table}>
            <option value="">All tables</option>
            {getTables(hotel.id).map((t) => <option key={t.id}>{t.label}</option>)}
          </select>
        </div>
        <div>
          <label className="label" htmlFor="status">Status</label>
          <select key={status} className="field" id="status" name="status" defaultValue={status}>
            <option value="">All</option>
            {(Object.keys(STATUS_LABEL) as OrderStatus[]).map((s) => <option key={s} value={s}>{STATUS_LABEL[s]}</option>)}
          </select>
        </div>
        <button className="btn-brand">Show orders</button>
      </form>

      <p className="mt-6 text-lg"><b className="num">{orders.length}</b> orders, <b className="num">{money(sales, hotel.currency)}</b> in sales (cancelled orders not counted)</p>
      {orders.length === 500 && <p className="mt-1 text-muted">Only the newest 500 are shown. Pick a table to narrow it down.</p>}
      {!orders.length && <p className="panel mt-4 p-8 text-center text-muted">No orders match. Try another date or table.</p>}
      <ul className="mt-4 grid gap-2">
        {orders.map((o) => (
          <li key={o.id}>
            <details className="panel group">
              <summary className="grid min-h-14 list-none grid-cols-[4.5rem_1fr_auto] items-center gap-3 px-4 py-2 sm:grid-cols-[4.5rem_5rem_1fr_7rem_auto]">
                <b className="num">#{o.order_no}</b>
                <span className="num hidden text-muted sm:block">{clock(o.created_at)}</span>
                <span className="min-w-0 break-words">{o.table_label}</span>
                <span className="num hidden text-right font-semibold sm:block">{money(o.total, hotel.currency)}</span>
                <StatusTag status={o.status} />
              </summary>
              <div className="border-t border-line px-4 py-3">
                <ul>
                  {o.items.map((l, i) => (
                    <li key={i} className="flex justify-between py-1"><span><b className="num">{l.quantity} ×</b> {l.name}</span><span className="num">{money(l.price * l.quantity, hotel.currency)}</span></li>
                  ))}
                </ul>
                {o.note && <p className="mt-2 text-muted">Note: {o.note}</p>}
                <p className="num mt-2 flex justify-between border-t border-line pt-2 font-bold"><span>Total, ordered at {clock(o.created_at)}</span><span>{money(o.total, hotel.currency)}</span></p>
              </div>
            </details>
          </li>
        ))}
      </ul>
    </>
  );
}