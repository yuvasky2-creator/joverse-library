import { createHash } from "node:crypto";
import type { ApiRequest, ApiResponse } from "./_types.js";
import { db, hasDb, rows } from "./_db.js";

/** Kesalahan yang pesannya aman ditampilkan ke pengguna. */
export class HttpError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

export function first(value: string | string[] | undefined): string {
  return (Array.isArray(value) ? value[0] : value) || "";
}

/** Bungkus handler: header no-store dan error internal tidak pernah bocor ke klien. */
export function api(handler: (req: ApiRequest, res: ApiResponse) => Promise<unknown>) {
  return async (req: ApiRequest, res: ApiResponse) => {
    res.setHeader("Cache-Control", "no-store, max-age=0");
    try {
      await handler(req, res);
    } catch (err) {
      if (err instanceof HttpError) {
        res.status(err.status).json({ success: false, error: err.message });
        return;
      }
      console.error("API error:", err);
      res.status(500).json({ success: false, error: "Terjadi kesalahan pada server." });
    }
  };
}

/** Tolak POST dari situs lain (CSRF). Browser selalu mengirim Origin pada POST. */
export function requireSameOrigin(req: ApiRequest): void {
  const origin = req.headers.origin;
  const host = first(req.headers["x-forwarded-host"]) || req.headers.host || "";
  let originHost = "";
  try {
    originHost = origin ? new URL(origin).host : "";
  } catch {
    // origin tidak valid, ditolak di bawah
  }
  if (!originHost || originHost !== host.split(",")[0].trim()) {
    throw new HttpError(403, "Permintaan ditolak.");
  }
}

export function readBody(req: ApiRequest): Record<string, unknown> {
  let body: unknown;
  try {
    body = typeof req.body === "string" ? JSON.parse(req.body) : req.body;
  } catch {
    throw new HttpError(400, "Data yang dikirim tidak valid.");
  }
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    throw new HttpError(400, "Data yang dikirim tidak valid.");
  }
  return body as Record<string, unknown>;
}

export function cleanText(input: unknown, maxLen: number): string {
  if (typeof input !== "string" && typeof input !== "number") return "";
  return String(input)
    .replace(/[\u0000-\u001f\u007f\u200b-\u200f\u202a-\u202e\u2066-\u2069]+/g, " ")
    .trim()
    .slice(0, maxLen);
}

const memoryHits = new Map<string, { count: number; resetAt: number }>();

/**
 * Batasi jumlah aksi per alamat IP. Dihitung di database supaya berlaku untuk semua
 * server; tanpa database, dihitung per server.
 */
export async function rateLimit(req: ApiRequest, bucket: string, max: number, windowSec: number): Promise<void> {
  const ip =
    first(req.headers["x-real-ip"]) ||
    first(req.headers["x-forwarded-for"]).split(",")[0].trim() ||
    req.socket?.remoteAddress ||
    "unknown";
  const key = `${bucket}:${createHash("sha256").update(ip).digest("hex").slice(0, 24)}`;

  let count: number;
  if (hasDb()) {
    const source = await db();
    const [hit] = await rows<{ hits: number }>(
      source,
      `insert into rate_limits values ($1, 1, now() + make_interval(secs => $2))
       on conflict (key) do update set
         hits = case when rate_limits.reset_at < now() then 1 else rate_limits.hits + 1 end,
         reset_at = case when rate_limits.reset_at < now() then excluded.reset_at else rate_limits.reset_at end
       returning hits`,
      [key, windowSec]
    );
    count = hit.hits;
    if (Math.random() < 0.02) await source.query("delete from rate_limits where reset_at < now()");
  } else {
    const now = Date.now();
    const hit = memoryHits.get(key);
    count = hit && hit.resetAt > now ? hit.count + 1 : 1;
    memoryHits.set(key, { count, resetAt: count === 1 ? now + windowSec * 1000 : hit!.resetAt });
  }
  if (count > max) throw new HttpError(429, "Terlalu banyak percobaan. Coba lagi beberapa saat lagi.");
}
