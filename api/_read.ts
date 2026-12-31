/** Pembacaan data yang dipakai bersama oleh halaman publik dan Admin Panel. */
import type { AdminService, Settings } from "../shared/content.js";
import { rows } from "./_db.js";
import type { Db } from "./_db.js";
import { toPhoto } from "./_media.js";
import type { UploadRow } from "./_media.js";
import { SEED_SETTINGS } from "./_seed.js";

export const formatDate = (date: Date) =>
  date.toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Jakarta" });

export async function readSettings(source: Db): Promise<Settings> {
  const saved = await rows<{ key: string; value: unknown }>(source, "select key, value from site_settings");
  return { ...SEED_SETTINGS, ...Object.fromEntries(saved.map((s) => [s.key, s.value])) };
}

export async function readServices(source: Db): Promise<AdminService[]> {
  const list = await rows<
    Omit<AdminService, "thumbnail" | "priceMin" | "priceMax"> & { priceMin: string; priceMax: string; upload: UploadRow | null }
  >(
    source,
    `select s.id, s.title, s.description, s.packages, s.features, s.delivery, s.note, s.label, s.featured, s.active,
            c.name as category, c.id as "categoryId", s.price_kind as "priceKind",
            s.price_min as "priceMin", s.price_max as "priceMax", to_jsonb(u) as upload
     from services s join service_categories c on c.id = s.category_id left join uploads u on u.id = s.thumbnail_id
     order by c.position, c.id, s.position, s.id`
  );
  return list.map(({ upload, ...s }) => ({
    ...s,
    priceMin: Number(s.priceMin),
    priceMax: Number(s.priceMax),
    thumbnail: upload && toPhoto(upload),
  }));
}
