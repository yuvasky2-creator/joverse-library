/** PostgreSQL. Tabel dibuat dan diperbarui otomatis saat server pertama kali dipakai. */
import pg from "pg";
import { HttpError } from "./_http.js";
import { migrate } from "./_schema.js";

export type Db = pg.PoolClient | pg.Pool;

const url = () => process.env.DATABASE_URL?.trim() || process.env.POSTGRES_URL?.trim() || "";

export const hasDb = () => Boolean(url());

let pool: pg.Pool | undefined;
let ready: Promise<unknown> | undefined;

const unavailable = () => new HttpError(503, "Database sedang tidak bisa dihubungi. Coba lagi sebentar lagi.");

export async function db(): Promise<pg.Pool> {
  if (!hasDb()) throw new HttpError(503, "Database belum dihubungkan di server.");
  if (!pool) {
    pool = new pg.Pool({
      connectionString: url(),
      max: 3,
      idleTimeoutMillis: 10_000,
      connectionTimeoutMillis: 8_000,
    });
    // Koneksi menganggur yang diputus penyedia database tidak boleh mematikan server.
    pool.on("error", (err) => console.error("Koneksi database terputus:", err.message));
  }
  const current = pool;
  ready ??= tx(current, migrate);
  try {
    await ready;
  } catch (err) {
    ready = undefined;
    console.error("Database gagal disiapkan:", err);
    throw unavailable();
  }
  return current;
}

async function tx<T>(source: pg.Pool, run: (client: pg.PoolClient) => Promise<T>): Promise<T> {
  const client = await source.connect();
  try {
    await client.query("begin");
    const result = await run(client);
    await client.query("commit");
    return result;
  } catch (err) {
    await client.query("rollback").catch(() => {});
    throw err;
  } finally {
    client.release();
  }
}

/** Semua perubahan di dalamnya tersimpan bersama, atau tidak sama sekali. */
export const transaction = async <T>(run: (client: pg.PoolClient) => Promise<T>): Promise<T> => tx(await db(), run);

export async function rows<T>(source: Db, sql: string, values: unknown[] = []): Promise<T[]> {
  return (await source.query(sql, values)).rows as T[];
}
