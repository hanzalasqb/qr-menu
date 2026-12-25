"use client";
import { useEffect, useRef, useState, type ReactNode } from "react";

const PATHS = {
  plus: "M12 5v14M5 12h14",
  minus: "M5 12h14",
  close: "M6 6l12 12M18 6L6 18",
  up: "M6 15l6-6 6 6",
  down: "M6 9l6 6 6-6",
  edit: "M4 20h4L19 9l-4-4L4 16zM13 7l4 4",
  trash: "M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v5M14 11v5",
  print: "M7 9V4h10v5M7 17H4v-8h16v8h-3M7 14h10v6H7z",
  orders: "M6 3h12v18l-3-2-3 2-3-2-3 2zM9 8h6M9 12h6",
  menu: "M5 3v7a3 3 0 006 0V3M8 3v18M17 21v-7c-2 0-3-1-3-4 0-4 1.500-7 3-7z",
  qr: "M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h2v2h-2zM18 18h2v2h-2zM18 14h2M14 18v2",
  history: "M4 12a8 8 0 108-8 8 8 0 00-6 2.700M4 4v4h4M12 8v4l3 2",
  settings: "M4 7h9M17 7h3M4 17h3M11 17h9M15 5v4M9 15v4",
  kitchen: "M4 10h16v4a6 6 0 01-6 6h-4a6 6 0 01-6-6zM2 10h20M9 3v3M15 3v3",
  logout: "M10 4H5v16h5M14 8l4 4-4 4M18 12H9",
  sound: "M5 9v6h4l5 4V5L9 9zM17 9a4 4 0 010 6",
  mute: "M5 9v6h4l5 4V5L9 9zM17 10l4 4M21 10l-4 4",
  refresh: "M20 11a8 8 0 10-2 6M20 5v6h-6",
  check: "M5 12.500l4.500 4.500L19 7.500",
  external: "M14 4h6v6M20 4l-9 9M18 14v6H4V6h6",
  image: "M4 5h16v14H4zM4 16l5-5 4 4 3-3 4 4M15.500 9h.01",
};
export type IconName = keyof typeof PATHS;

export function Icon({ name, size = 20 }: { name: IconName; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"
      strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="shrink-0">
      <path d={PATHS[name]} />
    </svg>
  );
}

/** Slides up from the bottom on phones and sits in the middle on larger screens. */
export function Sheet({ title, onClose, children, hideTitle }: { title: string; onClose: () => void; children: ReactNode; hideTitle?: boolean }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current!;
    if (!dialog.open) dialog.showModal();
    document.documentElement.style.overflow = "hidden";
    return () => void (document.documentElement.style.overflow = "");
  }, []);
  return (
    <dialog
      ref={ref}
      aria-label={title}
      onCancel={(e) => {
        if (e.target !== e.currentTarget) return;
        e.preventDefault();
        onClose();
      }}
      onMouseDown={(e) => e.target === e.currentTarget && onClose()}
      className="sheet m-0 mt-auto max-h-[92dvh] w-full max-w-none overflow-y-auto overscroll-contain rounded-t-3xl bg-white p-0 text-ink sm:m-auto sm:max-w-lg sm:rounded-3xl"
    >
      <div className="relative">
        {!hideTitle && <h2 className="font-display px-5 pt-5 pr-16 text-2xl font-bold">{title}</h2>}
        <button type="button" onClick={onClose} aria-label="Close" className="absolute top-3 right-3 z-10 grid size-11 place-items-center rounded-full border border-line bg-white">
          <Icon name="close" />
        </button>
        {children}
      </div>
    </dialog>
  );
}

export function Confirm({ title, text, action, onYes, onClose }: { title: string; text: string; action: string; onYes: () => Promise<unknown>; onClose: () => void }) {
  const [busy, setBusy] = useState(false);
  return (
    <Sheet title={title} onClose={onClose}>
      <div className="p-5">
        <p className="text-muted">{text}</p>
        <div className="mt-6 grid grid-cols-2 gap-3">
          <button className="btn-plain" onClick={onClose}>Keep it</button>
          <button className="btn-danger" disabled={busy} onClick={async () => {
            setBusy(true);
            await onYes();
            onClose();
          }}>{action}</button>
        </div>
      </div>
    </Sheet>
  );
}

export function Stepper({ value, onChange, name, max = 50 }: { value: number; onChange: (n: number) => void; name: string; max?: number }) {
  const cls = "grid size-11 place-items-center rounded-full disabled:opacity-40";
  return (
    <div className="inline-flex items-center rounded-full border border-line bg-white">
      <button type="button" className={cls} aria-label={`One less ${name}`} onClick={() => onChange(value - 1)}><Icon name="minus" size={18} /></button>
      <span className="num min-w-6 text-center font-bold" aria-live="polite">{value}</span>
      <button type="button" className={cls} aria-label={`One more ${name}`} disabled={value >= max} onClick={() => onChange(value + 1)}><Icon name="plus" size={18} /></button>
    </div>
  );
}

export function Toaster() {
  const [note, setNote] = useState<{ message: string; bad: boolean } | null>(null);
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    const show = (e: Event) => {
      setNote((e as CustomEvent).detail);
      clearTimeout(timer);
      timer = setTimeout(() => setNote(null), 4500);
    };
    window.addEventListener("toast", show);
    return () => {
      window.removeEventListener("toast", show);
      clearTimeout(timer);
    };
  }, []);
  return (
    <div role="status" className="pointer-events-none fixed inset-x-4 bottom-24 z-50 flex justify-center lg:bottom-8">
      {note && <p className={`rounded-xl px-4 py-3 font-semibold text-white shadow-lg ${note.bad ? "bg-danger" : "bg-ink"}`}>{note.message}</p>}
    </div>
  );
}