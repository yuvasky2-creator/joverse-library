import { useCallback, useEffect, useState } from "react";

export class ApiError extends Error {}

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
          : "Server sedang bermasalah. Coba lagi sebentar lagi.")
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

export const errorText = (err: unknown) =>
  err instanceof ApiError ? err.message : "Terjadi kesalahan. Coba lagi.";

const memory = new Map<string, unknown>();

/** Ambil data GET dan simpan di memori supaya pindah halaman tidak memuat ulang dari nol. */
export function useData<T>(url: string) {
  const [data, setData] = useState<T | null>(() => (memory.get(url) as T) ?? null);
  const [error, setError] = useState("");

  const store = useCallback(
    (next: T) => {
      memory.set(url, next);
      setData(next);
    },
    [url]
  );
  const reload = useCallback(() => {
    setError("");
    get<T>(url).then(store, (err) => setError(errorText(err)));
  }, [url, store]);

  useEffect(reload, [reload]);
  return { data, error, reload, setData: store };
}
