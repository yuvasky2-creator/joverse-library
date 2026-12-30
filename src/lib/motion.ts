import { flushSync } from "react-dom";

export const reducedMotion = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Jalankan perubahan tampilan dengan View Transition bila browser mendukung. */
export function transition(update: () => void): Promise<unknown> {
  if (!document.startViewTransition || reducedMotion()) {
    update();
    return Promise.resolve();
  }
  const run = document.startViewTransition(() => flushSync(update));
  // Transisi yang dibatalkan karena klik cepat bukan kesalahan.
  run.ready.catch(() => {});
  return run.finished.catch(() => {});
}

/**
 * Satu pendengar pointer untuk semua elemen interaktif:
 * [data-tilt] miring mengikuti kursor, [data-magnetic] sedikit tertarik ke kursor.
 */
export function watchPointer(): () => void {
  if (!matchMedia("(hover: hover) and (pointer: fine)").matches || reducedMotion()) return () => {};
  let active: HTMLElement | null = null;
  const reset = () => {
    active?.style.removeProperty("--px");
    active?.style.removeProperty("--py");
    active = null;
  };
  const move = (e: PointerEvent) => {
    const target = (e.target as Element).closest?.<HTMLElement>("[data-tilt], [data-magnetic]") ?? null;
    if (target !== active) reset();
    if (!target) return;
    active = target;
    const box = target.getBoundingClientRect();
    target.style.setProperty("--px", (((e.clientX - box.left) / box.width) * 2 - 1).toFixed(3));
    target.style.setProperty("--py", (((e.clientY - box.top) / box.height) * 2 - 1).toFixed(3));
  };
  document.addEventListener("pointermove", move, { passive: true });
  document.documentElement.addEventListener("pointerleave", reset);
  return () => {
    document.removeEventListener("pointermove", move);
    document.documentElement.removeEventListener("pointerleave", reset);
  };
}
