import crypto from "node:crypto";
import { api, cleanText, first, HttpError, rateLimit, readBody, requireSameOrigin } from "./_http.js";
import {
  clearSessionCookie,
  readStaffSession,
  setSignedCookie,
  STAFF_SESSION_COOKIE,
} from "./_session.js";
import type { StaffSessionPayload } from "./_session.js";

const MAX_AGE_SEC = 60 * 60 * 24 * 3;

function same(a: string, b: string): boolean {
  const hash = (v: string) => crypto.createHash("sha256").update(v).digest();
  return crypto.timingSafeEqual(hash(a), hash(b));
}

export default api(async (req, res) => {
  const action = first(req.query.action) || "session";

  if (req.method === "GET" && action === "session") {
    const session = readStaffSession(req);
    return res.status(200).json({
      user: session ? { username: session.username, role: session.role } : null,
    });
  }

  if (req.method !== "POST") throw new HttpError(405, "Metode tidak didukung.");
  requireSameOrigin(req);

  if (action === "logout") {
    clearSessionCookie(req, res, STAFF_SESSION_COOKIE);
    return res.status(200).json({ success: true });
  }
  if (action !== "login") throw new HttpError(400, "Aksi tidak dikenal.");

  await rateLimit(req, "login", 6, 15 * 60);

  const body = readBody(req);
  const username = cleanText(body.username, 80);
  const password = typeof body.password === "string" ? body.password.trim().slice(0, 200) : "";

  const accounts = [
    { role: "owner" as const, id: "owner_joverse_001", user: process.env.OWNER_USERNAME, pass: process.env.OWNER_PASSWORD },
    { role: "admin" as const, id: "admin_joverse_002", user: process.env.ADMIN_USERNAME, pass: process.env.ADMIN_PASSWORD },
  ].filter((a) => a.user?.trim() && a.pass?.trim());
  if (accounts.length === 0) {
    throw new HttpError(503, "Akun staf belum dikonfigurasi di server.");
  }

  const account = accounts.find(
    (a) => [same(username, a.user!.trim()), same(password, a.pass!.trim())].every(Boolean)
  );
  if (!account) throw new HttpError(401, "Username atau password salah.");

  const session: StaffSessionPayload = {
    id: account.id,
    username: account.user!.trim(),
    role: account.role,
    exp: Date.now() + MAX_AGE_SEC * 1000,
  };
  setSignedCookie(req, res, STAFF_SESSION_COOKIE, session, MAX_AGE_SEC);
  return res.status(200).json({ user: { username: session.username, role: session.role } });
});
