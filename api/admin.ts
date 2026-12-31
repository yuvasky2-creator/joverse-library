/** Seluruh pengelolaan konten. requireOwner dipanggil sebelum apa pun dibaca atau diubah. */
import type { PoolClient } from "pg";
import { GALLERY_CATEGORIES, MAX_PHOTOS } from "../shared/content.js";
import type { AdminCategory, AdminData, AdminPost, AdminProject, Fact, Photo, ServicePackage, Settings } from "../shared/content.js";
import { db, rows, transaction } from "./_db.js";
import { api, cleanText, HttpError, readBody, requireSameOrigin } from "./_http.js";
import { hasLegacy, importLegacy } from "./_legacy.js";
import { hasStorage, removeUnused, toPhoto } from "./_media.js";
import type { UploadRow } from "./_media.js";
import { requireOwner } from "./_owner.js";
import { readServices, readSettings } from "./_read.js";

type Body = Record<string, unknown>;
type Action = (c: PoolClient, body: Body) => Promise<{ log: string; unused?: string[]; id?: string }>;

/* ---------- Pemeriksaan input ---------- */

const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/;

const list = (value: unknown, max: number): Body[] =>
  (Array.isArray(value) ? value : []).slice(0, max).map((v) => (v && typeof v === "object" ? (v as Body) : {}));

/** Seperti cleanText, tetapi baris baru dipertahankan. */
const longText = (value: unknown, max: number) =>
  typeof value === "string"
    ? value.split(/\r?\n/).map((line) => cleanText(line, max)).join("\n").replace(/\n{3,}/g, "\n\n").trim().slice(0, max)
    : "";

function required(value: unknown, max: number, name: string): string {
  const text = cleanText(value, max);
  if (!text) throw new HttpError(400, `${name} wajib diisi.`);
  return text;
}

const words = (value: unknown, count: number, length: number) =>
  [...new Set((Array.isArray(value) ? value : []).map((v) => cleanText(v, length)).filter(Boolean))].slice(0, count);

const facts = (value: unknown): Fact[] =>
  list(value, 12)
    .map((f) => ({ label: cleanText(f.label, 40), value: cleanText(f.value, 160) }))
    .filter((f) => f.label && f.value);

/** Hanya https, supaya link seperti javascript: tidak pernah tersimpan. */
function link(value: unknown, name: string): string {
  const text = cleanText(value, 300);
  if (!text) return "";
  try {
    const url = new URL(text);
    if (url.protocol === "https:") return url.href;
  } catch {
    // ditolak di bawah
  }
  throw new HttpError(400, `${name} harus berupa link lengkap yang diawali https://`);
}

function money(value: unknown, name: string): number {
  const n = Number(value);
  if (!Number.isSafeInteger(n) || n < 0 || n > 10_000_000_000) throw new HttpError(400, `${name} harus berupa angka rupiah.`);
  return n;
}

function uuid(value: unknown): string {
  if (typeof value !== "string" || !UUID.test(value)) throw new HttpError(400, "Data tidak dikenal. Muat ulang halaman.");
  return value;
}

/** Pastikan setiap foto memang ada di database dan tidak dobel. */
async function photosOf(c: PoolClient, value: unknown, min: number) {
  const input = Array.isArray(value) ? value : [];
  if (input.length < min) throw new HttpError(400, "Tambahkan minimal 1 foto.");
  if (input.length > MAX_PHOTOS) throw new HttpError(400, `Maksimal ${MAX_PHOTOS} foto.`);
  const photos = list(input, MAX_PHOTOS).map((p) => ({ id: uuid(p.id), caption: cleanText(p.caption, 160) }));
  const ids = photos.map((p) => p.id);
  if (new Set(ids).size !== ids.length) throw new HttpError(400, "Ada foto yang sama dua kali.");
  const found = await rows(c, "select id from uploads where id = any($1) for share", [ids]);
  if (found.length !== ids.length) throw new HttpError(400, "Ada foto yang sudah tidak tersedia. Unggah ulang foto itu.");
  return photos;
}

async function uniqueSlug(c: PoolClient, table: "gallery_posts" | "portfolio_projects" | "services", title: string) {
  const base =
    title
      .normalize("NFKD")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "")
      .slice(0, 60) || "karya";
  const column = table === "services" ? "id" : "slug";
  const taken = new Set((await rows<{ s: string }>(c, `select ${column} as s from ${table} where ${column} like $1`, [`${base}%`])).map((r) => r.s));
  let slug = base;
  for (let n = 2; taken.has(slug); n++) slug = `${base}-${n}`;
  return slug;
}

const reorder =
  (table: "portfolio_projects" | "services" | "service_categories", log: string): Action =>
  async (c, body) => {
    const ids = (Array.isArray(body.ids) ? body.ids : []).slice(0, 500).map(String);
    await c.query(
      `update ${table} t set position = o.n from unnest($1::text[]) with ordinality as o(id, n) where t.id::text = o.id`,
      [ids]
    );
    return { log };
  };

/* ---------- Aksi ---------- */

const ACTIONS: Record<string, Action> = {
  async save_post(c, body) {
    const title = required(body.title, 120, "Judul");
    const category = GALLERY_CATEGORIES.find((x) => x === body.category);
    if (!category) throw new HttpError(400, "Pilih kategori.");
    const photos = await photosOf(c, body.photos, 1);
    const cover = photos.find((p) => p.id === body.coverId)?.id ?? photos[0].id;
    const values = [
      title,
      category,
      longText(body.description, 2000),
      words(body.tags, 12, 30),
      JSON.stringify(facts(body.facts)),
      cover,
      body.published === true,
    ];
    let id: string;
    let before: string[] = [];
    if (body.id) {
      id = uuid(body.id);
      const updated = await c.query(
        `update gallery_posts set title = $2, category = $3, description = $4, tags = $5, facts = $6, cover_id = $7,
           published = $8, updated_at = now() where id = $1`,
        [id, ...values]
      );
      if (!updated.rowCount) throw new HttpError(404, "Postingan tidak ditemukan.");
      before = (await rows<{ id: string }>(c, "delete from gallery_images where post_id = $1 returning upload_id as id", [id])).map((r) => r.id);
    } else {
      [{ id }] = await rows<{ id: string }>(
        c,
        `insert into gallery_posts (slug, title, category, description, tags, facts, cover_id, published)
         values ($1, $2, $3, $4, $5, $6, $7, $8) returning id`,
        [await uniqueSlug(c, "gallery_posts", title), ...values]
      );
    }
    for (const [i, p] of photos.entries()) await c.query("insert into gallery_images values ($1, $2, $3, $4)", [id, p.id, i, p.caption]);
    return { id, unused: before, log: `${body.id ? "Mengubah" : "Membuat"} postingan galeri "${title}"` };
  },

  async publish_post(c, body) {
    const [post] = await rows<{ title: string }>(
      c,
      "update gallery_posts set published = $2, updated_at = now() where id = $1 returning title",
      [uuid(body.id), body.published === true]
    );
    if (!post) throw new HttpError(404, "Postingan tidak ditemukan.");
    return { log: `${body.published === true ? "Menayangkan" : "Menyembunyikan"} postingan "${post.title}"` };
  },

  async delete_post(c, body) {
    const id = uuid(body.id);
    const images = await rows<{ id: string }>(c, "select upload_id as id from gallery_images where post_id = $1", [id]);
    const [post] = await rows<{ title: string }>(c, "delete from gallery_posts where id = $1 returning title", [id]);
    if (!post) throw new HttpError(404, "Postingan tidak ditemukan.");
    return { unused: images.map((i) => i.id), log: `Menghapus postingan galeri "${post.title}"` };
  },

  async save_project(c, body) {
    const title = required(body.title, 120, "Nama project");
    const photos = await photosOf(c, body.photos, 0);
    const cover = photos.find((p) => p.id === body.coverId)?.id ?? photos[0]?.id ?? null;
    const values = [
      title,
      required(body.category, 40, "Kategori"),
      required(longText(body.description, 600).replace(/\n+/g, " "), 600, "Deskripsi"),
      longText(body.development, 4000),
      JSON.stringify(facts(body.facts)),
      link(body.link, "Link project"),
      body.released === true,
      body.featured === true,
      body.published === true,
      cover,
    ];
    let id: string;
    let before: string[] = [];
    if (body.id) {
      id = uuid(body.id);
      const updated = await c.query(
        `update portfolio_projects set title = $2, category = $3, description = $4, development = $5, facts = $6, link = $7,
           released = $8, featured = $9, published = $10, cover_id = $11, updated_at = now() where id = $1`,
        [id, ...values]
      );
      if (!updated.rowCount) throw new HttpError(404, "Project tidak ditemukan.");
      before = (await rows<{ id: string }>(c, "delete from portfolio_images where project_id = $1 returning upload_id as id", [id])).map((r) => r.id);
    } else {
      [{ id }] = await rows<{ id: string }>(
        c,
        `insert into portfolio_projects (slug, title, category, description, development, facts, link, released, featured, published, cover_id, position)
         values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, (select coalesce(min(position), 1) - 1 from portfolio_projects)) returning id`,
        [await uniqueSlug(c, "portfolio_projects", title), ...values]
      );
    }
    for (const [i, p] of photos.entries()) await c.query("insert into portfolio_images values ($1, $2, $3, $4)", [id, p.id, i, p.caption]);
    return { id, unused: before, log: `${body.id ? "Mengubah" : "Membuat"} project "${title}"` };
  },

  async flag_project(c, body) {
    const column = body.flag === "featured" ? "featured" : "published";
    const [project] = await rows<{ title: string }>(
      c,
      `update portfolio_projects set ${column} = $2, updated_at = now() where id = $1 returning title`,
      [uuid(body.id), body.value === true]
    );
    if (!project) throw new HttpError(404, "Project tidak ditemukan.");
    const verb =
      column === "featured"
        ? body.value === true ? "Mengunggulkan" : "Berhenti mengunggulkan"
        : body.value === true ? "Menayangkan" : "Menyimpan sebagai draf";
    return { log: `${verb} project "${project.title}"` };
  },

  async delete_project(c, body) {
    const id = uuid(body.id);
    const images = await rows<{ id: string }>(c, "select upload_id as id from portfolio_images where project_id = $1", [id]);
    const [project] = await rows<{ title: string }>(c, "delete from portfolio_projects where id = $1 returning title", [id]);
    if (!project) throw new HttpError(404, "Project tidak ditemukan.");
    return { unused: images.map((i) => i.id), log: `Menghapus project "${project.title}"` };
  },

  reorder_projects: reorder("portfolio_projects", "Mengubah urutan project"),

  async save_service(c, body) {
    const title = required(body.title, 80, "Nama layanan");
    const kind = (["range", "fixed", "custom"] as const).find((k) => k === body.priceKind);
    if (!kind) throw new HttpError(400, "Pilih jenis harga.");
    const min = kind === "custom" ? 0 : money(body.priceMin, "Harga mulai");
    const max = kind === "range" ? money(body.priceMax, "Harga sampai") : min;
    if (kind !== "custom" && min === 0) throw new HttpError(400, "Harga mulai wajib diisi.");
    if (max < min) throw new HttpError(400, "Harga sampai harus lebih besar dari harga mulai.");
    const packages: ServicePackage[] = list(body.packages, 8).map((p) => {
      const item = {
        name: required(p.name, 60, "Nama paket"),
        min: money(p.min, "Harga paket"),
        max: money(p.max, "Harga paket"),
        note: cleanText(p.note, 200),
      };
      if (item.max < item.min) throw new HttpError(400, `Harga paket ${item.name} terbalik.`);
      return item;
    });
    const thumbnail = body.thumbnailId ? (await photosOf(c, [{ id: body.thumbnailId }], 1))[0].id : null;
    const values = [
      Number(body.categoryId) || 0,
      title,
      longText(body.description, 600),
      kind,
      min,
      max,
      JSON.stringify(packages),
      words(body.features, 16, 120),
      cleanText(body.delivery, 120),
      cleanText(body.note, 400),
      cleanText(body.label, 24),
      body.featured === true,
      body.active === true,
      thumbnail,
    ];
    const [category] = await rows(c, "select 1 from service_categories where id = $1 for share", [values[0]]);
    if (!category) throw new HttpError(400, "Pilih kategori layanan.");
    let id = cleanText(body.id, 80);
    let before: string[] = [];
    if (id) {
      const [old] = await rows<{ thumbnail_id: string | null }>(c, "select thumbnail_id from services where id = $1 for update", [id]);
      if (!old) throw new HttpError(404, "Layanan tidak ditemukan.");
      if (old.thumbnail_id) before = [old.thumbnail_id];
      await c.query(
        `update services set category_id = $2, title = $3, description = $4, price_kind = $5, price_min = $6, price_max = $7,
           packages = $8, features = $9, delivery = $10, note = $11, label = $12, featured = $13, active = $14,
           thumbnail_id = $15, updated_at = now() where id = $1`,
        [id, ...values]
      );
    } else {
      id = await uniqueSlug(c, "services", title);
      await c.query(
        `insert into services (id, category_id, title, description, price_kind, price_min, price_max, packages, features,
           delivery, note, label, featured, active, thumbnail_id, position)
         values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, (select coalesce(max(position), 0) + 1 from services))`,
        [id, ...values]
      );
    }
    return { id, unused: before, log: `${body.id ? "Mengubah" : "Menambah"} layanan "${title}"` };
  },

  async delete_service(c, body) {
    const [service] = await rows<{ title: string; thumbnail_id: string | null }>(
      c,
      "delete from services where id = $1 returning title, thumbnail_id",
      [cleanText(body.id, 80)]
    );
    if (!service) throw new HttpError(404, "Layanan tidak ditemukan.");
    return { unused: service.thumbnail_id ? [service.thumbnail_id] : [], log: `Menghapus layanan "${service.title}"` };
  },

  reorder_services: reorder("services", "Mengubah urutan layanan"),

  async save_category(c, body) {
    const name = required(body.name, 60, "Nama kategori");
    const [same] = await rows<{ id: number }>(c, "select id from service_categories where lower(name) = lower($1)", [name]);
    if (same && same.id !== Number(body.id)) throw new HttpError(400, "Kategori dengan nama itu sudah ada.");
    if (body.id) await c.query("update service_categories set name = $2 where id = $1", [Number(body.id) || 0, name]);
    else {
      await c.query(
        "insert into service_categories (name, position) values ($1, (select coalesce(max(position), 0) + 1 from service_categories))",
        [name]
      );
    }
    return { log: `Menyimpan kategori layanan "${name}"` };
  },

  async delete_category(c, body) {
    const id = Number(body.id) || 0;
    const [used] = await rows(c, "select 1 from services where category_id = $1 limit 1", [id]);
    if (used) throw new HttpError(400, "Kategori masih dipakai. Pindahkan layanannya dulu.");
    const [gone] = await rows<{ name: string }>(c, "delete from service_categories where id = $1 returning name", [id]);
    return { log: `Menghapus kategori layanan "${gone?.name ?? ""}"` };
  },

  reorder_categories: reorder("service_categories", "Mengubah urutan kategori layanan"),

  async save_settings(c, body) {
    const email = cleanText(body.email, 120);
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new HttpError(400, "Alamat email tidak valid.");
    const settings: Settings = {
      heroTitle: required(body.heroTitle, 90, "Judul beranda"),
      heroText: required(body.heroText, 240, "Deskripsi beranda"),
      introTitle: required(body.introTitle, 90, "Judul pengenalan"),
      introText: required(longText(body.introText, 1500), 1500, "Teks pengenalan") && longText(body.introText, 1500),
      discord: link(body.discord, "Link Discord"),
      email,
      whatsapp: cleanText(body.whatsapp, 20).replace(/\D/g, "").replace(/^0/, "62"),
      socials: facts(body.socials).map((s) => ({ label: s.label, value: link(s.value, `Link ${s.label}`) })),
      footerText: cleanText(body.footerText, 200),
    };
    if (!settings.discord) throw new HttpError(400, "Link Discord wajib diisi.");
    for (const [key, value] of Object.entries(settings)) {
      await c.query("insert into site_settings values ($1, $2) on conflict (key) do update set value = excluded.value", [
        key,
        JSON.stringify(value),
      ]);
    }
    return { log: "Mengubah konten website" };
  },
};

/* ---------- Data untuk Admin Panel ---------- */

type Images = { upload: UploadRow; caption: string }[] | null;
const toPhotos = (images: Images): Photo[] => (images ?? []).map((i) => toPhoto(i.upload, i.caption));

const imagesSql = (table: string, key: string, parent: string) => `
  (select jsonb_agg(jsonb_build_object('upload', to_jsonb(u), 'caption', i.caption) order by i.position)
   from ${table} i join uploads u on u.id = i.upload_id where i.${key} = ${parent}.id) as images`;

async function readAll(): Promise<AdminData> {
  const source = await db();
  const [posts, projects, services, categories, settings, activity, [{ uploads }]] = await Promise.all([
    rows<Omit<AdminPost, "photos"> & { images: Images }>(
      source,
      `select p.id, slug, title, category, description, tags, facts, published, cover_id as "coverId", created_at as "createdAt",
       ${imagesSql("gallery_images", "post_id", "p")} from gallery_posts p order by created_at desc`
    ),
    rows<Omit<AdminProject, "photos"> & { images: Images }>(
      source,
      `select p.id, slug, title, category, description, development, facts, link, released, featured, published,
       cover_id as "coverId", ${imagesSql("portfolio_images", "project_id", "p")}
       from portfolio_projects p order by position, created_at desc`
    ),
    readServices(source),
    rows<AdminCategory>(source, "select id, name from service_categories order by position, id"),
    readSettings(source),
    rows<{ id: string; action: string; at: Date }>(
      source,
      "select id, action, created_at as at from activity_logs order by id desc limit 12"
    ),
    rows<{ uploads: number }>(source, "select count(*)::int as uploads from uploads"),
  ]);
  return {
    posts: posts.map(({ images, ...p }) => ({ ...p, photos: toPhotos(images) })),
    projects: projects.map(({ images, ...p }) => ({ ...p, photos: toPhotos(images) })),
    services,
    categories,
    settings,
    activity: activity.map((a) => ({ id: Number(a.id), action: a.action, at: a.at.toISOString() })),
    uploads,
    storageReady: hasStorage(),
    legacy: hasLegacy(),
  };
}

export default api(async (req, res) => {
  if (req.method !== "GET" && req.method !== "POST") throw new HttpError(405, "Metode tidak didukung.");
  if (req.method === "POST") requireSameOrigin(req);
  const owner = await requireOwner(req);
  if (req.method === "GET") return res.status(200).json(await readAll());

  const body = readBody(req);
  const name = String(body.action);

  if (name === "import_legacy") {
    if (!hasLegacy()) throw new HttpError(400, "Webhook Discord lama belum diisi di server.");
    const remaining = await importLegacy((c, title) => uniqueSlug(c, "gallery_posts", title));
    if (remaining === 0) {
      await (await db()).query("insert into activity_logs (user_id, action) values ($1, 'Memindahkan data dari penyimpanan lama')", [owner.id]);
    }
    return res.status(200).json({ data: await readAll(), remaining });
  }

  const action = Object.hasOwn(ACTIONS, name) ? ACTIONS[name] : undefined;
  if (!action) throw new HttpError(400, "Aksi tidak dikenal.");
  const { log, unused = [], id } = await transaction(async (c) => {
    const result = await action(c, body);
    await c.query("insert into activity_logs (user_id, action) values ($1, $2)", [owner.id, result.log]);
    return result;
  });
  console.log("Admin:", log);
  if (unused.length > 0) await removeUnused(unused);
  return res.status(200).json({ data: await readAll(), id });
});
