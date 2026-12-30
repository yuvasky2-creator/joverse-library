import type { ServicePrice } from "../../shared/content";

export const compact = (n: number) =>
  new Intl.NumberFormat("id-ID", { notation: "compact", maximumFractionDigits: 1 }).format(n);

export const rupiah = (n: number) => `Rp${new Intl.NumberFormat("id-ID").format(n)}`;

/** "Rp1.000.000 – Rp5.000.000" -> [1000000, 5000000] */
export function priceRange(text: string | undefined): [number, number] | null {
  const numbers = (text?.match(/\d[\d.]*/g) ?? []).map((n) => Number(n.replace(/\./g, "")));
  if (numbers.length === 0 || numbers.some((n) => !n)) return null;
  return [Math.min(...numbers), Math.max(...numbers)];
}

export const lowestPrice = (services: ServicePrice[]) =>
  Math.min(...services.map((s) => priceRange(s.fullRange)?.[0] ?? Infinity));
