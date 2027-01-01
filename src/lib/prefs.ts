import { useSyncExternalStore } from "react";

/** Pilihan tampilan pengunjung, disimpan di browsernya sendiri. */
export interface Prefs {
  motion: boolean;
  field: boolean;
  logo: boolean;
  clicks: boolean;
}

const KEY = "joverse-tampilan";
const listeners = new Set<() => void>();

function load(): Prefs {
  // Pengaturan "kurangi gerak" di perangkat menjadi nilai awal, tapi pilihan di sini yang menang.
  const start = { motion: !matchMedia("(prefers-reduced-motion: reduce)").matches, field: true, logo: true, clicks: true };
  try {
    return { ...start, ...JSON.parse(localStorage.getItem(KEY) ?? "{}") };
  } catch {
    return start;
  }
}

let prefs = load();
/** Kelas "still" mematikan semua animasi CSS. */
const apply = () => document.documentElement.classList.toggle("still", !prefs.motion);
apply();

export const getPrefs = () => prefs;

export function setPref(name: keyof Prefs, on: boolean) {
  prefs = { ...prefs, [name]: on };
  apply();
  try {
    localStorage.setItem(KEY, JSON.stringify(prefs));
  } catch {
    // Penyimpanan diblokir: pilihan tetap berlaku sampai halaman ditutup.
  }
  listeners.forEach((fn) => fn());
}

export const usePrefs = () =>
  useSyncExternalStore((fn) => {
    listeners.add(fn);
    return () => listeners.delete(fn);
  }, getPrefs);
