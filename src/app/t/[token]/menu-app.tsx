"use client";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ApiError, call } from "@/components/client";
import { Icon, Sheet, Stepper } from "@/components/ui";
import { imageUrl, money, STATUS_LABEL } from "@/lib/format";
import type { Category, Hotel, MenuItem, OrderLine, OrderStatus } from "@/lib/types";

type Cart = Record<number, number>;
type Tracked = { token: string; order_no: number; status: OrderStatus; total: number; note: string; items: OrderLine[] };
type Saved = { token: string; at: number };

const HOURS_12 = 12 * 3600_000;
const load = <T,>(key: string, fallback: T): T => {
  try {
    return (JSON.parse(localStorage.getItem(key) ?? "null") as T) ?? fallback;
  } catch {
    return fallback;
  }
};
const save = (key: string, value: unknown) => {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {}
};
// crypto.randomUUID is missing on plain http pages, which is what phones open on local Wi-Fi.
const newKey = () => Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) => b.toString(16).padStart(2, "0")).join("");

export function MenuApp(props: { hotel: Omit<Hotel, "public_url">; table: string; token: string; categories: Category[]; items: MenuItem[] }) {
  const { hotel, table, token } = props;
  const [menu, setMenu] = useState({ categories: props.categories, items: props.items });
  const [cart, setCart] = useState<Cart>({});
  const [note, setNote] = useState("");
  const [open, setOpen] = useState<MenuItem | null>(null);
  const [cartOpen, setCartOpen] = useState(false);
  const [viewing, setViewing] = useState<string | null>(null);
  const [saved, setSaved] = useState<Saved[]>([]);
  const [tracked, setTracked] = useState<Tracked[]>([]);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const [ready, setReady] = useState(false);
  const orderKey = useRef<string | null>(null);

  useEffect(() => {
    setCart(load<Cart>(`cart:${token}`, {}));
    setSaved(load<Saved[]>(`orders:${token}`, []).filter((o) => Date.now() - o.at < HOURS_12));
    setReady(true);
  }, [token]);
  useEffect(() => {
    if (ready) save(`cart:${token}`, cart);
  }, [cart, ready, token]);

  const lines = useMemo(
    () => menu.items.filter((i) => i.available && cart[i.id] > 0).map((item) => ({ item, quantity: cart[item.id] })),
    [menu.items, cart],
  );
  const count = lines.reduce((n, l) => n + l.quantity, 0);
  const total = lines.reduce((n, l) => n + l.quantity * l.item.price, 0);
  const price = (n: number) => money(n, hotel.currency);

  const setQuantity = (id: number, quantity: number) => {
    orderKey.current = null;
    setError("");
    setCart((c) => {
      const next = { ...c, [id]: Math.min(quantity, 50) };
      if (quantity <= 0) delete next[id];
      return next;
    });
  };

  const refresh = useCallback(async () => {
    if (!saved.length || document.hidden) return;
    const results = await Promise.all(
      saved.map((s) => call<Omit<Tracked, "token">>(`/api/public/orders/${s.token}`).then((o) => ({ ...o, token: s.token })).catch(() => null)),
    );
    setTracked((old) => results.map((r, i) => r ?? old.find((o) => o.token === saved[i].token)).filter((o) => !!o));
  }, [saved]);
  useEffect(() => {
    refresh();
    const timer = setInterval(refresh, 4000);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, [refresh]);

  async function placeOrder() {
    setSending(true);
    setError("");
    orderKey.current ??= newKey();
    try {
      const { order } = await call<{ order: string }>("/api/public/orders", "POST", {
        token, note, total, clientKey: orderKey.current, items: lines.map((l) => ({ id: l.item.id, quantity: l.quantity })),
      });
      orderKey.current = null;
      const next = [{ token: order, at: Date.now() }, ...saved.filter((s) => s.token !== order)];
      setSaved(next);
      save(`orders:${token}`, next);
      setCart({});
      setNote("");
      setCartOpen(false);
      setViewing(order);
    } catch (e) {
      const problem = e as ApiError;
      if (problem.data?.items) {
        setMenu({ categories: problem.data.categories, items: problem.data.items });
        orderKey.current = null;
      }
      setError(problem.message);
    } finally {
      setSending(false);
    }
  }

  const sections = menu.categories.map((c) => ({ ...c, items: menu.items.filter((i) => i.category_id === c.id) })).filter((c) => c.items.length);
  const live = tracked.filter((o) => o.status !== "completed" && o.status !== "cancelled");
  const viewed = tracked.find((o) => o.token === viewing);
  let shown = 0;

  return (
    <div className="mx-auto min-h-dvh max-w-5xl pb-32">
      <header className="bg-brand px-4 pt-6 pb-7 text-on-brand sm:rounded-b-3xl sm:px-8">
        <div className="flex items-center gap-4">
          {hotel.logo && <img src={imageUrl(hotel.logo, "lg")} alt="" width={64} height={64} className="size-16 rounded-2xl bg-white object-contain p-1" />}
          <div className="min-w-0 flex-1">
            <h1 className="font-display text-3xl leading-tight font-bold break-words">{hotel.name}</h1>
            {hotel.tagline && <p className="mt-0.5">{hotel.tagline}</p>}
          </div>
          <p className="shrink-0 rounded-xl bg-white px-3 py-2 font-bold text-ink">{table}</p>
        </div>
      </header>

      {sections.length > 1 && <CategoryBar sections={sections} />}

      <main className="px-4 sm:px-8">
        {!hotel.accepting && (
          <p className="mt-4 rounded-xl border border-new bg-new/15 px-4 py-3 font-medium">The kitchen is not taking orders right now. You can still look at the menu.</p>
        )}
        {live.map((o) => (
          <button key={o.token} onClick={() => setViewing(o.token)} className="panel mt-4 flex w-full items-center gap-3 px-4 py-3 text-left">
            <span className={`size-3 shrink-0 rounded-full ${o.status === "pending" ? "bg-new" : o.status === "preparing" ? "bg-cook" : "bg-done"}`} />
            <span className="flex-1 font-semibold">Order #{o.order_no}: {STATUS_LABEL[o.status].toLowerCase()}</span>
            <span className="font-semibold text-brand underline">View</span>
          </button>
        ))}

        {!sections.length && <p className="py-24 text-center text-muted">The menu is empty for now. Please ask the staff.</p>}

        {sections.map((section) => (
          <section key={section.id} id={`c${section.id}`} className="scroll-mt-20 pt-8">
            <h2 className="font-display text-2xl font-bold">{section.name}</h2>
            <ul className="mt-3 grid gap-3 md:grid-cols-2">
              {section.items.map((item) => {
                const quantity = cart[item.id] ?? 0;
                const eager = shown++ < 5;
                return (
                  <li key={item.id} className={`panel relative flex min-h-36 overflow-hidden ${item.available ? "" : "opacity-60"}`}>
                    <button className="flex min-w-0 flex-1 flex-col items-start p-4 text-left after:absolute after:inset-0" onClick={() => setOpen(item)}>
                      <span className="text-lg leading-snug font-bold">{item.name}</span>
                      {item.description && <span className="mt-1 line-clamp-2 text-sm text-muted">{item.description}</span>}
                      <span className="num mt-auto pt-2 font-bold">{price(item.price)}</span>
                    </button>
                    <div className="w-36 shrink-0 self-stretch bg-paper">
                      {item.image ? (
                        <img src={imageUrl(item.image, "sm")} alt="" width={144} height={144} loading={eager ? "eager" : "lazy"} decoding="async" className="size-full object-cover" />
                      ) : (
                        <span className="grid size-full place-items-center text-muted"><Icon name="menu" size={32} /></span>
                      )}
                    </div>
                    <div className="absolute right-2 bottom-2 z-10">
                      {!item.available ? (
                        <span className="rounded-lg bg-ink px-2.5 py-1.5 text-sm font-semibold text-white">Out of stock</span>
                      ) : quantity ? (
                        <Stepper value={quantity} name={item.name} onChange={(n) => setQuantity(item.id, n)} />
                      ) : (
                        <button className="grid size-11 place-items-center rounded-full bg-brand text-on-brand" aria-label={`Add ${item.name}`} onClick={() => setQuantity(item.id, 1)}>
                          <Icon name="plus" size={22} />
                        </button>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          </section>
        ))}
      </main>

      {count > 0 && (
        <div className="fixed inset-x-0 bottom-0 z-20 border-t border-line bg-white px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
          <button onClick={() => setCartOpen(true)} className="btn-brand mx-auto flex h-14 w-full max-w-xl justify-between px-5 text-lg">
            <span>View order ({count})</span>
            <span className="num">{price(total)}</span>
          </button>
        </div>
      )}

      {open && (
        <ItemSheet item={open} inCart={cart[open.id] ?? 0} price={price} onClose={() => setOpen(null)}
          onSave={(n) => { setQuantity(open.id, n); setOpen(null); }} />
      )}

      {cartOpen && (
        <Sheet title="Your order" onClose={() => setCartOpen(false)}>
          <div className="p-5">
            <p className="text-muted">For {table}</p>
            {lines.length === 0 && <p className="py-8 text-center text-muted">Your cart is empty.</p>}
            <ul className="mt-3 divide-y divide-line">
              {lines.map(({ item, quantity }) => (
                <li key={item.id} className="flex items-center gap-3 py-3">
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold">{item.name}</p>
                    <p className="num text-sm text-muted">{price(item.price * quantity)}</p>
                  </div>
                  <Stepper value={quantity} name={item.name} onChange={(n) => setQuantity(item.id, n)} />
                </li>
              ))}
            </ul>
            {lines.length > 0 && (
              <>
                <label className="label mt-4" htmlFor="note">Note for the kitchen (optional)</label>
                <textarea id="note" className="field" rows={2} maxLength={200} value={note} onChange={(e) => setNote(e.target.value)} placeholder="For example: less spicy" />
                <p className="mt-5 flex justify-between text-xl font-bold"><span>Total</span><span className="num">{price(total)}</span></p>
              </>
            )}
            {error && <p role="alert" className="mt-4 rounded-xl bg-danger/10 px-4 py-3 font-medium text-danger">{error}</p>}
            {lines.length > 0 && (
              <button className="btn-brand mt-4 h-14 w-full text-lg" disabled={sending || !hotel.accepting} onClick={placeOrder}>
                {sending ? "Sending to kitchen" : hotel.accepting ? "Place order" : "Kitchen is closed"}
              </button>
            )}
          </div>
        </Sheet>
      )}

      {viewing && (
        <Sheet title={viewed ? `Order #${viewed.order_no}` : "Order sent"} onClose={() => setViewing(null)}>
          <div className="p-5">
            {viewed ? <OrderView order={viewed} table={table} price={price} /> : <p className="py-8 text-center text-muted">Loading your order.</p>}
            <button className="btn-brand mt-6 h-14 w-full text-lg" onClick={() => setViewing(null)}>Back to menu</button>
          </div>
        </Sheet>
      )}
    </div>
  );
}

function CategoryBar({ sections }: { sections: Category[] }) {
  const [active, setActive] = useState(sections[0].id);
  const bar = useRef<HTMLElement>(null);
  const ids = sections.map((s) => s.id).join();

  useEffect(() => {
    const onScroll = () => {
      const list = ids.split(",").map(Number);
      const atEnd = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4;
      const passed = list.filter((id) => (document.getElementById(`c${id}`)?.getBoundingClientRect().top ?? 1e9) < 140);
      setActive(atEnd && window.scrollY > 0 ? list[list.length - 1] : (passed.at(-1) ?? list[0]));
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [ids]);
  useEffect(() => {
    const chip = bar.current?.querySelector<HTMLElement>("[aria-current]");
    if (chip) bar.current!.scrollTo({ left: chip.offsetLeft - 16 });
  }, [active]);

  return (
    <nav ref={bar} aria-label="Food categories" className="no-bar sticky top-0 z-20 flex gap-2 overflow-x-auto border-b border-line bg-paper px-4 py-2.5 sm:px-8">
      {sections.map((s) => (
        <a key={s.id} href={`#c${s.id}`} aria-current={active === s.id ? "true" : undefined}
          className={`flex min-h-11 items-center rounded-full border px-4 font-semibold whitespace-nowrap ${active === s.id ? "border-brand bg-brand text-on-brand" : "border-line bg-white"}`}>
          {s.name}
        </a>
      ))}
    </nav>
  );
}

function ItemSheet({ item, inCart, price, onClose, onSave }: { item: MenuItem; inCart: number; price: (n: number) => string; onClose: () => void; onSave: (n: number) => void }) {
  const [quantity, setQuantity] = useState(inCart || 1);
  return (
    <Sheet title={item.name} hideTitle onClose={onClose}>
      {item.image && <img src={imageUrl(item.image, "lg")} alt="" className="aspect-[4/3] w-full object-cover" />}
      <div className="p-5">
        <h2 className={`font-display text-2xl font-bold ${item.image ? "" : "pr-12"}`}>{item.name}</h2>
        <p className="num mt-1 text-lg font-bold">{price(item.price)}</p>
        {item.description && <p className="mt-3 text-muted">{item.description}</p>}
        {item.available ? (
          <div className="mt-6 flex items-center gap-3">
            <Stepper value={quantity} name={item.name} onChange={(n) => setQuantity(Math.max(n, inCart ? 0 : 1))} />
            <button className="btn-brand h-14 flex-1 text-lg" onClick={() => onSave(quantity)}>
              {quantity === 0 ? "Remove" : `${inCart ? "Update" : "Add"} ${price(item.price * quantity)}`}
            </button>
          </div>
        ) : (
          <p className="mt-6 rounded-xl bg-paper px-4 py-3 font-semibold">Out of stock today</p>
        )}
      </div>
    </Sheet>
  );
}

const STEPS: { status: OrderStatus; text: string }[] = [
  { status: "pending", text: "Sent to the kitchen" },
  { status: "preparing", text: "Being prepared" },
  { status: "ready", text: "Ready, coming to your table" },
];

function OrderView({ order, table, price }: { order: Tracked; table: string; price: (n: number) => string }) {
  const done = order.status === "completed";
  const reached = done ? 3 : STEPS.findIndex((s) => s.status === order.status);
  return (
    <>
      <p className="text-muted">{table}</p>
      {order.status === "cancelled" ? (
        <p className="mt-4 rounded-xl bg-danger/10 px-4 py-3 font-semibold text-danger">This order was cancelled. Please ask the staff.</p>
      ) : (
        <ol className="mt-4" aria-live="polite">
          {STEPS.map((step, i) => (
            <li key={step.status} className={`flex items-center gap-3 py-2 text-lg ${i === reached ? "font-bold" : i < reached ? "" : "text-muted"}`}>
              <span className={`grid size-8 place-items-center rounded-full ${i <= reached ? "bg-brand text-on-brand" : "border-2 border-line"}`}>
                {i <= reached && <Icon name="check" size={18} />}
              </span>
              {step.text}
            </li>
          ))}
          {done && <li className="mt-2 font-semibold">Served. Enjoy your meal!</li>}
        </ol>
      )}
      <ul className="mt-4 divide-y divide-line border-t border-line">
        {order.items.map((l, i) => (
          <li key={i} className="flex justify-between gap-3 py-2.5">
            <span><b className="num">{l.quantity} ×</b> {l.name}</span>
            <span className="num shrink-0">{price(l.price * l.quantity)}</span>
          </li>
        ))}
      </ul>
      {order.note && <p className="py-2 text-muted">Note: {order.note}</p>}
      <p className="flex justify-between border-t border-line pt-3 text-xl font-bold"><span>Total</span><span className="num">{price(order.total)}</span></p>
    </>
  );
}