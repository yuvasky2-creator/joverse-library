/**
 * Shared Permanent Storage via Discord Webhook + Optional Upstash Redis / KV
 * Memastikan komentar, like, riwayat aktivitas, dan album gallery tersimpan permanen
 * dan langsung sinkron across cold starts di Vercel tanpa database terpisah.
 */

export interface FeedbackItem {
  id: string;
  userId: string;
  username: string;
  rating: number;
  comment: string;
  date: string;
  createdAt: string;
  isModerated?: boolean;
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
  category:
    | "Map Ekspedisi"
    | "Map Obstacle"
    | "Map Hangout"
    | "Lighting Showcase"
    | "Realistic Terrain";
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

declare global {
  // eslint-disable-next-line no-var
  var __joversePermDbCache:
    | {
        db: PermanentDatabase;
        stateMessageId?: string;
        loadedAt: number;
      }
    | undefined;
}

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
  };
}

function getRedisConfig(): { url: string; token: string } | null {
  const url = process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL;
  const token =
    process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN;
  if (!url || !token) return null;
  return { url: url.replace(/\/$/, ""), token };
}

async function loadFromRedis(): Promise<PermanentDatabase | null> {
  const cfg = getRedisConfig();
  if (!cfg) return null;
  try {
    const res = await fetch(`${cfg.url}/get/${encodeURIComponent(REDIS_KEY)}`, {
      headers: { Authorization: `Bearer ${cfg.token}` },
    });
    if (!res.ok) return null;
    const json = (await res.json()) as { result?: string | null };
    if (!json.result) return createEmptyDb();
    return normalizeDb(JSON.parse(json.result) as Partial<PermanentDatabase>);
  } catch {
    return null;
  }
}

async function saveToRedis(db: PermanentDatabase): Promise<boolean> {
  const cfg = getRedisConfig();
  if (!cfg) return false;
  try {
    const res = await fetch(`${cfg.url}/set/${encodeURIComponent(REDIS_KEY)}`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${cfg.token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(JSON.stringify(db)),
    });
    return res.ok;
  } catch {
    return false;
  }
}

async function discoverStateMessageId(webhookUrl: string): Promise<string | undefined> {
  const envId = process.env.DISCORD_STATE_MESSAGE_ID?.trim();
  if (envId) return envId;

  if (globalThis.__joversePermDbCache?.stateMessageId) {
    return globalThis.__joversePermDbCache.stateMessageId;
  }

  try {
    const res = await fetch(webhookUrl);
    if (!res.ok) return undefined;
    const info = (await res.json()) as { name?: string };
    const match = info.name?.match(/\[db:(\d{15,25})\]/);
    if (match?.[1]) {
      return match[1];
    }
  } catch {
    // ignore
  }
  return undefined;
}

async function loadFromDiscordSnapshot(
  webhookUrl: string
): Promise<{ db: PermanentDatabase; stateMessageId?: string } | null> {
  if (!webhookUrl) return null;
  const msgId = await discoverStateMessageId(webhookUrl);
  if (!msgId) return null;

  try {
    const msgRes = await fetch(`${webhookUrl}/messages/${msgId}`);
    if (!msgRes.ok) return null;

    const msg = (await msgRes.json()) as {
      attachments?: Array<{ url?: string; filename?: string }>;
      content?: string;
    };

    const jsonAtt =
      msg.attachments?.find((a) => a.filename?.endsWith(".json")) ||
      msg.attachments?.[0];

    if (jsonAtt?.url) {
      const attRes = await fetch(jsonAtt.url);
      if (attRes.ok) {
        const text = await attRes.text();
        return {
          db: normalizeDb(JSON.parse(text) as Partial<PermanentDatabase>),
          stateMessageId: msgId,
        };
      }
    }

    if (msg.content && msg.content.includes("{")) {
      const start = msg.content.indexOf("{");
      return {
        db: normalizeDb(
          JSON.parse(msg.content.slice(start)) as Partial<PermanentDatabase>
        ),
        stateMessageId: msgId,
      };
    }

    return { db: createEmptyDb(), stateMessageId: msgId };
  } catch {
    return null;
  }
}

async function saveToDiscordSnapshot(
  webhookUrl: string,
  db: PermanentDatabase,
  existingMsgId?: string
): Promise<string | undefined> {
  if (!webhookUrl) return undefined;
  const jsonString = JSON.stringify(db);
  const blob = new Blob([jsonString], { type: "application/json" });
  const form = new FormData();

  if (existingMsgId) {
    form.append(
      "payload_json",
      JSON.stringify({
        content: `📦 **Joverse Cloud Sync Snapshot** · Updated <t:${Math.floor(Date.now() / 1000)}:R> (${db.community.feedbacks.length} komen, ${db.community.likes.length} like, ${db.gallery.albums.length} album)`,
        attachments: [],
      })
    );
    form.append("files[0]", blob, DB_FILENAME);

    try {
      const patchRes = await fetch(`${webhookUrl}/messages/${existingMsgId}`, {
        method: "PATCH",
        body: form,
      });
      if (patchRes.ok) {
        return existingMsgId;
      }
    } catch {
      // fall through to recreate snapshot message
    }
  }

  const createForm = new FormData();
  createForm.append(
    "payload_json",
    JSON.stringify({
      username: "Joverse Cloud Sync",
      content: `📦 **Joverse Cloud Sync Snapshot** (Penyimpanan Permanen Web — Jangan Dihapus)`,
    })
  );
  createForm.append("files[0]", blob, DB_FILENAME);

  try {
    const postRes = await fetch(`${webhookUrl}?wait=true`, {
      method: "POST",
      body: createForm,
    });
    if (!postRes.ok) return undefined;
    const created = (await postRes.json()) as { id?: string };
    if (created.id) {
      // Tag stateMessageId cleanly inside webhook profile name so cold starts always recover it
      try {
        await fetch(webhookUrl, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            name: `Joverse Web [db:${created.id}]`,
          }),
        });
      } catch {
        // ignore if webhook name patch fails
      }
      return created.id;
    }
  } catch {
    // ignore
  }
  return undefined;
}

export async function loadPermanentDb(forceFresh = false): Promise<{
  db: PermanentDatabase;
  persistenceMode: string;
}> {
  const cached = globalThis.__joversePermDbCache;
  if (!forceFresh && cached && Date.now() - cached.loadedAt < 3500) {
    return { db: cached.db, persistenceMode: "discord-snapshot+cache" };
  }

  const webhookUrl = getWebhookUrl();

  const redisDb = await loadFromRedis();
  if (redisDb) {
    globalThis.__joversePermDbCache = {
      db: redisDb,
      stateMessageId: cached?.stateMessageId,
      loadedAt: Date.now(),
    };
    return { db: redisDb, persistenceMode: "redis+discord-webhook" };
  }

  const discordSnap = await loadFromDiscordSnapshot(webhookUrl);
  if (discordSnap) {
    globalThis.__joversePermDbCache = {
      db: discordSnap.db,
      stateMessageId: discordSnap.stateMessageId,
      loadedAt: Date.now(),
    };
    return { db: discordSnap.db, persistenceMode: "discord-snapshot" };
  }

  const fallback = cached?.db || createEmptyDb();
  globalThis.__joversePermDbCache = {
    db: fallback,
    stateMessageId: cached?.stateMessageId,
    loadedAt: Date.now(),
  };
  return { db: fallback, persistenceMode: "memory+discord-webhook" };
}

export async function savePermanentDb(db: PermanentDatabase): Promise<void> {
  const now = new Date().toISOString();
  db.community.updatedAt = now;
  db.gallery.updatedAt = now;

  const webhookUrl = getWebhookUrl();
  const currentMsgId =
    globalThis.__joversePermDbCache?.stateMessageId ||
    (await discoverStateMessageId(webhookUrl));

  await saveToRedis(db);
  const newMsgId = await saveToDiscordSnapshot(webhookUrl, db, currentMsgId);

  globalThis.__joversePermDbCache = {
    db,
    stateMessageId: newMsgId || currentMsgId,
    loadedAt: Date.now(),
  };
}

export async function postDiscordEmbed(payload: {
  username?: string;
  title: string;
  description: string;
  color: number;
  fields: Array<{ name: string; value: string; inline?: boolean }>;
}): Promise<{ delivered: boolean; messageId?: string }> {
  const webhookUrl = getWebhookUrl();
  if (!webhookUrl) return { delivered: false };
  try {
    const res = await fetch(`${webhookUrl}?wait=true`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        username: payload.username || "Joverse Community Feed",
        embeds: [
          {
            title: payload.title,
            description: payload.description,
            color: payload.color,
            fields: payload.fields,
            footer: { text: "JOVERSE LIBRARY · Permanent Discord Webhook Sync" },
            timestamp: new Date().toISOString(),
          },
        ],
      }),
    });
    if (!res.ok) return { delivered: false };
    const json = (await res.json()) as { id?: string };
    return { delivered: true, messageId: json.id };
  } catch {
    return { delivered: false };
  }
}

function dataUrlToBlob(dataUrl: string): { blob: Blob; ext: string } | null {
  const match = dataUrl.match(/^data:(image\/[a-zA-Z0-9.+-]+);base64,(.+)$/);
  if (!match) return null;
  const mime = match[1];
  const raw = Buffer.from(match[2], "base64");
  const ext = mime.includes("png") ? "png" : mime.includes("webp") ? "webp" : "jpg";
  return { blob: new Blob([raw], { type: mime }), ext };
}

/**
 * Upload 1-20 foto album secara nyata ke Discord Webhook (maksimal 10 attachment per pesan)
 * sehingga seluruh gambar ter-host di Discord CDN & tersimpan permanen.
 */
export async function uploadAlbumPhotosToDiscord(params: {
  title: string;
  category: string;
  description: string;
  author: string;
  images: Array<{ url: string; caption?: string }>;
}): Promise<{
  discordMessageIds: string[];
  images: GalleryImageItem[];
  delivered: boolean;
}> {
  const webhookUrl = getWebhookUrl();
  if (!webhookUrl) {
    return {
      discordMessageIds: [],
      images: [],
      delivered: false,
    };
  }
  const messageIds: string[] = [];
  const uploadedItems: GalleryImageItem[] = [];
  const chunks: Array<Array<{ url: string; caption?: string; origIdx: number }>> = [];

  const indexed = params.images.slice(0, 20).map((img, i) => ({
    ...img,
    origIdx: i,
  }));

  for (let i = 0; i < indexed.length; i += 10) {
    chunks.push(indexed.slice(i, i + 10));
  }

  for (let batchIdx = 0; batchIdx < chunks.length; batchIdx++) {
    const batch = chunks[batchIdx];
    const form = new FormData();
    const captionList = batch
      .map((item, j) => `${item.origIdx + 1}. ${item.caption || `Foto #${item.origIdx + 1}`}`)
      .join("\n")
      .slice(0, 950);

    form.append(
      "payload_json",
      JSON.stringify({
        username: "Joverse Gallery Showcase",
        embeds: [
          {
            title:
              batchIdx === 0
                ? `🖼️ Showcase Gallery Baru: ${params.title}`
                : `🖼️ Lanjutan Foto (${params.title})`,
            description:
              (params.description || "Dokumentasi build map Roblox oleh Joverse Studio.").slice(0, 500),
            color: 0xa855f7,
            fields: [
              { name: "Kategori", value: params.category, inline: true },
              { name: "Publisher", value: params.author, inline: true },
              {
                name: "Jumlah Foto",
                value: `${batch.length} (Total ${indexed.length})`,
                inline: true,
              },
              { name: "Daftar Foto", value: captionList || "-" },
            ],
            footer: { text: "JOVERSE GALLERY · Synced Permanently" },
            timestamp: new Date().toISOString(),
          },
        ],
      })
    );

    let attachedCount = 0;
    const batchMap: Array<{ origItem: typeof batch[number]; fileIndex: number }> = [];

    batch.forEach((item) => {
      const converted = dataUrlToBlob(item.url);
      if (converted) {
        const fileIdx = attachedCount;
        form.append(
          `files[${fileIdx}]`,
          converted.blob,
          `joverse_${item.origIdx + 1}.${converted.ext}`
        );
        batchMap.push({ origItem: item, fileIndex: fileIdx });
        attachedCount++;
      } else {
        batchMap.push({ origItem: item, fileIndex: -1 });
      }
    });

    try {
      const res = await fetch(`${webhookUrl}?wait=true`, {
        method: "POST",
        body: form,
      });

      if (res.ok) {
        const msg = (await res.json()) as {
          id?: string;
          attachments?: Array<{ url?: string }>;
        };
        if (msg.id) messageIds.push(msg.id);

        batchMap.forEach(({ origItem, fileIndex }) => {
          const cdnUrl =
            fileIndex >= 0 && msg.attachments?.[fileIndex]?.url
              ? msg.attachments[fileIndex].url!
              : origItem.url;

          uploadedItems.push({
            id: `img_${Date.now()}_${origItem.origIdx}`,
            url: cdnUrl,
            caption: origItem.caption || "",
            attachmentIdx: fileIndex >= 0 ? fileIndex : undefined,
            discordMessageId: msg.id,
          });
        });
      } else {
        batch.forEach((origItem) => {
          uploadedItems.push({
            id: `img_${Date.now()}_${origItem.origIdx}`,
            url: origItem.url,
            caption: origItem.caption || "",
          });
        });
      }
    } catch {
      batch.forEach((origItem) => {
        uploadedItems.push({
          id: `img_${Date.now()}_${origItem.origIdx}`,
          url: origItem.url,
          caption: origItem.caption || "",
        });
      });
    }
  }

  return {
    discordMessageIds: messageIds,
    images: uploadedItems,
    delivered: messageIds.length > 0,
  };
}

function isDiscordCdnUrlExpiringSoon(url: string): boolean {
  if (!url.includes("cdn.discordapp.com") && !url.includes("media.discordapp.net")) {
    return false;
  }
  try {
    const parsed = new URL(url);
    const exHex = parsed.searchParams.get("ex");
    if (!exHex) return true;
    const expiryMs = parseInt(exHex, 16) * 1000;
    // Refresh if expired or expiring within 2 hours
    return Date.now() > expiryMs - 2 * 60 * 60 * 1000;
  } catch {
    return false;
  }
}

/**
 * Memperbarui URL CDN attachment Discord secara otomatis jika masa berlaku `ex=` hampir habis
 * menggunakan GET /webhooks/{id}/{token}/messages/{msgId} sehingga foto galeri selalu tampil permanen.
 */
export async function refreshExpiringGalleryUrls(
  albums: GalleryAlbumItem[]
): Promise<{ albums: GalleryAlbumItem[]; didRefresh: boolean }> {
  const webhookUrl = getWebhookUrl();
  const msgIdsToFetch = new Set<string>();

  for (const alb of albums) {
    for (const img of alb.images || []) {
      if (img.discordMessageId && isDiscordCdnUrlExpiringSoon(img.url)) {
        msgIdsToFetch.add(img.discordMessageId);
      }
    }
  }

  if (msgIdsToFetch.size === 0) {
    return { albums, didRefresh: false };
  }

  const freshAttachmentsByMsg = new Map<string, string[]>();
  await Promise.all(
    Array.from(msgIdsToFetch).map(async (msgId) => {
      try {
        const res = await fetch(`${webhookUrl}/messages/${msgId}`);
        if (res.ok) {
          const msg = (await res.json()) as {
            attachments?: Array<{ url?: string }>;
          };
          const urls = (msg.attachments || [])
            .map((a) => a.url || "")
            .filter(Boolean);
          if (urls.length > 0) {
            freshAttachmentsByMsg.set(msgId, urls);
          }
        }
      } catch {
        // keep old URL on transient error
      }
    })
  );

  let didRefresh = false;
  const refreshedAlbums = albums.map((alb) => ({
    ...alb,
    images: (alb.images || []).map((img) => {
      if (
        img.discordMessageId &&
        typeof img.attachmentIdx === "number" &&
        freshAttachmentsByMsg.has(img.discordMessageId)
      ) {
        const list = freshAttachmentsByMsg.get(img.discordMessageId)!;
        const freshUrl = list[img.attachmentIdx];
        if (freshUrl && freshUrl !== img.url) {
          didRefresh = true;
          return { ...img, url: freshUrl };
        }
      }
      return img;
    }),
  }));

  return { albums: refreshedAlbums, didRefresh };
}
