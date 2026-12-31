import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { ArrowDown, ArrowUp, Plus, Trash2, X } from "lucide-react";
import type { AdminData, Fact } from "../../shared/content";
import { ApiError, errorText, post } from "@/lib/api";
import { useToast } from "@/components/Toast";

/* ---------- Data bersama ---------- */

interface AdminContext {
  data: AdminData;
  /** Jalankan aksi di server. Mengembalikan pesan kesalahan, atau kosong bila berhasil. */
  act: (action: string, body: object, success: string) => Promise<string>;
  setData: (data: AdminData) => void;
}
const Context = createContext<AdminContext>(null!);
export const useAdmin = () => useContext(Context);

export const AdminProvider: React.FC<{
  data: AdminData;
  setData: (data: AdminData) => void;
  onExpired: () => void;
  children: React.ReactNode;
}> = ({ data, setData, onExpired, children }) => {
  const notify = useToast();
  const act = useCallback<AdminContext["act"]>(
    async (action, body, success) => {
      try {
        const result = await post<{ data: AdminData }>("/api/admin", { action, ...body });
        setData(result.data);
        if (success) notify(success);
        return "";
      } catch (err) {
        if (err instanceof ApiError && err.status === 401) onExpired();
        notify(errorText(err), true);
        return errorText(err);
      }
    },
    [notify, setData, onExpired]
  );
  return <Context.Provider value={{ data, act, setData }}>{children}</Context.Provider>;
};

/* ---------- Dialog ---------- */

export const Modal: React.FC<{
  title: string;
  onClose: () => void;
  wide?: boolean;
  children: React.ReactNode;
}> = ({ title, onClose, wide, children }) => {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const el = dialog.current;
    el?.showModal();
    return () => el?.close();
  }, []);
  return (
    <dialog
      ref={dialog}
      aria-label={title}
      onCancel={(e) => {
        if (e.target !== e.currentTarget) return;
        e.preventDefault();
        onClose();
      }}
      className={`admin m-auto max-h-[calc(100dvh-1.5rem)] w-[calc(100vw-1.5rem)] overflow-y-auto rounded-lg bg-white p-0 text-text shadow-2xl ${wide ? "max-w-5xl" : "max-w-lg"}`}
    >
      <div className="sticky top-0 z-20 flex items-center justify-between gap-4 border-b border-line bg-white px-5 py-3 sm:px-7">
        <h2 className="text-xl">{title}</h2>
        <button type="button" onClick={onClose} aria-label="Tutup" className="-mr-2 grid h-11 w-11 place-items-center rounded hover:bg-text/10">
          <X className="h-5 w-5" />
        </button>
      </div>
      <div className="p-5 sm:p-7">{children}</div>
    </dialog>
  );
};

export const Confirm: React.FC<{
  title: string;
  text: string;
  yes: string;
  onYes: () => Promise<unknown> | void;
  onClose: () => void;
}> = ({ title, text, yes, onYes, onClose }) => {
  const [busy, setBusy] = useState(false);
  return (
    <Modal title={title} onClose={onClose}>
      <p>{text}</p>
      <div className="mt-6 flex flex-wrap justify-end gap-3">
        <button type="button" className="btn btn-line btn-sm" onClick={onClose}>
          Batal
        </button>
        <button
          type="button"
          disabled={busy}
          className="btn btn-sm bg-[#c02a2a] text-white hover:bg-[#9f1f1f]"
          onClick={async () => {
            setBusy(true);
            await onYes();
            setBusy(false);
            onClose();
          }}
        >
          {busy ? "Menghapus..." : yes}
        </button>
      </div>
    </Modal>
  );
};

/** Formulir di dalam dialog: menjaga perubahan yang belum disimpan dan menampilkan kesalahan server. */
export function FormModal<T>({
  title,
  initial,
  value,
  busy,
  onSave,
  onClose,
  children,
}: {
  title: string;
  initial: T;
  value: T;
  /** Alasan belum bisa disimpan, misalnya unggahan masih berjalan. */
  busy?: string;
  onSave: () => Promise<string>;
  onClose: () => void;
  children: React.ReactNode;
}) {
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [asking, setAsking] = useState(false);
  const dirty = JSON.stringify(initial) !== JSON.stringify(value);
  const close = () => (dirty || busy ? setAsking(true) : onClose());

  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    addEventListener("beforeunload", warn);
    return () => removeEventListener("beforeunload", warn);
  }, [dirty]);

  return (
    <Modal title={title} onClose={close} wide>
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          setSaving(true);
          setError("");
          const failed = await onSave();
          setSaving(false);
          if (failed) setError(failed);
          else onClose();
        }}
      >
        <div className="grid gap-6">{children}</div>
        <div className="sticky bottom-0 z-10 -mx-5 -mb-5 mt-8 flex flex-wrap items-center justify-end gap-3 border-t border-line bg-white px-5 py-4 sm:-mx-7 sm:-mb-7 sm:px-7">
          {(error || busy) && (
            <p role="alert" className={`mr-auto font-semibold ${error ? "text-[#b02020]" : "text-mid"}`}>
              {error || busy}
            </p>
          )}
          <button type="button" className="btn btn-line btn-sm" onClick={close}>
            Batal
          </button>
          <button type="submit" className="btn btn-main btn-sm" disabled={saving || Boolean(busy)}>
            {saving ? "Menyimpan..." : "Simpan"}
          </button>
        </div>
      </form>
      {asking && (
        <Modal title="Buang perubahan?" onClose={() => setAsking(false)}>
          <p>Perubahan di formulir ini belum disimpan.</p>
          <div className="mt-6 flex flex-wrap justify-end gap-3">
            <button type="button" className="btn btn-line btn-sm" onClick={() => setAsking(false)}>
              Lanjut mengedit
            </button>
            <button type="button" className="btn btn-sm bg-[#c02a2a] text-white hover:bg-[#9f1f1f]" onClick={onClose}>
              Buang perubahan
            </button>
          </div>
        </Modal>
      )}
    </Modal>
  );
}

/* ---------- Bidang isian ---------- */

export const Text: React.FC<{
  label: string;
  value: string;
  onChange: (value: string) => void;
  hint?: string;
  rows?: number;
  max: number;
  required?: boolean;
  type?: string;
  placeholder?: string;
}> = ({ label, value, onChange, hint, rows, max, ...rest }) => {
  const props = {
    className: "field",
    value,
    maxLength: max,
    onChange: (e: { target: { value: string } }) => onChange(e.target.value),
    ...rest,
  };
  return (
    <label className="block">
      <span className="label">{label}</span>
      {rows ? <textarea rows={rows} {...props} /> : <input {...props} />}
      {hint && <span className="mt-1.5 block text-[0.95rem] text-mid">{hint}</span>}
    </label>
  );
};

export const Select: React.FC<{ label: string; value: string; onChange: (value: string) => void; options: [string, string][] }> = ({
  label,
  value,
  onChange,
  options,
}) => (
  <label className="block">
    <span className="label">{label}</span>
    <select className="field" value={value} onChange={(e) => onChange(e.target.value)}>
      {options.map(([v, text]) => (
        <option key={v} value={v}>
          {text}
        </option>
      ))}
    </select>
  </label>
);

export const Switch: React.FC<{ label: string; hint?: string; checked: boolean; onChange: (value: boolean) => void }> = ({
  label,
  hint,
  checked,
  onChange,
}) => (
  <label className="flex min-h-[2.75rem] cursor-pointer items-center gap-3">
    <input type="checkbox" role="switch" className="peer sr-only" checked={checked} onChange={(e) => onChange(e.target.checked)} />
    <span aria-hidden="true" className="relative h-7 w-12 shrink-0 rounded-full bg-text/40 transition-colors after:absolute after:left-1 after:top-1 after:h-5 after:w-5 after:rounded-full after:bg-white after:transition-transform peer-checked:bg-blue peer-checked:after:translate-x-5 peer-focus-visible:outline peer-focus-visible:outline-[3px] peer-focus-visible:outline-offset-2 peer-focus-visible:outline-sky" />
    <span>
      <span className="font-semibold">{label}</span>
      {hint && <span className="block text-[0.95rem] leading-snug text-mid">{hint}</span>}
    </span>
  </label>
);

export const Facts: React.FC<{
  label: string;
  hint?: string;
  value: Fact[];
  onChange: (value: Fact[]) => void;
  names: [string, string];
  max?: number;
}> = ({ label, hint, value, onChange, names, max = 12 }) => (
  <fieldset>
    <legend className="label">{label}</legend>
    {hint && <p className="-mt-1 mb-3 text-[0.95rem] text-mid">{hint}</p>}
    <div className="grid gap-2">
      {value.map((f, i) => {
        const set = (part: Partial<Fact>) => onChange(value.map((x, j) => (j === i ? { ...x, ...part } : x)));
        return (
          <div key={i} className="grid grid-cols-[1fr_1.5fr_auto] gap-2">
            <input className="field" aria-label={`${names[0]} ${i + 1}`} placeholder={names[0]} maxLength={40} value={f.label} onChange={(e) => set({ label: e.target.value })} />
            <input className="field" aria-label={`${names[1]} ${i + 1}`} placeholder={names[1]} maxLength={300} value={f.value} onChange={(e) => set({ value: e.target.value })} />
            <IconButton label={`Hapus baris ${i + 1}`} onClick={() => onChange(value.filter((_, j) => j !== i))}>
              <Trash2 className="h-5 w-5" />
            </IconButton>
          </div>
        );
      })}
    </div>
    {value.length < max && (
      <button type="button" className="btn btn-line btn-sm mt-2" onClick={() => onChange([...value, { label: "", value: "" }])}>
        <Plus className="h-4 w-4" aria-hidden="true" /> Tambah baris
      </button>
    )}
  </fieldset>
);

/* ---------- Bagian kecil ---------- */

export const IconButton: React.FC<React.ButtonHTMLAttributes<HTMLButtonElement> & { label: string }> = ({ label, className = "", ...props }) => (
  <button
    type="button"
    aria-label={label}
    title={label}
    className={`grid h-11 w-11 shrink-0 place-items-center rounded transition-colors hover:bg-text/10 disabled:opacity-30 ${className}`}
    {...props}
  />
);

export const Badge: React.FC<{ tone?: "on" | "off" | "blue"; children: React.ReactNode }> = ({ tone = "off", children }) => (
  <span
    className={`inline-block whitespace-nowrap rounded px-2.5 py-1 text-[0.9rem] font-semibold leading-none ${
      tone === "on" ? "bg-[#d3f3e2] text-[#0a5a38]" : tone === "blue" ? "bg-[#dbe5ff] text-[#1640b8]" : "bg-text/10 text-mid"
    }`}
  >
    {children}
  </span>
);

export const move = <T,>(list: T[], from: number, to: number): T[] => {
  const next = [...list];
  next.splice(to, 0, ...next.splice(from, 1));
  return next;
};

export const MoveButtons: React.FC<{ name: string; index: number; count: number; onMove: (to: number) => void }> = ({ name, index, count, onMove }) => (
  <span className="flex">
    <IconButton label={`Naikkan ${name}`} disabled={index === 0} onClick={() => onMove(index - 1)}>
      <ArrowUp className="h-5 w-5" />
    </IconButton>
    <IconButton label={`Turunkan ${name}`} disabled={index === count - 1} onClick={() => onMove(index + 1)}>
      <ArrowDown className="h-5 w-5" />
    </IconButton>
  </span>
);

export const Head: React.FC<{ title: string; children?: React.ReactNode }> = ({ title, children }) => (
  <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
    <h1 className="text-[1.9rem]">{title}</h1>
    <div className="flex flex-wrap gap-3">{children}</div>
  </div>
);

export const Empty: React.FC<{ title: string; text: string; children?: React.ReactNode }> = ({ title, text, children }) => (
  <div className="card px-6 py-14 text-center">
    <h2 className="text-xl">{title}</h2>
    <p className="mx-auto mt-2 max-w-md text-mid">{text}</p>
    {children && <div className="mt-6">{children}</div>}
  </div>
);
