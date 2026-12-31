/**
 * Pemindahan satu kali dari penyimpanan lama (snapshot JSON di channel webhook Discord):
 * ulasan, harga, dan album foto. Data lama hanya dibaca, tidak pernah diubah.
 */
import type { PoolClient } from "pg";
import { db, rows, transaction } from "./_db.js";
import { HttpError } from "./_http.js";
import { storePhoto } from "./_media.js";
import { webhookUrl } from "./_notify.js";

interface OldDb {
  community?: {
    feedbacks?: { id: string; userId: string; username: string; rating: number; comment: string; createdAt: string; verified?: boolean }[];
  };
  gallery?: {
    albums?: {
      id: string;
      title: string;
      category: string;
      description?: string;
      createdAt: string;
      images: { url: string; caption?: string; attachmentIdx?: number; discordMessageId?: string }[];
    }[];
  };
  site?: {
    maps?: { id: string; placeId: string; title: string; category: string; description: string; status: string }[] | null;
    prices?: Record<string, { fullRange?: string; freeAssetTier?: string; premiumAssetTier?: string }>;
  };
}

export const hasLegacy = () => Boolean(webhookUrl());

async function getMessage(id: string) {
  const res = await fetch(`${webhookUrl()}/messages/${id}`);
  return res.ok ? ((await res.json()) as { attachments?: { url: string; filename: string }[] }) : null;
}

async function readOld(): Promise<OldDb> {
  try {
    const known = process.env.DISCORD_STATE_MESSAGE_ID?.trim();
    const hook = known ? null : ((await (await fetch(webhookUrl())).json()) as { name?: string });
    const id = known || hook?.name?.match(/\[db:(\d{15,25})\]/)?.[1];
    if (!id) throw new HttpError(404, "Data lama tidak ditemukan di Discord.");
    const file = (await getMessage(id))?.attachments?.find((a) => a.filename.endsWith(".json"));
    if (!file) throw new Error("snapshot");
    return (await (await fetch(file.url)).json()) as OldDb;
  } catch (err) {
    if (err instanceof HttpError) throw err;
    throw new HttpError(502, "Data lama gagal dibaca dari Discord.");
  }
}

const range = (text?: string) => {
  const n = (text?.match(/\d[\d.]*/g) ?? []).map((x) => Number(x.replace(/\./g, "")));
  return n.length && n.every(Boolean) ? { min: Math.min(...n), max: Math.max(...n) } : null;
};

const CATEGORY: Record<string, string> = { "Lighting Showcase": "Environment", "Realistic Terrain": "Environment" };

/** Satu album per panggilan supaya tidak melewati batas waktu server. Mengembalikan sisa album. */
export async function importLegacy(uniqueSlug: (c: PoolClient, title: string) => Promise<string>): Promise<number> {
  const old = await readOld();
  const source = await db();

  for (const f of old.community?.feedbacks ?? []) {
    if (!f.comment || !(f.rating >= 1 && f.rating <= 5)) continue;
    await source.query(
      `insert into reviews (id, visitor_id, username, rating, comment, verified, created_at)
       values ($1, $2, $3, $4, $5, $6, $7) on conflict do nothing`,
      [f.id, f.userId, f.username, Math.round(f.rating), f.comment, Boolean(f.verified), f.createdAt]
    );
  }

  const [done] = await rows(source, "select 1 from site_settings where key = 'legacySite'");
  if (!done) {
    for (const [id, p] of Object.entries(old.site?.prices ?? {})) {
      const full = range(p.fullRange);
      if (!full) continue;
      const tiers = [range(p.freeAssetTier), range(p.premiumAssetTier)];
      const [service] = await rows<{ packages: object[] }>(source, "select packages from services where id = $1", [id]);
      if (!service) continue;
      const packages = service.packages.map((x, i) => ({ ...x, ...(tiers[i] ?? {}) }));
      await source.query("update services set price_min = $2, price_max = $3, packages = $4 where id = $1", [
        id,
        full.min,
        full.max,
        JSON.stringify(packages),
      ]);
    }
    for (const map of old.site?.maps ?? []) {
      if (!map.title || !/^\d{5,20}$/.test(map.placeId)) continue;
      const link = `https://www.roblox.com/games/${map.placeId}`;
      const values = [link, map.title, map.category, map.description ?? "", map.status !== "private"];
      const changed = await source.query(
        "update portfolio_projects set title = $2, category = $3, description = $4, released = $5 where link = $1",
        values
      );
      if (changed.rowCount) continue;
      await source.query(
        `insert into portfolio_projects (link, title, category, description, released, published, slug, position)
         values ($1, $2, $3, $4, $5, true, $6, (select coalesce(max(position), 0) + 1 from portfolio_projects)) on conflict do nothing`,
        [...values, map.id.toLowerCase().replace(/^pf-/, "")]
      );
    }
    await source.query("insert into site_settings values ('legacySite', 'true')");
  }

  const have = new Set(
    (await rows<{ legacy_id: string }>(source, "select legacy_id from gallery_posts where legacy_id is not null")).map((r) => r.legacy_id)
  );
  const albums = (old.gallery?.albums ?? []).filter((a) => a.images?.length && !have.has(a.id));
  const album = albums[0];
  if (!album) return 0;

  const photos: { id: string; caption: string }[] = [];
  for (const image of album.images.slice(0, 20)) {
    const fresh = image.discordMessageId && (await getMessage(image.discordMessageId))?.attachments?.[image.attachmentIdx ?? 0]?.url;
    const url = fresh || image.url;
    if (!/^https:\/\/(cdn\.discordapp\.com|media\.discordapp\.net)\//.test(url)) continue;
    const res = await fetch(url);
    if (!res.ok) throw new HttpError(502, `Foto album "${album.title}" sudah tidak ada di Discord.`);
    const row = await storePhoto(Buffer.from(await res.arrayBuffer()));
    photos.push({ id: row.id, caption: image.caption ?? "" });
  }
  if (photos.length === 0) throw new HttpError(502, `Album "${album.title}" tidak punya foto yang bisa dipindahkan.`);
  await transaction(async (c) => {
    const [post] = await rows<{ id: string }>(
      c,
      `insert into gallery_posts (slug, title, category, description, cover_id, published, legacy_id, created_at)
       values ($1, $2, $3, $4, $5, true, $6, $7) returning id`,
      [
        await uniqueSlug(c, album.title),
        album.title,
        CATEGORY[album.category] ?? "Map Building",
        album.description ?? "",
        photos[0].id,
        album.id,
        album.createdAt,
      ]
    );
    for (const [i, p] of photos.entries()) {
      await c.query("insert into gallery_images values ($1, $2, $3, $4)", [post.id, p.id, i, p.caption]);
    }
  });
  return albums.length - 1;
}
