/** Foto: diperiksa dan dikodekan ulang di server, disimpan di Vercel Blob, dicatat di tabel uploads. */
import { randomUUID } from "node:crypto";
import { del, put } from "@vercel/blob";
import sharp from "sharp";
import type { Photo } from "../shared/content.js";
import { db, rows } from "./_db.js";
import type { Db } from "./_db.js";
import { HttpError } from "./_http.js";

interface Variant {
  w: number;
  url: string;
}
export interface UploadRow {
  id: string;
  variants: Variant[];
  width: number;
  height: number;
}

export const hasStorage = () => Boolean(process.env.BLOB_READ_WRITE_TOKEN?.trim() || process.env.BLOB_STORE_ID?.trim());

export const toPhoto = (u: UploadRow, caption = ""): Photo => ({
  id: u.id,
  url: u.variants[u.variants.length - 1].url,
  srcSet: u.variants.map((v) => `${v.url} ${v.w}w`).join(", "),
  width: u.width,
  height: u.height,
  ...(caption && { caption }),
});

const WIDTHS = [640, 1280, 2200];
const MAX_PIXELS = 50_000_000;

/** Isi file diperiksa, bukan nama atau label MIME dari pengirim. */
function looksLikePhoto(b: Buffer): boolean {
  return (
    (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) ||
    b.subarray(0, 8).toString("hex") === "89504e470d0a1a0a" ||
    (b.subarray(0, 4).toString("latin1") === "RIFF" && b.subarray(8, 12).toString("latin1") === "WEBP")
  );
}

/**
 * Gambar selalu dikodekan ulang menjadi WebP. Metadata (termasuk lokasi) dan data
 * tambahan yang diselipkan di file asli ikut hilang, jadi tidak ada yang bisa dijalankan.
 */
export async function storePhoto(data: Buffer): Promise<UploadRow> {
  if (!hasStorage()) throw new HttpError(503, "Penyimpanan foto (Vercel Blob) belum dihubungkan di server.");
  if (!looksLikePhoto(data)) throw new HttpError(400, "File harus berupa foto JPG, PNG, atau WebP.");

  let files: { w: number; data: Buffer }[];
  let width: number;
  let height: number;
  try {
    const source = sharp(data, { limitInputPixels: MAX_PIXELS }).rotate();
    const meta = await source.toBuffer({ resolveWithObject: true });
    ({ width, height } = meta.info);
    const sizes = [...new Set(WIDTHS.map((w) => Math.min(w, width)))];
    files = await Promise.all(
      sizes.map(async (w) => ({
        w,
        data: await sharp(meta.data).resize(w).webp({ quality: w > 1280 ? 84 : 80 }).toBuffer(),
      }))
    );
  } catch {
    throw new HttpError(400, "Foto rusak atau ukurannya terlalu besar.");
  }
  if (width < 320 || height < 180) throw new HttpError(400, "Foto terlalu kecil. Minimal 320 x 180 piksel.");

  const folder = `foto/${randomUUID()}`;
  const saved = await Promise.allSettled(
    files.map(async (f) => ({
      w: f.w,
      url: (
        await put(`${folder}/${f.w}.webp`, f.data, {
          access: "public",
          contentType: "image/webp",
          cacheControlMaxAge: 31_536_000,
        })
      ).url,
    }))
  );
  const variants = saved.flatMap((r) => (r.status === "fulfilled" ? [r.value] : []));
  try {
    if (variants.length !== files.length) {
      console.error("Upload Blob gagal:", saved.find((r) => r.status === "rejected"));
      throw new HttpError(502, "Foto gagal disimpan. Coba unggah lagi.");
    }
    const largest = files[files.length - 1].w;
    const [row] = await rows<UploadRow>(
      await db(),
      "insert into uploads (variants, width, height, bytes) values ($1, $2, $3, $4) returning id, variants, width, height",
      [JSON.stringify(variants), largest, Math.round((height * largest) / width), files.reduce((n, f) => n + f.data.length, 0)]
    );
    return row;
  } catch (err) {
    await del(variants.map((v) => v.url)).catch(() => {});
    throw err;
  }
}

const UNUSED = `
  not exists (select 1 from gallery_images g where g.upload_id = u.id)
  and not exists (select 1 from gallery_posts g where g.cover_id = u.id)
  and not exists (select 1 from portfolio_images p where p.upload_id = u.id)
  and not exists (select 1 from portfolio_projects p where p.cover_id = u.id)
  and not exists (select 1 from services s where s.thumbnail_id = u.id)`;

/** Hapus file yang sudah tidak dipakai. Baris yang gagal dihapus dicoba lagi lain waktu. */
async function remove(source: Db, unused: UploadRow[]): Promise<void> {
  if (unused.length === 0) return;
  try {
    await del(unused.flatMap((u) => u.variants.map((v) => v.url)));
    await source.query(`delete from uploads u where id = any($1) and ${UNUSED}`, [unused.map((u) => u.id)]);
  } catch (err) {
    console.error("Foto lama gagal dihapus:", err);
  }
}

export async function removeUnused(ids: string[]): Promise<void> {
  const source = await db();
  await remove(source, await rows<UploadRow>(source, `select * from uploads u where id = any($1) and ${UNUSED}`, [ids]));
}

/** Foto yang diunggah tetapi formulirnya tidak pernah disimpan. */
export async function removeAbandoned(): Promise<void> {
  const source = await db();
  await remove(
    source,
    await rows<UploadRow>(source, `select * from uploads u where created_at < now() - interval '1 day' and ${UNUSED} limit 20`)
  );
}
