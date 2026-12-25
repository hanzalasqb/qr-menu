"use client";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { call, toast, uploadPicture } from "@/components/client";
import { Confirm, Icon, Sheet } from "@/components/ui";
import { imageUrl, money } from "@/lib/format";
import type { Category, MenuItem } from "@/lib/types";

type Dialog =
  | { kind: "item"; item?: MenuItem; category: number }
  | { kind: "category"; category?: Category }
  | { kind: "delete"; title: string; text: string; url: string };

export function MenuEditor({ categories, items, currency }: { categories: Category[]; items: MenuItem[]; currency: string }) {
  const router = useRouter();
  const [dialog, setDialog] = useState<Dialog | null>(null);
  const send = async (url: string, method: string, data?: unknown) => {
    try {
      await call(url, method, data);
      router.refresh();
    } catch (e) {
      toast((e as Error).message, true);
    }
  };
  const done = (message: string) => {
    setDialog(null);
    toast(message);
    router.refresh();
  };
  const small = "grid size-11 place-items-center rounded-xl hover:bg-paper disabled:opacity-30";

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-display text-3xl font-bold">Menu</h1>
        <div className="flex gap-2">
          <button className="btn-plain" onClick={() => setDialog({ kind: "category" })}>Add category</button>
          {categories.length > 0 && <button className="btn-brand" onClick={() => setDialog({ kind: "item", category: categories[0].id })}><Icon name="plus" /> Add item</button>}
        </div>
      </div>
      {!categories.length && (
        <div className="panel mt-5 p-10 text-center">
          <p className="text-lg font-semibold">Start with a category</p>
          <p className="mt-1 text-muted">For example Burgers, BBQ or Drinks. Then add food items inside it.</p>
        </div>
      )}
      {categories.map((c, index) => {
        const list = items.filter((i) => i.category_id === c.id);
        return (
          <section key={c.id} className="mt-7">
            <div className="flex items-center gap-1">
              <h2 className="font-display mr-auto text-xl font-bold">{c.name}</h2>
              <button className={small} aria-label={`Move ${c.name} up`} disabled={index === 0} onClick={() => send(`/api/categories/${c.id}`, "PATCH", { move: "up" })}><Icon name="up" /></button>
              <button className={small} aria-label={`Move ${c.name} down`} disabled={index === categories.length - 1} onClick={() => send(`/api/categories/${c.id}`, "PATCH", { move: "down" })}><Icon name="down" /></button>
              <button className={small} aria-label={`Rename ${c.name}`} onClick={() => setDialog({ kind: "category", category: c })}><Icon name="edit" /></button>
              <button className={small} aria-label={`Delete ${c.name}`} onClick={() => setDialog({ kind: "delete", title: `Delete ${c.name}?`, text: "The category disappears from the menu.", url: `/api/categories/${c.id}` })}><Icon name="trash" /></button>
            </div>
            <ul className="panel mt-2 divide-y divide-line">
              {list.map((item) => (
                <li key={item.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 p-3">
                  <div className="grid size-16 shrink-0 place-items-center overflow-hidden rounded-xl bg-paper text-muted">
                    {item.image ? <img src={imageUrl(item.image, "sm")} alt="" loading="lazy" className="size-full object-cover" /> : <Icon name="image" />}
                  </div>
                  <div className="min-w-40 flex-1">
                    <p className="font-semibold">{item.name}</p>
                    <p className="num text-muted">{money(item.price, currency)}</p>
                  </div>
                  <button role="switch" aria-checked={!!item.available} aria-label={`${item.name} is available`} onClick={() => send(`/api/items/${item.id}`, "PATCH", { available: !item.available })} className="flex min-h-11 items-center gap-2.5 font-medium">
                    <span className={`relative h-7 w-12 rounded-full transition-colors ${item.available ? "bg-done" : "bg-[#9aa8a1]"}`}>
                      <span className={`absolute top-1 left-1 size-5 rounded-full bg-white transition-transform ${item.available ? "translate-x-5" : ""}`} />
                    </span>
                    <span className="w-24 text-left">{item.available ? "Available" : "Out of stock"}</span>
                  </button>
                  <div className="flex">
                    <button className={small} aria-label={`Edit ${item.name}`} onClick={() => setDialog({ kind: "item", item, category: c.id })}><Icon name="edit" /></button>
                    <button className={small} aria-label={`Delete ${item.name}`} onClick={() => setDialog({ kind: "delete", title: `Delete ${item.name}?`, text: "It disappears from the menu. Old orders keep it.", url: `/api/items/${item.id}` })}><Icon name="trash" /></button>
                  </div>
                </li>
              ))}
              <li className="p-1.5"><button className="btn w-full text-brand hover:bg-paper" onClick={() => setDialog({ kind: "item", category: c.id })}><Icon name="plus" /> Add item to {c.name}</button></li>
            </ul>
          </section>
        );
      })}

      {dialog?.kind === "delete" && <Confirm title={dialog.title} text={dialog.text} action="Delete" onClose={() => setDialog(null)} onYes={() => send(dialog.url, "DELETE")} />}
      {dialog?.kind === "category" && <CategoryForm category={dialog.category} onClose={() => setDialog(null)} onDone={done} />}
      {dialog?.kind === "item" && <ItemForm item={dialog.item} category={dialog.category} categories={categories} currency={currency} onClose={() => setDialog(null)} onDone={done} />}
    </>
  );
}

const Problem = ({ text }: { text: string }) => (text ? <p role="alert" className="rounded-xl bg-danger/10 px-4 py-3 font-medium text-danger">{text}</p> : null);

function CategoryForm({ category, onClose, onDone }: { category?: Category; onClose: () => void; onDone: (m: string) => void }) {
  const [error, setError] = useState("");
  return (
    <Sheet title={category ? "Rename category" : "Add category"} onClose={onClose}>
      <form className="grid gap-4 p-5" onSubmit={async (e) => {
        e.preventDefault();
        const name = new FormData(e.currentTarget).get("name");
        try {
          await call(category ? `/api/categories/${category.id}` : "/api/categories", category ? "PATCH" : "POST", { name });
          onDone(category ? "Category renamed" : "Category added");
        } catch (err) {
          setError((err as Error).message);
        }
      }}>
        <div><label className="label" htmlFor="cat">Name</label><input className="field" id="cat" name="name" defaultValue={category?.name} required maxLength={40} autoFocus /></div>
        <Problem text={error} />
        <button className="btn-brand h-12">{category ? "Save name" : "Add category"}</button>
      </form>
    </Sheet>
  );
}

function ItemForm({ item, category, categories, currency, onClose, onDone }: { item?: MenuItem; category: number; categories: Category[]; currency: string; onClose: () => void; onDone: (m: string) => void }) {
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(item?.image ? imageUrl(item.image, "lg") : null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    if (!file) return;
    const url = URL.createObjectURL(file);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  return (
    <Sheet title={item ? "Edit item" : "Add item"} onClose={onClose}>
      <form className="grid gap-4 p-5" onSubmit={async (e) => {
        e.preventDefault();
        const form = Object.fromEntries(new FormData(e.currentTarget));
        setBusy(true);
        setError("");
        try {
          const image = file ? await uploadPicture(file) : (item?.image ?? null);
          await call(item ? `/api/items/${item.id}` : "/api/items", item ? "PATCH" : "POST", {
            name: form.name, description: form.description, price: form.price, category_id: form.category_id, image, available: item ? !!item.available : true,
          });
          onDone(item ? "Item saved" : "Item added to the menu");
        } catch (err) {
          setError((err as Error).message);
          setBusy(false);
        }
      }}>
        <label className="group relative grid aspect-[16/9] cursor-pointer place-items-center overflow-hidden rounded-2xl border-2 border-dashed border-[#b9c5bf] bg-paper focus-within:border-brand">
          {preview && <img src={preview} alt="Food picture" className="absolute inset-0 size-full object-cover" />}
          <span className={`btn relative ${preview ? "self-end bg-white mb-3" : "flex-col text-muted"}`}><Icon name="image" /> {preview ? "Change picture" : "Choose a food picture"}</span>
          <input type="file" accept="image/*" className="sr-only" onChange={(e) => e.target.files?.[0] && setFile(e.target.files[0])} />
        </label>
        <div><label className="label" htmlFor="iname">Name</label><input className="field" id="iname" name="name" defaultValue={item?.name} required maxLength={80} /></div>
        <div className="grid grid-cols-2 gap-3">
          <div><label className="label" htmlFor="iprice">Price ({currency})</label><input className="field num" id="iprice" name="price" type="number" inputMode="decimal" step="0.01" min="0" max="1000000" defaultValue={item ? item.price / 100 : ""} required /></div>
          <div><label className="label" htmlFor="icat">Category</label><select className="field" id="icat" name="category_id" defaultValue={category}>{categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></div>
        </div>
        <div><label className="label" htmlFor="idesc">Description (optional)</label><textarea className="field" id="idesc" name="description" rows={3} maxLength={300} defaultValue={item?.description} /></div>
        <Problem text={error} />
        <button className="btn-brand h-12" disabled={busy}>{busy ? "Saving" : item ? "Save item" : "Add item"}</button>
      </form>
    </Sheet>
  );
}