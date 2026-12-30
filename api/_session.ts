import crypto from "node:crypto";
import type { ApiRequest, ApiResponse } from "./_types.js";

export const DISCORD_SESSION_COOKIE = "joverse_discord_session";
export const STAFF_SESSION_COOKIE = "joverse_staff_session";
export const GUEST_COOKIE = "joverse_guest";
export const OAUTH_STATE_COOKIE = "joverse_oauth_state";

export interface DiscordSessionPayload {
  discordId: string;
  username: string;
  globalName?: string;
  exp: number;
}

export interface StaffSessionPayload {
  id: string;
  username: string;
  role: "owner" | "admin";
  exp: number;
}

declare global {
  // eslint-disable-next-line no-var
  var __joverseEphemeralSecret: string | undefined;
}

/**
 * AUTH_SESSION_SECRET sebaiknya selalu diisi. Tanpa itu, kunci diturunkan dari rahasia
 * server lain supaya semua instance memakai kunci yang sama dan sesi tidak putus.
 */
function getSigningSecret(): string {
  const envSecret = process.env.AUTH_SESSION_SECRET?.trim();
  if (envSecret && envSecret.length >= 16) return envSecret;

  const serverSecret =
    process.env.DISCORD_CLIENT_SECRET ||
    process.env.UPSTASH_REDIS_REST_TOKEN ||
    process.env.KV_REST_API_TOKEN;
  if (serverSecret) {
    return crypto.createHash("sha256").update(`joverse-session:${serverSecret}`).digest("hex");
  }

  globalThis.__joverseEphemeralSecret ??= crypto.randomBytes(32).toString("hex");
  return globalThis.__joverseEphemeralSecret;
}

export function signToken(purpose: string, payload: object): string {
  const data = Buffer.from(JSON.stringify(payload), "utf8").toString("base64url");
  const sig = crypto
    .createHmac("sha256", getSigningSecret())
    .update(`${purpose}.${data}`)
    .digest("base64url");
  return `${data}.${sig}`;
}

export function verifyToken<T extends { exp: number }>(
  purpose: string,
  token: string | undefined
): T | null {
  if (!token || !token.includes(".")) return null;
  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [data, sig] = parts;
  const expected = crypto
    .createHmac("sha256", getSigningSecret())
    .update(`${purpose}.${data}`)
    .digest("base64url");

  try {
    const a = Buffer.from(sig, "utf8");
    const b = Buffer.from(expected, "utf8");
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
      return null;
    }
    const parsed = JSON.parse(Buffer.from(data, "base64url").toString("utf8")) as T;
    if (typeof parsed.exp !== "number" || Date.now() > parsed.exp) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function parseCookies(req: ApiRequest): Record<string, string> {
  const header = req.headers.cookie;
  const out: Record<string, string> = {};
  if (!header) return out;
  for (const part of header.split(";")) {
    const idx = part.indexOf("=");
    if (idx <= 0) continue;
    const k = part.slice(0, idx).trim();
    const v = part.slice(idx + 1).trim();
    try {
      out[k] = decodeURIComponent(v);
    } catch {
      out[k] = v;
    }
  }
  return out;
}

export function isHttpsRequest(req: ApiRequest): boolean {
  const proto = String(req.headers["x-forwarded-proto"] || "").toLowerCase();
  const host = String(req.headers.host || "").toLowerCase();
  return proto === "https" || (!host.startsWith("localhost") && !host.startsWith("127.0.0.1"));
}

export function appendCookie(res: ApiResponse, cookieStr: string): void {
  const existing = res.getHeader("Set-Cookie");
  if (!existing) {
    res.setHeader("Set-Cookie", [cookieStr]);
  } else if (Array.isArray(existing)) {
    res.setHeader("Set-Cookie", [...existing.map(String), cookieStr]);
  } else {
    res.setHeader("Set-Cookie", [String(existing), cookieStr]);
  }
}

export function setSignedCookie(
  req: ApiRequest,
  res: ApiResponse,
  name: string,
  payload: object,
  maxAgeSeconds: number
): void {
  const token = signToken(name, payload);
  const secure = isHttpsRequest(req) ? "; Secure" : "";
  appendCookie(
    res,
    `${name}=${encodeURIComponent(token)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${maxAgeSeconds}${secure}`
  );
}

export function clearSessionCookie(req: ApiRequest, res: ApiResponse, name: string): void {
  const secure = isHttpsRequest(req) ? "; Secure" : "";
  appendCookie(
    res,
    `${name}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0${secure}`
  );
}

export function readDiscordSession(req: ApiRequest): DiscordSessionPayload | null {
  const cookies = parseCookies(req);
  return verifyToken<DiscordSessionPayload>(DISCORD_SESSION_COOKIE, cookies[DISCORD_SESSION_COOKIE]);
}

export function readStaffSession(req: ApiRequest): StaffSessionPayload | null {
  const cookies = parseCookies(req);
  return verifyToken<StaffSessionPayload>(STAFF_SESSION_COOKIE, cookies[STAFF_SESSION_COOKIE]);
}

export function getOriginUrl(req: ApiRequest): string {
  const proto = String(
    req.headers["x-forwarded-proto"] || (isHttpsRequest(req) ? "https" : "http")
  ).split(",")[0].trim();
  const host = String(req.headers["x-forwarded-host"] || req.headers.host || "localhost:3000")
    .split(",")[0]
    .trim();
  return `${proto}://${host}`;
}

/** Identitas pengirim ditentukan server, tidak pernah dari isi request. */
export function resolveVisitor(
  req: ApiRequest,
  res: ApiResponse
): { id: string; name: string | null; verified: boolean } {
  const staff = readStaffSession(req);
  if (staff) return { id: staff.id, name: staff.username, verified: true };

  const discord = readDiscordSession(req);
  if (discord) {
    return {
      id: `discord_${discord.discordId}`,
      name: discord.globalName || discord.username,
      verified: true,
    };
  }

  const guestId = readGuestId(req);
  if (guestId) return { id: guestId, name: null, verified: false };

  const id = `guest_${crypto.randomBytes(12).toString("hex")}`;
  const maxAge = 60 * 60 * 24 * 365;
  setSignedCookie(req, res, GUEST_COOKIE, { id, exp: Date.now() + maxAge * 1000 }, maxAge);
  return { id, name: null, verified: false };
}

function readGuestId(req: ApiRequest): string | null {
  const token = parseCookies(req)[GUEST_COOKIE];
  return verifyToken<{ id: string; exp: number }>(GUEST_COOKIE, token)?.id ?? null;
}

/** ID pengunjung yang sudah ada, tanpa membuat cookie baru. Aman untuk GET. */
export function currentVisitorId(req: ApiRequest): string | null {
  const discord = readDiscordSession(req);
  return (
    readStaffSession(req)?.id ??
    (discord ? `discord_${discord.discordId}` : readGuestId(req))
  );
}
