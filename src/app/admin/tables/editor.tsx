"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { call, toast } from "@/components/client";
import { Confirm, Icon, Sheet } from "@/components/ui";
import type { Table } from "@/lib/types";

export function TablesEditor({ tables, base }: { tables: Table[]; base: string }) {
  const router = useRouter();
  const [open, setOpen] = useState<Table | null>(null);
  const [ask, setAsk] = useState<{ title: string; text: string; action: string; run: () => Promise<unknown> } | null>(null);

  const send = async (url: string, method: string, data: unknown, message: string) => {
    try {
      await call(url, method, data);
      toast(message);
      setOpen(null);
      router.refresh();
      return true;
    } catch (e) {
      toast((e as Error).message, true);
      return false;
    }
  };

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-display text-3xl font-bold">Tables and QR codes</h1>
        {tables.length > 0 && <a className="btn-brand" href="/api/tables/pdf" target="_blank"><Icon name="print" /> Print all as PDF</a>}
      </div>
      <p className="panel mt-5 px-4 py-3">
        The QR codes open <b className="break-all">{base}</b>. Phones must be able to reach this address, so on a local setup they need the same Wi-Fi.
        If the address changes, print the codes again. <Link href="/admin/settings" className="font-semibold text-brand underline">Set a fixed address</Link>
      </p>

      <div className="mt-5 grid gap-3 md:grid-cols-2">
        <form className="panel flex items-end gap-3 p-4" onSubmit={async (e) => {
          e.preventDefault();
          await send("/api/tables", "POST", { count: new FormData(e.currentTarget).get("count") }, "Tables added");
        }}>
          <div className="flex-1"><label className="label" htmlFor="count">Add several tables</label><input className="field num" id="count" name="count" type="number" min={1} max={100} defaultValue={5} required /></div>
          <button className="btn-plain">Add tables</button>
        </form>
        <form className="panel flex items-end gap-3 p-4" onSubmit={async (e) => {
          e.preventDefault();
          const form = e.currentTarget;
          if (await send("/api/tables", "POST", { label: new FormData(form).get("label") }, "Table added")) form.reset();
        }}>
          <div className="flex-1"><label className="label" htmlFor="label">Add one with a name</label><input className="field" id="label" name="label" placeholder="Family Hall 1" maxLength={24} required /></div>
          <button className="btn-plain">Add table</button>
        </form>
      </div>

      <ul className="panel mt-5 divide-y divide-line">
        {!tables.length && <li className="p-8 text-center text-muted">No tables yet. Add some above and each one gets its own QR code.</li>}
        {tables.map((t) => (
          <li key={t.id} className="flex flex-wrap items-center gap-2 p-3">
            <p className="min-w-32 flex-1 pl-1 text-lg font-semibold break-words">{t.label}</p>
            <button className="btn-plain" onClick={() => setOpen(t)}><Icon name="qr" /> View</button>
            <a className="btn-plain" href={`/api/tables/pdf?id=${t.id}`} target="_blank"><Icon name="print" /> Print</a>
          </li>
        ))}
      </ul>

      {open && !ask && (
        <Sheet title={open.label} onClose={() => setOpen(null)}>
          <div className="grid gap-4 p-5">
            <img src={`/api/tables/${open.id}/qr?${open.token.slice(0, 6)}`} alt={`QR card for ${open.label}`} width={827} height={1165} className="mx-auto h-auto w-60 rounded-xl border border-line" />
            <a className="btn-plain" href={`${base}/t/${open.token}`} target="_blank"><Icon name="external" /> Open this table's menu</a>
            <form className="flex items-end gap-3" onSubmit={(e) => {
              e.preventDefault();
              send(`/api/tables/${open.id}`, "PATCH", { label: new FormData(e.currentTarget).get("label") }, "Table renamed");
            }}>
              <div className="flex-1"><label className="label" htmlFor="rename">Table name</label><input className="field" id="rename" name="label" defaultValue={open.label} maxLength={24} required /></div>
              <button className="btn-plain">Rename</button>
            </form>
            <div className="grid grid-cols-2 gap-3 border-t border-line pt-4">
              <button className="btn-plain" onClick={() => setAsk({
                title: `New code for ${open.label}?`, text: "The printed QR on this table stops working at once. Print and place the new one.", action: "Make new code",
                run: () => send(`/api/tables/${open.id}`, "PATCH", { newCode: true }, "New QR code ready. Print it now."),
              })}><Icon name="refresh" /> New code</button>
              <button className="btn-plain text-danger" onClick={() => setAsk({
                title: `Delete ${open.label}?`, text: "Its QR code stops working. Old orders stay in history.", action: "Delete table",
                run: () => send(`/api/tables/${open.id}`, "DELETE", undefined, "Table deleted"),
              })}><Icon name="trash" /> Delete</button>
            </div>
          </div>
        </Sheet>
      )}
      {ask && <Confirm {...ask} onYes={ask.run} onClose={() => setAsk(null)} />}
    </>
  );
}