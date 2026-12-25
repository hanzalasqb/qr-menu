"use client";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { call, toast, uploadPicture } from "@/components/client";
import { Confirm, Icon } from "@/components/ui";
import { imageUrl, textOn } from "@/lib/format";
import type { Hotel } from "@/lib/types";

const COLORS = ["#0b6b4f", "#a3231f", "#1d4f91", "#6b2d5c", "#f2b705", "#1f2421"];

export function SettingsForm({ hotel, staff }: { hotel: Hotel; staff: { id: number; name: string; email: string }[] }) {
  const router = useRouter();
  const [color, setColor] = useState(hotel.theme_color);
  const [name, setName] = useState(hotel.name);
  const [file, setFile] = useState<File | null>(null);
  const [removed, setRemoved] = useState(false);
  const [preview, setPreview] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [removing, setRemoving] = useState<{ id: number; name: string } | null>(null);
  useEffect(() => {
    if (!file) return setPreview(null);
    const url = URL.createObjectURL(file);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);
  const logo = preview ?? (hotel.logo && !removed ? imageUrl(hotel.logo, "lg") : null);

  return (
    <>
      <h1 className="font-display text-3xl font-bold">Settings</h1>
      <form className="panel mt-5 grid gap-5 p-5" onSubmit={async (e) => {
        e.preventDefault();
        const form = Object.fromEntries(new FormData(e.currentTarget));
        setBusy(true);
        try {
          const image = file ? await uploadPicture(file) : removed ? null : hotel.logo;
          await call("/api/hotel", "PATCH", { name, tagline: form.tagline, currency: form.currency, public_url: form.public_url, theme_color: color, logo: image });
          setFile(null);
          setRemoved(false);
          toast("Settings saved");
          router.refresh();
        } catch (err) {
          toast((err as Error).message, true);
        } finally {
          setBusy(false);
        }
      }}>
        <h2 className="font-display text-xl font-bold">Your brand</h2>
        <div className="flex items-center gap-4 rounded-2xl p-4" style={{ background: color, color: textOn(color) }}>
          {logo && <img src={logo} alt="Logo" className="size-16 rounded-2xl bg-white object-contain p-1" />}
          <p className="font-display min-w-0 text-2xl font-bold break-words">{name || "Hotel name"}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <label className="btn-plain cursor-pointer focus-within:border-brand"><Icon name="image" /> {logo ? "Change logo" : "Add logo"}
            <input type="file" accept="image/*" className="sr-only" onChange={(e) => e.target.files?.[0] && setFile(e.target.files[0])} />
          </label>
          {logo && <button type="button" className="btn text-danger underline" onClick={() => { setFile(null); setRemoved(true); }}>Remove logo</button>}
        </div>
        <fieldset>
          <legend className="label">Colour</legend>
          <div className="flex flex-wrap items-center gap-2">
            {COLORS.map((c) => (
              <button key={c} type="button" aria-label={`Colour ${c}`} aria-pressed={color === c} onClick={() => setColor(c)} style={{ background: c, color: textOn(c) }} className="grid size-11 place-items-center rounded-full">
                {color === c && <Icon name="check" />}
              </button>
            ))}
            <label className="btn-plain cursor-pointer">Other <input type="color" value={color} onChange={(e) => setColor(e.target.value)} className="size-7" /></label>
          </div>
        </fieldset>
        <div className="grid gap-4 sm:grid-cols-2">
          <div><label className="label" htmlFor="name">Hotel name</label><input className="field" id="name" value={name} onChange={(e) => setName(e.target.value)} required maxLength={60} /></div>
          <div><label className="label" htmlFor="tagline">Tagline (optional)</label><input className="field" id="tagline" name="tagline" defaultValue={hotel.tagline} maxLength={100} /></div>
          <div><label className="label" htmlFor="currency">Currency</label><input className="field" id="currency" name="currency" defaultValue={hotel.currency} required maxLength={6} /></div>
          <div>
            <label className="label" htmlFor="public_url">QR code address (optional)</label>
            <input className="field" id="public_url" name="public_url" defaultValue={hotel.public_url ?? ""} placeholder="http://192.168.1.5:3000" />
            <p className="mt-1.5 text-sm text-muted">Leave empty to use this computer's Wi-Fi address.</p>
          </div>
        </div>
        <button className="btn-brand h-12 sm:justify-self-start sm:px-8" disabled={busy}>{busy ? "Saving" : "Save settings"}</button>
      </form>

      <section className="panel mt-6 p-5">
        <h2 className="font-display text-xl font-bold">Kitchen logins</h2>
        <p className="mt-1 text-muted">Kitchen staff only see the kitchen screen. They cannot change the menu or settings.</p>
        {staff.length > 0 && (
          <ul className="mt-4 divide-y divide-line border-y border-line">
            {staff.map((s) => (
              <li key={s.id} className="flex items-center justify-between gap-3 py-2">
                <div className="min-w-0"><p className="font-semibold">{s.name}</p><p className="text-sm break-all text-muted">{s.email}</p></div>
                <button className="btn text-danger underline" onClick={() => setRemoving(s)}>Remove</button>
              </li>
            ))}
          </ul>
        )}
        <form className="mt-5 grid gap-4 sm:grid-cols-3" onSubmit={async (e) => {
          e.preventDefault();
          const form = e.currentTarget;
          try {
            await call("/api/staff", "POST", Object.fromEntries(new FormData(form)));
            form.reset();
            toast("Kitchen login added");
            router.refresh();
          } catch (err) {
            toast((err as Error).message, true);
          }
        }}>
          <div><label className="label" htmlFor="sname">Name</label><input className="field" id="sname" name="name" required maxLength={60} autoComplete="off" /></div>
          <div><label className="label" htmlFor="semail">Email</label><input className="field" id="semail" name="email" type="email" required autoComplete="off" /></div>
          <div><label className="label" htmlFor="spass">Password</label><input className="field" id="spass" name="password" type="password" minLength={8} required autoComplete="new-password" /></div>
          <button className="btn-plain sm:justify-self-start">Add kitchen login</button>
        </form>
      </section>
      <button className="btn-plain mt-6 lg:hidden" onClick={async () => window.location.assign((await call("/api/auth/logout", "POST", {})).redirect)}><Icon name="logout" /> Log out</button>
      {removing && (
        <Confirm title={`Remove ${removing.name}?`} text="They are logged out and can no longer open the kitchen screen." action="Remove login" onClose={() => setRemoving(null)}
          onYes={async () => {
            try {
              await call(`/api/staff/${removing.id}`, "DELETE");
              router.refresh();
            } catch (e) {
              toast((e as Error).message, true);
            }
          }} />
      )}
    </>
  );
}