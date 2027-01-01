import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { Check, TriangleAlert } from "lucide-react";

type Notify = (message: string, isError?: boolean) => void;
const ToastContext = createContext<Notify>(() => {});
export const useToast = () => useContext(ToastContext);

export const ToastProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [toast, setToast] = useState<{ message: string; isError: boolean; id: number } | null>(null);
  const timer = useRef<number>();
  const box = useRef<HTMLDivElement>(null);

  const notify = useCallback<Notify>((message, isError = false) => {
    window.clearTimeout(timer.current);
    setToast({ message, isError, id: Date.now() });
    timer.current = window.setTimeout(() => setToast(null), isError ? 8000 : 4500);
  }, []);

  // Popover berada di lapisan teratas browser, jadi tetap terlihat di atas <dialog>.
  useEffect(() => {
    const el = box.current;
    if (!el?.showPopover) return;
    if (el.matches(":popover-open")) el.hidePopover();
    if (toast) el.showPopover();
  }, [toast]);

  return (
    <ToastContext.Provider value={notify}>
      {children}
      <div
        ref={box}
        {...{ popover: "manual" }}
        role="status"
        aria-live="polite"
        className="pointer-events-none fixed inset-x-0 bottom-6 top-auto z-50 m-0 w-full justify-center border-0 bg-transparent px-5 text-text [&:popover-open]:flex"
      >
        {toast && (
          <p
            key={toast.id}
            className="toast relative flex max-w-md items-start gap-3 overflow-hidden rounded border border-line bg-raised px-5 py-3.5 font-semibold leading-snug shadow-2xl"
          >
            {toast.isError ? (
              <TriangleAlert className="mt-0.5 h-5 w-5 shrink-0 text-red" aria-hidden="true" />
            ) : (
              <Check className="mt-0.5 h-5 w-5 shrink-0 text-green" aria-hidden="true" />
            )}
            {toast.message}
            <span aria-hidden="true" className="toast-time" style={{ animationDuration: toast.isError ? "8s" : "4.5s" }} />
          </p>
        )}
      </div>
    </ToastContext.Provider>
  );
};
