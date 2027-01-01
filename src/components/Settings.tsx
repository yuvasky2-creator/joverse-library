import React, { useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";
import { reducedMotion } from "@/lib/motion";
import { setPref, usePrefs } from "@/lib/prefs";
import type { Prefs } from "@/lib/prefs";

const OPTIONS: [keyof Prefs, string][] = [
  ["motion", "Semua animasi"],
  ["field", "Latar hidup"],
  ["logo", "Logo 3D"],
  ["clicks", "Efek klik"],
];

/** Pop up saklar tampilan. Berguna juga untuk HP yang berat menjalankan animasi. */
export const Settings: React.FC<{ onClose: () => void }> = ({ onClose }) => {
  const dialog = useRef<HTMLDialogElement>(null);
  const prefs = usePrefs();
  useEffect(() => {
    const el = dialog.current;
    el?.showModal();
    return () => el?.close();
  }, []);
  const close = () => {
    if (reducedMotion() || !dialog.current) return onClose();
    dialog.current
      .animate({ opacity: [1, 0], transform: ["none", "translateY(14px) scale(0.95)"] }, { duration: 180, easing: "ease-in", fill: "forwards" })
      .finished.then(onClose, onClose);
  };
  return createPortal(
    <dialog
      ref={dialog}
      aria-labelledby="judul-tampilan"
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
      onClick={(e) => e.target === e.currentTarget && close()}
      className="pop m-auto w-[min(30rem,calc(100vw-1.5rem))] rounded-lg p-0 text-text"
    >
      <div className="p-4 sm:p-5">
        <div className="flex items-center justify-between gap-4 pl-1.5">
          <h2 id="judul-tampilan" className="h2">
            Tampilan
          </h2>
          <button type="button" aria-label="Tutup" onClick={close} className="btn btn-line btn-sm w-11 !px-0">
            <X aria-hidden="true" />
          </button>
        </div>
        <div className="mt-4 grid grid-cols-2 gap-2.5">
          {OPTIONS.map(([name, label]) => {
            const locked = name !== "motion" && !prefs.motion;
            const on = prefs[name] && !locked;
            return (
              <button key={name} type="button" role="switch" aria-checked={on} disabled={locked} onClick={() => setPref(name, !on)} className="switch-card">
                <span>{label}</span>
                <span className="flex items-center justify-between">
                  <span className="switch" />
                  <span className="text-[0.85rem]" aria-hidden="true">
                    {on ? "Nyala" : "Mati"}
                  </span>
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </dialog>,
    document.body
  );
};
