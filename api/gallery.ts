import { ALBUM_CATEGORIES } from "../shared/content.js";
import type { AlbumCategory, PublicAlbum } from "../shared/content.js";
import {
  decodeImage,
  deleteMessages,
  findFreshUrls,
  isWebhookConfigured,
  notifyDiscord,
  readDb,
  updateDb,
  uploadPhotos,
} from "./_db.js";
import type { GalleryAlbumItem } from "./_db.js";
import { api, cleanText, HttpError, rateLimit, readBody, requireSameOrigin } from "./_http.js";
import { currentVisitorId, readStaffSession, resolveVisitor } from "./_session.js";

/** Daftar userId yang menyukai album tidak dikirim, hanya jumlah dan status milik sendiri. */
const toPublic = (album: GalleryAlbumItem, visitorId: string | null): PublicAlbum => ({
  id: album.id,
  title: album.title,
  category: album.category,
  description: album.description,
  date: album.date,
  likesCount: album.likedUserIds?.length ?? 0,
  liked: visitorId !== null && Boolean(album.likedUserIds?.includes(visitorId)),
  images: (album.images ?? []).map(({ id, url, caption }) => ({ id, url, caption })),
});

export default api(async (req, res) => {
  if (req.method === "GET") {
    let { albums } = (await readDb()).gallery;
    const fresh = await findFreshUrls(albums);
    if (fresh.size > 0) {
      const applyUrls = (list: GalleryAlbumItem[]) =>
        list.map((a) => ({
          ...a,
          images: a.images.map((img) => ({ ...img, url: fresh.get(img.id) ?? img.url })),
        }));
      albums = applyUrls(albums);
      await updateDb((db) => {
        db.gallery.albums = applyUrls(db.gallery.albums);
      }).catch((err) => console.error("URL foto baru gagal disimpan:", err));
    }
    const visitorId = currentVisitorId(req);
    return res.status(200).json({ albums: albums.map((a) => toPublic(a, visitorId)) });
  }

  if (req.method !== "POST") throw new HttpError(405, "Metode tidak didukung.");
  requireSameOrigin(req);
  const body = readBody(req);
  const albumId = cleanText(body.albumId, 64);

  if (body.action === "toggle_like") {
    await rateLimit(req, "like", 30, 60);
    const visitor = resolveVisitor(req, res);
    const album = await updateDb((db) => {
      const target = db.gallery.albums.find((a) => a.id === albumId);
      if (!target) throw new HttpError(404, "Album tidak ditemukan.");
      const ids = new Set(target.likedUserIds ?? []);
      if (!ids.delete(visitor.id)) ids.add(visitor.id);
      target.likedUserIds = [...ids];
      target.likesCount = ids.size;
      return toPublic(target, visitor.id);
    });
    return res.status(200).json({ likesCount: album.likesCount, liked: album.liked });
  }

  const staff = readStaffSession(req);
  if (!staff) throw new HttpError(403, "Khusus Owner atau Admin. Silakan login ulang.");

  if (body.action === "create_album") {
    if (!isWebhookConfigured()) {
      throw new HttpError(503, "DISCORD_COMMUNITY_WEBHOOK_URL belum diisi di server.");
    }
    const title = cleanText(body.title, 120);
    const category = body.category as AlbumCategory;
    const photos = Array.isArray(body.images) ? body.images : [];
    if (!title) throw new HttpError(400, "Judul album wajib diisi.");
    if (!ALBUM_CATEGORIES.includes(category)) throw new HttpError(400, "Kategori tidak dikenal.");
    if (photos.length < 1 || photos.length > 20) {
      throw new HttpError(400, "Pilih 1 sampai 20 foto.");
    }
    const decoded = photos.map((p: { url?: unknown; caption?: unknown }, i) => {
      const image = typeof p?.url === "string" ? decodeImage(p.url) : null;
      if (!image) throw new HttpError(400, `Foto ke-${i + 1} bukan JPG, PNG, atau WEBP.`);
      return { ...image, caption: cleanText(p.caption, 120) };
    });

    const { messageIds, images } = await uploadPhotos(title, decoded);
    const now = new Date();
    const album: GalleryAlbumItem = {
      id: `alb-${now.getTime()}-${Math.random().toString(36).slice(2, 7)}`,
      title,
      category,
      description: cleanText(body.description, 800),
      author: staff.username,
      date: now.toLocaleDateString("id-ID", {
        day: "numeric",
        month: "short",
        year: "numeric",
        timeZone: "Asia/Jakarta",
      }),
      createdAt: now.toISOString(),
      likesCount: 0,
      likedUserIds: [],
      discordMessageIds: messageIds,
      images,
    };
    try {
      await updateDb((db) => {
        if (db.gallery.albums.length >= 100) {
          throw new HttpError(400, "Galeri penuh (100 album). Hapus album lama dulu.");
        }
        db.gallery.albums.unshift(album);
      });
    } catch (err) {
      await deleteMessages(messageIds);
      throw err;
    }
    return res.status(201).json({ album: toPublic(album, staff.id) });
  }

  if (body.action === "delete_album") {
    const removed = await updateDb((db) => {
      const target = db.gallery.albums.find((a) => a.id === albumId);
      if (!target) throw new HttpError(404, "Album tidak ditemukan.");
      db.gallery.albums = db.gallery.albums.filter((a) => a.id !== albumId);
      return target;
    });
    await deleteMessages(removed.discordMessageIds ?? []);
    await notifyDiscord({
      title: "🗑️ Album galeri dihapus",
      description: `${removed.title} dihapus oleh ${staff.username}.`,
      color: 0xf87171,
    });
    return res.status(200).json({ success: true });
  }

  throw new HttpError(400, "Aksi tidak dikenal.");
});
