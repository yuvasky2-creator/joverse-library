import type { VercelRequest, VercelResponse } from "@vercel/node";
import {
  GalleryAlbumItem,
  loadPermanentDb,
  postDiscordEmbed,
  refreshExpiringGalleryUrls,
  savePermanentDb,
  uploadAlbumPhotosToDiscord,
} from "./_discordDb";

export default async function handler(req: VercelRequest, res: VercelResponse) {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type, Authorization");
  res.setHeader("Cache-Control", "no-store, max-age=0");

  if (req.method === "OPTIONS") {
    return res.status(200).end();
  }

  // GET: Mengambil daftar album showcase galeri permanen dari Discord Webhook Snapshot
  if (req.method === "GET") {
    const { db, persistenceMode } = await loadPermanentDb(false);
    const { albums, didRefresh } = await refreshExpiringGalleryUrls(
      db.gallery.albums
    );
    if (didRefresh) {
      db.gallery.albums = albums;
      await savePermanentDb(db);
    }

    return res.status(200).json({
      success: true,
      timestamp: new Date().toISOString(),
      persistenceMode,
      albums,
    });
  }

  // POST: Upload showcase baru (Owner/Admin -> Discord Webhook), Delete Album, atau Toggle Like
  if (req.method === "POST") {
    try {
      const body =
        typeof req.body === "string"
          ? JSON.parse(req.body)
          : (req.body as Record<string, any>) || {};
      const { action } = body;

      const { db } = await loadPermanentDb(true);

      // 1. Toggle Like pada album
      if (action === "toggle_like") {
        const { albumId, userId, username } = body;
        if (!albumId || !userId) {
          return res
            .status(400)
            .json({ error: "albumId dan userId diperlukan." });
        }

        const album = db.gallery.albums.find((a) => a.id === albumId);
        if (!album) {
          return res.status(404).json({ error: "Album tidak ditemukan." });
        }

        const hasLiked = album.likedUserIds.includes(userId);
        if (hasLiked) {
          album.likedUserIds = album.likedUserIds.filter((id) => id !== userId);
          album.likesCount = Math.max(0, album.likesCount - 1);
        } else {
          album.likedUserIds.push(userId);
          album.likesCount += 1;
        }

        await savePermanentDb(db);

        await postDiscordEmbed({
          username: "Joverse Gallery Activity",
          title: !hasLiked
            ? "❤️ Like Showcase Gallery"
            : "↩️ Batal Like Gallery",
          description: `**${username || userId}** ${
            !hasLiked ? "menyukai" : "membatalkan suka pada"
          } album **${album.title}**.`,
          color: !hasLiked ? 0xf43f5e : 0x71717a,
          fields: [
            { name: "Album", value: album.title, inline: true },
            { name: "Total Likes", value: `${album.likesCount}`, inline: true },
          ],
        });

        return res.status(200).json({
          success: true,
          albumId: album.id,
          hasLiked: !hasLiked,
          likesCount: album.likesCount,
          likedUserIds: album.likedUserIds,
        });
      }

      // 2. Upload Showcase Baru (1 - 20 Foto, dikirim permanen ke Discord Webhook)
      if (action === "create_album") {
        const { title, category, description, author, images } = body;

        if (!title || !String(title).trim()) {
          return res
            .status(400)
            .json({ error: "Judul showcase wajib diisi." });
        }

        if (!Array.isArray(images) || images.length === 0) {
          return res
            .status(400)
            .json({ error: "Pilih minimal 1 gambar (maksimal 20 gambar)." });
        }

        if (images.length > 20) {
          return res
            .status(400)
            .json({ error: "Maksimal 20 gambar per showcase album." });
        }

        const cleanTitle = String(title).trim();
        const cleanCategory = (category || "Map Obstacle") as GalleryAlbumItem["category"];
        const cleanDescription = String(description || "").trim();
        const cleanAuthor = String(author || "Joverse Studio (Owner)").trim();

        const normalizedImages = images.slice(0, 20).map((img: any) => ({
          url: typeof img === "string" ? img : String(img?.url || ""),
          caption: typeof img === "object" ? String(img?.caption || "") : "",
        }));

        // Upload real images to Discord Webhook (10 files per message batch)
        const discordUpload = await uploadAlbumPhotosToDiscord({
          title: cleanTitle,
          category: cleanCategory,
          description: cleanDescription,
          author: cleanAuthor,
          images: normalizedImages,
        });

        const nowIso = new Date().toISOString();
        const newAlbum: GalleryAlbumItem = {
          id: `alb-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
          title: cleanTitle,
          category: cleanCategory,
          description: cleanDescription,
          author: cleanAuthor,
          date: new Date().toLocaleDateString("id-ID", {
            day: "numeric",
            month: "short",
            year: "numeric",
          }),
          createdAt: nowIso,
          likesCount: 0,
          likedUserIds: [],
          discordMessageIds: discordUpload.discordMessageIds,
          images: discordUpload.images,
        };

        db.gallery.albums.unshift(newAlbum);
        await savePermanentDb(db);

        return res.status(201).json({
          success: true,
          message:
            "Showcase album berhasil dipublikasikan permanen ke Discord Webhook & Galeri Web!",
          webhookDelivered: discordUpload.delivered,
          album: newAlbum,
          albums: db.gallery.albums,
        });
      }

      // 3. Hapus Foto Tunggal di Album (Owner/Admin)
      if (action === "delete_photo") {
        const { albumId, photoId } = body;
        const album = db.gallery.albums.find((a) => a.id === albumId);
        if (!album) {
          return res.status(404).json({ error: "Album tidak ditemukan." });
        }
        album.images = album.images.filter((img) => img.id !== photoId);
        if (album.images.length === 0) {
          db.gallery.albums = db.gallery.albums.filter((a) => a.id !== albumId);
        }
        await savePermanentDb(db);
        return res.status(200).json({
          success: true,
          albums: db.gallery.albums,
        });
      }

      // 4. Hapus Album Showcase (Khusus Owner/Admin)
      if (action === "delete_album") {
        const { albumId } = body;
        if (!albumId) {
          return res
            .status(400)
            .json({ error: "albumId diperlukan untuk menghapus album." });
        }

        const removed = db.gallery.albums.find((a) => a.id === albumId);
        db.gallery.albums = db.gallery.albums.filter((a) => a.id !== albumId);
        await savePermanentDb(db);

        if (removed) {
          await postDiscordEmbed({
            username: "Joverse Gallery Moderation",
            title: "🗑️ Showcase Album Dihapus",
            description: `Album **${removed.title}** telah dihapus dari Galeri Web.`,
            color: 0xe11d48,
            fields: [
              { name: "Kategori", value: removed.category, inline: true },
              {
                name: "Jumlah Foto",
                value: `${removed.images.length}`,
                inline: true,
              },
            ],
          });
        }

        return res.status(200).json({
          success: true,
          message: "Album berhasil dihapus permanen dari galeri server.",
          deletedId: albumId,
          albums: db.gallery.albums,
        });
      }

      return res.status(400).json({ error: "Aksi tidak dikenal." });
    } catch (err: any) {
      console.error("Gallery API error:", err);
      return res.status(500).json({
        error: "Terjadi kesalahan internal pada server galeri.",
      });
    }
  }

  return res.status(405).json({ error: "Method not allowed." });
}
