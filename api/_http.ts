import { createHash } from "node:crypto";
import type { ApiRequest, ApiResponse } from "./_types.js";
import { redisPipeline } from "./_redis.js";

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
 * Batasi jumlah aksi per alamat IP. Dengan Redis, batas berlaku untuk semua instance;
 * tanpa Redis, batas berlaku per instance server.
 */
export async function rateLimit(
  req: ApiRequest,
  bucket: string,
  max: number,
  windowSec: number
): Promise<void> {
  const ip =
    first(req.headers["x-real-ip"]) ||
    first(req.headers["x-forwarded-for"]).split(",")[0].trim() ||
    req.socket?.remoteAddress ||
    "unknown";
  const key = `jv:rl:${bucket}:${createHash("sha256").update(ip).digest("hex").slice(0, 24)}`;

  let count: number | null = null;
  const redis = await redisPipeline([
    ["SET", key, 0, "EX", windowSec, "NX"],
    ["INCR", key],
  ]);
  if (redis) count = Number(redis[1]?.result) || null;

  if (count === null) {
    const now = Date.now();
    if (memoryHits.size > 5000) {
      for (const [k, v] of memoryHits) if (v.resetAt < now) memoryHits.delete(k);
    }
    const hit = memoryHits.get(key);
    if (!hit || hit.resetAt < now) {
      memoryHits.set(key, { count: 1, resetAt: now + windowSec * 1000 });
      count = 1;
    } else {
      count = ++hit.count;
    }
  }

  if (count > max) {
    throw new HttpError(429, "Terlalu banyak percobaan. Coba lagi beberapa saat lagi.");
  }
}
