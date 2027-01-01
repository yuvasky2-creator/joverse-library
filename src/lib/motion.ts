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
