import { useEffect, useState } from "react";
import { flushSync } from "react-dom";
import { getPrefs, usePrefs } from "./prefs";

export const reducedMotion = () => !getPrefs().motion;

/** page: sapuan antar halaman. filter: kartu berpindah ke susunan baru. Tanpa jenis: pudar biasa. */
type Kind = "page" | "filter";

let latest = 0;

/** Jalankan perubahan tampilan dengan View Transition bila browser mendukung. */
export function transition(update: () => void, kind?: Kind, back = false): Promise<unknown> {
  if (!document.startViewTransition || reducedMotion()) {
    update();
    return Promise.resolve();
  }
  const { dataset } = document.documentElement;
  const id = ++latest;
  delete dataset.move;
  delete dataset.back;
  if (kind) dataset.move = kind;
  if (back) dataset.back = "";
  const run = document.startViewTransition(() => flushSync(update));
  // Transisi yang dibatalkan karena klik cepat bukan kesalahan.
  run.ready.catch(() => {});
  return run.finished
    .catch(() => {})
    .then(() => {
      if (id !== latest) return;
      delete dataset.move;
      delete dataset.back;
    });
}

/** Kartu dan judul bagian (.rise, .scan) muncul berurutan saat masuk layar. */
function watchReveals(): () => void {
  const root = document.documentElement;
  const seen = new WeakSet<Element>();
  const view = new IntersectionObserver(
    (entries) => {
      entries
        .filter((e) => e.isIntersecting)
        .forEach((e, i) => {
          const el = e.target as HTMLElement;
          el.style.setProperty("--d", `${Math.min(i, 7) * 70}ms`);
          el.classList.add("in");
          view.unobserve(el);
        });
    },
    // Batas atas dibuat sangat jauh, jadi kartu yang terlewati saat digulir cepat tetap ikut muncul.
    { rootMargin: "100000px 0px -7% 0px" }
  );
  const collect = () =>
    document.querySelectorAll(".rise:not(.in), .scan:not(.in)").forEach((el) => {
      if (seen.has(el)) return;
      seen.add(el);
      view.observe(el);
    });
  // Kelas ini yang menyembunyikan kartu, jadi tanpa JavaScript semuanya tetap terlihat.
  root.classList.add("reveals");
  const changes = new MutationObserver(collect);
  changes.observe(document.body, { childList: true, subtree: true });
  collect();
  return () => {
    root.classList.remove("reveals");
    changes.disconnect();
    view.disconnect();
  };
}

/** Kartu miring dan tepinya menyala mengikuti kursor. */
function watchPointer(): () => void {
  let card: HTMLElement | null = null;
  let frame = 0;
  const onMove = (e: PointerEvent) => {
    if (e.pointerType !== "mouse" || frame) return;
    frame = requestAnimationFrame(() => {
      frame = 0;
      const next = (e.target as Element | null)?.closest?.<HTMLElement>(".panel") ?? null;
      if (card && card !== next) {
        card.style.removeProperty("--rx");
        card.style.removeProperty("--ry");
      }
      card = next;
      if (!card) return;
      const box = card.getBoundingClientRect();
      const x = (e.clientX - box.left) / box.width, y = (e.clientY - box.top) / box.height;
      card.style.setProperty("--mx", `${x * 100}%`);
      card.style.setProperty("--my", `${y * 100}%`);
      // Kartu lebar cukup miring sedikit.
      const tilt = Math.min(7, 2400 / box.width);
      card.style.setProperty("--rx", `${(0.5 - y) * tilt}deg`);
      card.style.setProperty("--ry", `${(x - 0.5) * tilt}deg`);
    });
  };
  addEventListener("pointermove", onMove, { passive: true });
  return () => {
    cancelAnimationFrame(frame);
    removeEventListener("pointermove", onMove);
  };
}

/** Gelombang kecil dari titik yang diklik. */
function watchClicks(): () => void {
  const onClick = (e: MouseEvent) => {
    const target = (e.target as Element | null)?.closest?.("a, button, summary");
    // Klik dari keyboard tidak punya posisi.
    if (!target || !e.detail) return;
    const box = document.createElement("span");
    box.className = "pulse";
    box.setAttribute("aria-hidden", "true");
    box.style.left = `${e.clientX}px`;
    box.style.top = `${e.clientY}px`;
    box.append(document.createElement("i"), document.createElement("i"));
    // Dialog berada di lapisan teratas browser, jadi gelombangnya harus di dalamnya.
    (target.closest("dialog") ?? document.body).append(box);
    setTimeout(() => box.remove(), 700);
  };
  addEventListener("click", onClick, { capture: true });
  return () => removeEventListener("click", onClick, { capture: true });
}

/** Semua gerak halaman publik, mengikuti saklar di pop up Tampilan. */
export function useSiteMotion() {
  const { motion, clicks } = usePrefs();
  useEffect(() => {
    if (!motion) return;
    const stops = [watchReveals(), watchPointer()];
    return () => stops.forEach((stop) => stop());
  }, [motion]);
  useEffect(() => (motion && clicks ? watchClicks() : undefined), [motion, clicks]);
}

/** Angka yang menghitung naik sekali, lalu berhenti tepat di nilainya. */
export function useCountUp(value: number): number {
  const [shown, setShown] = useState(() => (reducedMotion() ? value : 0));
  useEffect(() => {
    if (reducedMotion()) return setShown(value);
    const start = performance.now();
    let frame = requestAnimationFrame(function step(now) {
      const t = Math.min(1, Math.max(0, (now - start) / 1300));
      setShown(t === 1 ? value : Math.round(value * (1 - (1 - t) ** 4)));
      if (t < 1) frame = requestAnimationFrame(step);
    });
    return () => cancelAnimationFrame(frame);
  }, [value]);
  return shown;
}
