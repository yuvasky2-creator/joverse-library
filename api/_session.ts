import crypto from "crypto";
import type { VercelRequest, VercelResponse } from "@vercel/node";

export const DISCORD_SESSION_COOKIE = "joverse_discord_session";
export const STAFF_SESSION_COOKIE = "joverse_staff_session";
export const OAUTH_STATE_COOKIE = "joverse_oauth_state";

export interface DiscordSessionPayload {
  discordId: string;
  username: string;
  globalName?: string;
  avatarUrl?: string;
  isMember: boolean;
  guildId: string;
  accessToken: string;
  checkedAt: number;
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

function getSigningSecret(): string {
  const envSecret = process.env.AUTH_SESSION_SECRET?.trim();
  if (envSecret && envSecret.length >= 16) {
    return envSecret;
  }
  if (!globalThis.__joverseEphemeralSecret) {
    globalThis.__joverseEphemeralSecret = crypto.randomBytes(32).toString("hex");
  }
  return globalThis.__joverseEphemeralSecret;
}

export function signToken(payload: object): string {
  const data = Buffer.from(JSON.stringify(payload), "utf8").toString("base64url");
  const sig = crypto
    .createHmac("sha256", getSigningSecret())
    .update(data)
    .digest("base64url");
  return `${data}.${sig}`;
}

export function verifyToken<T extends { exp?: number }>(token: string | undefined): T | null {
  if (!token || !token.includes(".")) return null;
  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [data, sig] = parts;
  const expected = crypto
    .createHmac("sha256", getSigningSecret())
    .update(data)
    .digest("base64url");

  try {
    const a = Buffer.from(sig, "utf8");
    const b = Buffer.from(expected, "utf8");
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
      return null;
    }
    const parsed = JSON.parse(Buffer.from(data, "base64url").toString("utf8")) as T;
    if (typeof parsed.exp === "number" && Date.now() > parsed.exp) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function parseCookies(req: VercelRequest): Record<string, string> {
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

export function isHttpsRequest(req: VercelRequest): boolean {
  const proto = String(req.headers["x-forwarded-proto"] || "").toLowerCase();
  const host = String(req.headers.host || "").toLowerCase();
  return proto === "https" || (!host.startsWith("localhost") && !host.startsWith("127.0.0.1"));
}

export function appendCookie(res: VercelResponse, cookieStr: string): void {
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
  req: VercelRequest,
  res: VercelResponse,
  name: string,
  payload: object,
  maxAgeSeconds: number
): void {
  const token = signToken(payload);
  const secure = isHttpsRequest(req) ? "; Secure" : "";
  appendCookie(
    res,
    `${name}=${encodeURIComponent(token)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${maxAgeSeconds}${secure}`
  );
}

export function clearSessionCookie(req: VercelRequest, res: VercelResponse, name: string): void {
  const secure = isHttpsRequest(req) ? "; Secure" : "";
  appendCookie(
    res,
    `${name}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0${secure}`
  );
}

export function readDiscordSession(req: VercelRequest): DiscordSessionPayload | null {
  const cookies = parseCookies(req);
  return verifyToken<DiscordSessionPayload>(cookies[DISCORD_SESSION_COOKIE]);
}

export function readStaffSession(req: VercelRequest): StaffSessionPayload | null {
  const cookies = parseCookies(req);
  return verifyToken<StaffSessionPayload>(cookies[STAFF_SESSION_COOKIE]);
}

export function getOriginUrl(req: VercelRequest): string {
  const proto = String(
    req.headers["x-forwarded-proto"] || (isHttpsRequest(req) ? "https" : "http")
  ).split(",")[0].trim();
  const host = String(req.headers["x-forwarded-host"] || req.headers.host || "localhost:3000")
    .split(",")[0]
    .trim();
  return `${proto}://${host}`;
}
