import React, { createContext, useCallback, useContext, useRef, useState } from "react";

type Notify = (message: string, isError?: boolean) => void;
const ToastContext = createContext<Notify>(() => {});
export const useToast = () => useContext(ToastContext);

export const ToastProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [toast, setToast] = useState<{ message: string; isError: boolean } | null>(null);
  const timer = useRef<number>();

  const notify = useCallback<Notify>((message, isError = false) => {
    window.clearTimeout(timer.current);
    setToast({ message, isError });
    timer.current = window.setTimeout(() => setToast(null), 5000);
  }, []);

  return (
    <ToastContext.Provider value={notify}>
      {children}
      <div
        role="status"
        aria-live="polite"
        className="pointer-events-none fixed inset-x-5 bottom-5 z-50 flex justify-center"
      >
        {toast && (
          <p
            className={`max-w-md rounded-[3px] border bg-raised px-5 py-3.5 text-sm font-semibold shadow-2xl ${
              toast.isError ? "border-red/50 text-red" : "border-green/50"
            }`}
          >
            {toast.message}
          </p>
        )}
      </div>
    </ToastContext.Provider>
  );
};
