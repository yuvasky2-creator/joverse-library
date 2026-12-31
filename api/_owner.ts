/** Akun dan sesi Owner. Satu-satunya jalan masuk ke data Admin Panel. */
import crypto from "node:crypto";
import { promisify } from "node:util";
import { db, hasDb, rows } from "./_db.js";
import { HttpError } from "./_http.js";
import { appendCookie, isHttpsRequest, parseCookies } from "./_session.js";
import type { ApiRequest, ApiResponse } from "./_types.js";

const SESSION_HOURS = 12;
const scrypt = promisify(crypto.scrypt) as (pass: string, salt: Buffer, len: number) => Promise<Buffer>;
const sha256 = (text: string) => crypto.createHash("sha256").update(text).digest("hex");

export interface Owner {
  id: string;
  username: string;
}

async function hashPassword(password: string): Promise<string> {
  const salt = crypto.randomBytes(16);
  return `${salt.toString("hex")}:${(await scrypt(password, salt, 64)).toString("hex")}`;
}

async function matches(password: string, stored: string): Promise<boolean> {
  const [salt, hash] = stored.split(":");
  const actual = await scrypt(password, Buffer.from(salt, "hex"), 64);
  return crypto.timingSafeEqual(actual, Buffer.from(hash, "hex"));
}

/**
 * Akun dibuat dari OWNER_USERNAME dan OWNER_PASSWORD. Mengganti isinya di Vercel
 * mengatur ulang akun, jadi Owner yang lupa password selalu bisa masuk lagi.
 */
async function syncAccount(): Promise<void> {
  const username = process.env.OWNER_USERNAME?.trim();
  const password = process.env.OWNER_PASSWORD?.trim();
  if (!username || !password) throw new HttpError(503, "Akun Owner belum dikonfigurasi di server.");
  if (password.length < 10) throw new HttpError(503, "OWNER_PASSWORD di server minimal 10 karakter.");
  const source = await db();
  const [user] = await rows<{ env_mark: string }>(source, "select env_mark from admin_users limit 1");
  if (user && (await matches(`${username}\n${password}`, user.env_mark))) return;
  await source.query("delete from admin_users");
  await source.query("insert into admin_users (username, password_hash, env_mark) values ($1, $2, $3)", [
    username,
    await hashPassword(password),
    await hashPassword(`${username}\n${password}`),
  ]);
}

const DUMMY = `${"0".repeat(32)}:${"0".repeat(128)}`;

export async function login(username: string, password: string): Promise<Owner> {
  await syncAccount();
  const [user] = await rows<Owner & { password_hash: string }>(
    await db(),
    "select id, username, password_hash from admin_users where lower(username) = lower($1)",
    [username]
  );
  // Password tetap dihitung walau username salah, supaya lama jawabannya sama.
  const valid = await matches(password, user?.password_hash ?? DUMMY);
  if (!user || !valid) throw new HttpError(401, "Username atau password salah.");
  return { id: user.id, username: user.username };
}

export async function changePassword(owner: Owner, current: string, next: string): Promise<void> {
  const source = await db();
  const [user] = await rows<{ password_hash: string }>(source, "select password_hash from admin_users where id = $1", [owner.id]);
  if (!user || !(await matches(current, user.password_hash))) throw new HttpError(400, "Password lama salah.");
  if (next.length < 10) throw new HttpError(400, "Password baru minimal 10 karakter.");
  await source.query("update admin_users set password_hash = $2 where id = $1", [owner.id, await hashPassword(next)]);
  await source.query("delete from sessions where user_id = $1", [owner.id]);
}

// Awalan __Host- membuat browser menolak cookie yang dikirim lewat HTTP atau dari subdomain lain.
const cookieName = (req: ApiRequest) => (isHttpsRequest(req) ? "__Host-owner" : "owner");

function setCookie(req: ApiRequest, res: ApiResponse, value: string, maxAge: number): void {
  const secure = isHttpsRequest(req) ? "; Secure" : "";
  appendCookie(res, `${cookieName(req)}=${value}; Path=/; HttpOnly; SameSite=Strict; Max-Age=${maxAge}${secure}`);
}

export async function startSession(req: ApiRequest, res: ApiResponse, owner: Owner): Promise<void> {
  const source = await db();
  // Yang disimpan hanya hash token, jadi isi database tidak bisa dipakai untuk masuk.
  const token = crypto.randomBytes(32).toString("base64url");
  await source.query("delete from sessions where expires_at < now()");
  await source.query("insert into sessions values ($1, $2, now() + make_interval(hours => $3))", [
    sha256(token),
    owner.id,
    SESSION_HOURS,
  ]);
  setCookie(req, res, token, SESSION_HOURS * 3600);
}

export async function endSession(req: ApiRequest, res: ApiResponse): Promise<void> {
  const token = parseCookies(req)[cookieName(req)];
  if (token && hasDb()) await (await db()).query("delete from sessions where token_hash = $1", [sha256(token)]);
  setCookie(req, res, "", 0);
}

export async function currentOwner(req: ApiRequest): Promise<Owner | null> {
  const token = parseCookies(req)[cookieName(req)];
  if (!token || !hasDb()) return null;
  const [owner] = await rows<Owner>(
    await db(),
    `select u.id, u.username from sessions s join admin_users u on u.id = s.user_id
     where s.token_hash = $1 and s.expires_at > now()`,
    [sha256(token)]
  );
  return owner ?? null;
}

export async function requireOwner(req: ApiRequest): Promise<Owner> {
  const owner = await currentOwner(req);
  if (!owner) throw new HttpError(401, "Sesi berakhir. Silakan masuk lagi.");
  return owner;
}
