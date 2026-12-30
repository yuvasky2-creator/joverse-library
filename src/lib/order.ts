import { useSyncExternalStore } from "react";

/** Layanan yang dipilih pengunjung, dibawa dari pricelist ke formulir order. */
let chosen = "";
const listeners = new Set<() => void>();

export const useOrderService = () =>
  useSyncExternalStore(
    (fn) => {
      listeners.add(fn);
      return () => listeners.delete(fn);
    },
    () => chosen
  );

export function setOrderService(id: string) {
  chosen = id;
  listeners.forEach((fn) => fn());
}

export function goToOrder(serviceId?: string) {
  if (serviceId) setOrderService(serviceId);
  document.getElementById("order")?.scrollIntoView();
}
