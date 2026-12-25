"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import type { Live } from "@/lib/data";
import type { Order, OrderStatus } from "@/lib/types";
import { call, toast, type ApiError } from "./client";

/** Live orders over server-sent events, with polling whenever that connection drops. */
export function useLiveOrders(initial: Live, onNew?: () => void) {
  const [live, setLive] = useState(initial);
  const [connected, setConnected] = useState(true);
  const [skew, setSkew] = useState(0);
  const newest = useRef(Math.max(0, ...initial.orders.map((o) => o.id)));
  const latest = useRef(initial.now);
  const alert = useRef(onNew);
  alert.current = onNew;

  const accept = useCallback((data: Live) => {
    if (data.now < latest.current) return;
    latest.current = data.now;
    setSkew(data.now - Date.now());
    setLive(data);
    const top = Math.max(0, ...data.orders.map((o) => o.id));
    if (top > newest.current) {
      newest.current = top;
      alert.current?.();
    }
  }, []);

  useEffect(() => {
    let source: EventSource | null = null;
    let heard = 0;
    const open = () => {
      source?.close();
      heard = Date.now();
      source = new EventSource("/api/stream");
      source.onmessage = (e) => {
        heard = Date.now();
        setConnected(true);
        accept(JSON.parse(e.data));
      };
      source.addEventListener("ping", () => {
        heard = Date.now();
        setConnected(true);
      });
      source.onerror = () => setConnected(false);
    };
    open();
    let up = true;
    const watch = setInterval(async () => {
      const quiet = Date.now() - heard > 35_000;
      up = source?.readyState === EventSource.OPEN && !quiet;
      if (up) return;
      setConnected(false);
      try {
        accept(await call<Live>("/api/orders"));
      } catch (e) {
        if ((e as ApiError).status === 401) window.location.assign("/login");
      }
      if (quiet || source?.readyState === EventSource.CLOSED) open();
    }, 3000);
    return () => {
      clearInterval(watch);
      source?.close();
    };
  }, [accept]);

  const move = useCallback(async (order: Order, status: OrderStatus) => {
    try {
      await call(`/api/orders/${order.id}`, "PATCH", { from: order.status, status });
      // The stream normally delivers this first; asking again keeps the screen right without it.
      accept(await call<Live>("/api/orders"));
    } catch (e) {
      toast((e as Error).message, true);
    }
  }, [accept]);

  return { ...live, connected, skew, move };
}

/** Whole minutes since a server time, updated on its own. Null until the page is running. */
export function useNow(skew: number) {
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    const tick = () => setNow(Date.now() + skew);
    tick();
    const timer = setInterval(tick, 10_000);
    return () => clearInterval(timer);
  }, [skew]);
  return now;
}

export const waited = (now: number | null, since: number) => {
  if (now === null) return "";
  const minutes = Math.max(0, Math.floor((now - since) / 60_000));
  return minutes < 1 ? "Just now" : minutes < 60 ? `${minutes} min` : `${Math.floor(minutes / 60)} h ${minutes % 60} min`;
};