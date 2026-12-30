/**
 * Penyimpanan: Redis (jika diatur) dengan cadangan snapshot JSON di pesan webhook Discord.
 *
 * Aturan penting: kegagalan membaca TIDAK PERNAH dianggap sebagai database kosong.
 * Jika data tidak bisa dibaca, penulisan ditolak supaya data lama tidak tertimpa.
 */
import { MAP_CATEGORIES, SERVICES } from "../shared/content.js";
import type { AlbumCategory, ServicePrice, StudioMap } from "../shared/content.js";
import { HttpError } from "./_http.js";
import { hasRedis, redisPipeline } from "./_redis.js";

export interface FeedbackItem {
  id: string;
  userId: string;
  username: string;
  rating: number;
  comment: string;
  date: string;
  createdAt: string;
  verified?: boolean;
  discordMessageId?: string;
}

export interface CommunityHistoryItem {
  id: string;
  type: "like" | "unlike" | "comment" | "gallery";
  userId: string;
  username: string;
  detail: string;
  rating?: number;
  timeIso: string;
  discordMessageId?: string;
}

export interface GalleryImageItem {
  id: string;
  url: string;
  caption?: string;
  attachmentIdx?: number;
  discordMessageId?: string;
}

export interface GalleryAlbumItem {
  id: string;
  title: string;
  category: AlbumCategory;
  description: string;
  author: string;
  date: string;
  createdAt: string;
  likesCount: number;
  likedUserIds: string[];
  discordMessageIds?: string[];
  images: GalleryImageItem[];
}

export interface PermanentDatabase {
  community: {
    likes: string[];
    feedbacks: FeedbackItem[];
    history: CommunityHistoryItem[];
    updatedAt: string;
  };
  gallery: {
    albums: GalleryAlbumItem[];
    updatedAt: string;
  };
  /** Perubahan dari Portal Staf. maps null = pakai daftar bawaan. */
  site: {
    maps: StudioMap[] | null;
    prices: Record<string, ServicePrice>;
  };
}

export function getWebhookUrl(): string {
  return (
    process.env.DISCORD_COMMUNITY_WEBHOOK_URL?.trim() ||
    process.env.DISCORD_WEBHOOK_URL?.trim() ||
    ""
  );
}

export function isWebhookConfigured(): boolean {
  return Boolean(getWebhookUrl());
}

const REDIS_KEY = "joverse:permanent_db:v3";
const DB_FILENAME = "joverse-db.json";
const MAX_FEEDBACKS = 120;
const MAX_HISTORY = 80;
const MAX_ALBUMS = 100;

interface Loaded {
  db: PermanentDatabase;
  messageId?: string;
}

let cache: (Loaded & { loadedAt: number }) | undefined;

export function createEmptyDb(): PermanentDatabase {
  const now = new Date().toISOString();
  return {
    community: {
      likes: [],
      feedbacks: [],
      history: [],
      updatedAt: now,
    },
    gallery: {
      albums: [],
      updatedAt: now,
    },
    site: { maps: null, prices: {} },
  };
}

function normalizeDb(raw: Partial<PermanentDatabase> | null | undefined): PermanentDatabase {
  const empty = createEmptyDb();
  if (!raw || typeof raw !== "object") return empty;
  return {
    community: {
      likes: Array.isArray(raw.community?.likes) ? raw.community.likes : [],
      feedbacks: Array.isArray(raw.community?.feedbacks)
        ? raw.community.feedbacks.slice(0, MAX_FEEDBACKS)
        : [],
      history: Array.isArray(raw.community?.history)
        ? raw.community.history.slice(0, MAX_HISTORY)
        : [],
      updatedAt:
        typeof raw.community?.updatedAt === "string"
          ? raw.community.updatedAt
          : empty.community.updatedAt,
    },
    gallery: {
      albums: Array.isArray(raw.gallery?.albums)
        ? raw.gallery.albums.slice(0, MAX_ALBUMS)
        : [],
      updatedAt:
        typeof raw.gallery?.updatedAt === "string"
          ? raw.gallery.updatedAt
          : empty.gallery.updatedAt,
    },
    site: {
      maps: Array.isArray(raw.site?.maps)
        ? raw.site.maps.filter((m) => MAP_CATEGORIES.includes(m?.category))
        : null,
      prices: Object.fromEntries(
        Object.entries(raw.site?.prices ?? {}).filter(([id]) => SERVICES.some((s) => s.id === id))
      ),
    },
  };
}

const unavailable = () =>
  new HttpError(503, "Penyimpanan data sedang tidak bisa dihubungi. Coba lagi sebentar lagi.");

async function discordFetch(url: string, init?: RequestInit): Promise<Response> {
  try {
    return await fetch(url, init);
  } catch {
    throw unavailable();
  }
}

/** undefined = memang belum pernah ada snapshot. Gagal dihubungi = error. */
async function findSnapshotId(webhookUrl: string): Promise<string | undefined> {
  const known = process.env.DISCORD_STATE_MESSAGE_ID?.trim() || cache?.messageId;
  if (known) return known;
  const res = await discordFetch(webhookUrl);
  if (!res.ok) throw unavailable();
  const info = (await res.json()) as { name?: string };
  return info.name?.match(/\[db:(\d{15,25})\]/)?.[1];
}

async function readSnapshot(webhookUrl: string): Promise<Loaded> {
  const messageId = await findSnapshotId(webhookUrl);
  if (!messageId) return { db: createEmptyDb() };

  const res = await discordFetch(`${webhookUrl}/messages/${messageId}`);
  if (!res.ok) throw unavailable();
  const msg = (await res.json()) as { attachments?: { url?: string; filename?: string }[] };
  const file = msg.attachments?.find((a) => a.filename?.endsWith(".json"));
  if (!file?.url) throw unavailable();

  const fileRes = await discordFetch(file.url);
  if (!fileRes.ok) throw unavailable();
  try {
    return { db: normalizeDb(JSON.parse(await fileRes.text())), messageId };
  } catch {
    throw unavailable();
  }
}

async function writeSnapshot(
  webhookUrl: string,
  db: PermanentDatabase,
  messageId?: string
): Promise<string> {
  const form = new FormData();
  form.append(
    "payload_json",
    JSON.stringify({
      content: "📦 **Joverse Cloud Sync Snapshot** (penyimpanan data web, jangan dihapus)",
      attachments: [],
    })
  );
  form.append(
    "files[0]",
    new Blob([JSON.stringify(db)], { type: "application/json" }),
    DB_FILENAME
  );

  if (messageId) {
    const res = await discordFetch(`${webhookUrl}/messages/${messageId}`, {
      method: "PATCH",
      body: form,
    });
    if (!res.ok) throw unavailable();
    return messageId;
  }

  const res = await discordFetch(`${webhookUrl}?wait=true`, { method: "POST", body: form });
  const created = res.ok ? ((await res.json()) as { id?: string }) : {};
  if (!created.id) throw unavailable();

  // ID snapshot disimpan di nama webhook supaya instance baru bisa menemukannya.
  const tag = await discordFetch(webhookUrl, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ name: `Joverse Web [db:${created.id}]` }),
  });
  if (!tag.ok) console.error("Nama webhook gagal diperbarui, isi DISCORD_STATE_MESSAGE_ID:", created.id);
  return created.id;
}

async function readFresh(): Promise<Loaded> {
  const webhookUrl = getWebhookUrl();
  if (hasRedis()) {
    const res = await redisPipeline([["GET", REDIS_KEY]]);
    if (!res || res[0]?.error) throw unavailable();
    const raw = res[0]?.result;
    if (typeof raw === "string") return { db: normalizeDb(JSON.parse(raw)) };
    // Redis masih kosong: lanjut ke snapshot Discord supaya data lama ikut pindah.
  }
  if (webhookUrl) return readSnapshot(webhookUrl);
  return { db: cache?.db ?? createEmptyDb() };
}

/** Baca data. Jika penyimpanan sedang gagal, pakai salinan terakhir di memori bila ada. */
export async function readDb(): Promise<PermanentDatabase> {
  if (cache && Date.now() - cache.loadedAt < 10_000) return cache.db;
  try {
    cache = { ...(await readFresh()), loadedAt: Date.now() };
  } catch (err) {
    if (!cache) throw err;
  }
  return cache.db;
}

let queue: Promise<unknown> = Promise.resolve();

/** Baca data terbaru, ubah, lalu simpan. Dijalankan berurutan dalam satu instance. */
export function updateDb<T>(change: (db: PermanentDatabase) => T): Promise<T> {
  const run = queue.then(async () => {
    if (!hasRedis() && !getWebhookUrl()) {
      throw new HttpError(503, "Penyimpanan data belum dikonfigurasi di server.");
    }
    const { db: current, messageId } = await readFresh();
    const db = structuredClone(current);
    const result = change(db);
    db.community.updatedAt = db.gallery.updatedAt = new Date().toISOString();

    const webhookUrl = getWebhookUrl();
    let savedId = messageId;
    if (hasRedis()) {
      const res = await redisPipeline([["SET", REDIS_KEY, JSON.stringify(db)]]);
      if (res?.[0]?.result !== "OK") throw unavailable();
      if (webhookUrl) {
        // Redis sudah tersimpan; snapshot Discord hanya cadangan.
        try {
          savedId = await writeSnapshot(webhookUrl, db, messageId ?? (await findSnapshotId(webhookUrl)));
        } catch (err) {
          console.error("Snapshot cadangan Discord gagal:", err);
        }
      }
    } else {
      savedId = await writeSnapshot(webhookUrl, db, messageId);
    }
    cache = { db, messageId: savedId, loadedAt: Date.now() };
    return result;
  });
  queue = run.catch(() => undefined);
  return run;
}

/** Cegah teks pengunjung berubah menjadi link atau format di Discord. */
function plain(text: string): string {
  return text.replace(/([\\`*_~|>#[\]()<@])/g, "\\$1").replace(/:\/\//g, ":/\u200b/");
}

/** Notifikasi ke Discord. Gagal mengirim tidak membatalkan aksi pengguna. */
export async function notifyDiscord(payload: {
  title: string;
  description: string;
  color: number;
  fields?: { name: string; value: string; inline?: boolean }[];
}): Promise<void> {
  const webhookUrl = getWebhookUrl();
  if (!webhookUrl) return;
  try {
    await fetch(webhookUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        username: "Joverse Studio Web",
        allowed_mentions: { parse: [] },
        embeds: [
          {
            title: payload.title,
            description: plain(payload.description),
            color: payload.color,
            fields: payload.fields?.map((f) => ({ ...f, value: plain(f.value) || "-" })),
            timestamp: new Date().toISOString(),
          },
        ],
      }),
    });
  } catch {
    // notifikasi tidak wajib
  }
}

const MAGIC: Record<string, (b: Buffer) => boolean> = {
  jpeg: (b) => b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff,
  png: (b) => b.subarray(0, 4).toString("hex") === "89504e47",
  webp: (b) => b.subarray(0, 4).toString() === "RIFF" && b.subarray(8, 12).toString() === "WEBP",
};

/** null jika bukan JPEG/PNG/WEBP asli (isi file diperiksa, bukan hanya labelnya). */
export function decodeImage(dataUrl: string): { data: Buffer; type: string } | null {
  const match = /^data:image\/(jpeg|png|webp);base64,([A-Za-z0-9+/]+=*)$/.exec(dataUrl);
  if (!match) return null;
  const data = Buffer.from(match[2], "base64");
  return MAGIC[match[1]](data) ? { data, type: match[1] } : null;
}

/** Upload foto album ke Discord, maksimal 10 lampiran per pesan. */
export async function uploadPhotos(
  title: string,
  photos: { data: Buffer; type: string; caption: string }[]
): Promise<{ messageIds: string[]; images: GalleryImageItem[] }> {
  const webhookUrl = getWebhookUrl();
  const messageIds: string[] = [];
  const images: GalleryImageItem[] = [];
  const stamp = Date.now();

  try {
    for (let start = 0; start < photos.length; start += 10) {
      const batch = photos.slice(start, start + 10);
      const form = new FormData();
      form.append(
        "payload_json",
        JSON.stringify({
          username: "Joverse Studio Web",
          content: `🖼️ Galeri: ${plain(title)}`,
          allowed_mentions: { parse: [] },
        })
      );
      batch.forEach((photo, i) =>
        form.append(
          `files[${i}]`,
          new Blob([new Uint8Array(photo.data)], { type: `image/${photo.type}` }),
          `joverse_${start + i + 1}.${photo.type === "jpeg" ? "jpg" : photo.type}`
        )
      );

      const res = await fetch(`${webhookUrl}?wait=true`, { method: "POST", body: form });
      const msg = res.ok
        ? ((await res.json()) as { id?: string; attachments?: { url?: string }[] })
        : {};
      if (!msg.id || msg.attachments?.length !== batch.length) throw new Error("upload");
      messageIds.push(msg.id);
      batch.forEach((photo, i) =>
        images.push({
          id: `img_${stamp}_${start + i}`,
          url: msg.attachments![i].url || "",
          caption: photo.caption,
          attachmentIdx: i,
          discordMessageId: msg.id,
        })
      );
    }
  } catch {
    await deleteMessages(messageIds);
    throw new HttpError(502, "Upload foto ke Discord gagal. Periksa webhook lalu coba lagi.");
  }
  return { messageIds, images };
}

export async function deleteMessages(ids: string[]): Promise<void> {
  const webhookUrl = getWebhookUrl();
  if (!webhookUrl) return;
  await Promise.allSettled(
    ids.map((id) => fetch(`${webhookUrl}/messages/${id}`, { method: "DELETE" }))
  );
}

function expiresSoon(url: string): boolean {
  if (!/^https:\/\/(cdn\.discordapp\.com|media\.discordapp\.net)\//.test(url)) return false;
  const expiry = parseInt(new URL(url).searchParams.get("ex") || "0", 16) * 1000;
  return Date.now() > expiry - 2 * 60 * 60 * 1000;
}

/** URL gambar Discord kedaluwarsa. Ambil URL baru: id foto -> URL. */
export async function findFreshUrls(albums: GalleryAlbumItem[]): Promise<Map<string, string>> {
  const webhookUrl = getWebhookUrl();
  const stale = albums
    .flatMap((a) => a.images)
    .filter((img) => img.discordMessageId && expiresSoon(img.url));
  const fresh = new Map<string, string>();
  if (!webhookUrl) return fresh;

  await Promise.allSettled(
    [...new Set(stale.map((img) => img.discordMessageId!))].map(async (id) => {
      const res = await fetch(`${webhookUrl}/messages/${id}`);
      if (!res.ok) return;
      const msg = (await res.json()) as { attachments?: { url?: string }[] };
      for (const img of stale) {
        const url = msg.attachments?.[img.attachmentIdx ?? -1]?.url;
        if (img.discordMessageId === id && url) fresh.set(img.id, url);
      }
    })
  );
  return fresh;
}
