import { useCallback, useEffect, useState } from "react";

export class ApiError extends Error {
  constructor(message: string, public status = 0) {
    super(message);
  }
}

async function request<T>(url: string, init?: RequestInit): Promise<T> {
  let res: Response;
  try {
    res = await fetch(url, { credentials: "same-origin", ...init });
  } catch {
    throw new ApiError("Koneksi terputus. Periksa internet lalu coba lagi.");
  }
  const data = await res.json().catch(() => null);
  if (!res.ok || data === null) {
    throw new ApiError(
      data?.error ||
        (res.status === 413
          ? "Ukuran kiriman terlalu besar."
          : "Server sedang bermasalah. Coba lagi sebentar lagi."),
      res.status
    );
  }
  return data as T;
}

export const get = <T>(url: string) => request<T>(url);

export const post = <T>(url: string, body: object = {}) =>
  request<T>(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });

/** Kirim satu foto sebagai data biner. */
export const upload = <T>(url: string, file: Blob) =>
  request<T>(url, { method: "POST", headers: { "Content-Type": "application/octet-stream" }, body: file });

export const errorText = (err: unknown) =>
  err instanceof ApiError ? err.message : "Terjadi kesalahan. Coba lagi.";

const memory = new Map<string, unknown>();

/** Ambil data GET dan simpan di memori supaya pindah halaman tidak memuat ulang dari nol. */
export function useData<T>(url: string) {
  const [state, setState] = useState<{ url: string; data: T | null; error: string }>({ url, data: null, error: "" });
  const current = state.url === url ? state : null;

  const store = useCallback(
    (data: T) => {
      memory.set(url, data);
      setState({ url, data, error: "" });
    },
    [url]
  );
  const reload = useCallback(() => {
    get<T>(url).then(store, (err) => setState({ url, data: (memory.get(url) as T) ?? null, error: errorText(err) }));
  }, [url, store]);

  useEffect(reload, [reload]);
  return { data: current?.data ?? (memory.get(url) as T | undefined) ?? null, error: current?.error ?? "", reload, setData: store };
}
