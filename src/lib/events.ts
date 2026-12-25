import "server-only";
import { EventEmitter } from "node:events";

// One Node process serves everything locally, so an in-memory emitter is enough.
// To run several servers, replace this file with Redis or Postgres LISTEN/NOTIFY.
const store = globalThis as unknown as { __bus?: EventEmitter };
const bus = (store.__bus ??= new EventEmitter().setMaxListeners(0));

export const notifyOrders = (hotelId: number) => bus.emit(`orders:${hotelId}`);

export function onOrders(hotelId: number, listener: () => void) {
  bus.on(`orders:${hotelId}`, listener);
  return () => void bus.off(`orders:${hotelId}`, listener);
}