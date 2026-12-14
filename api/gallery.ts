import type { VercelRequest, VercelResponse } from "@vercel/node";
import {
  GalleryAlbumItem,
  isWebhookConfigured,
  loadPermanentDb,
  postDiscordEmbed,
  refreshExpiringGalleryUrls,
  savePermanentDb,
  uploadAlbumPhotosToDiscord,
} from "./_discordDb";
import { readDiscordSession, readStaffSession } from "./_session";

const ALLOWED_IMAGE_DATA_RE = /^data:image\/(jpeg|jpg|png|webp);base64,/i;

export default async function handler(req: VercelRequest, res: VercelResponse) {
  res.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type, Authorization");
  res.setHeader("Cache-Control", "no-store, max-age=0");

  if (req.method === "OPTIONS") {
    return res.status(200).end();
  }

  // GET: Mengambil daftar album showcase galeri permanen dari Discord Webhook Snapshot / Redis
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
      webhookConfigured: isWebhookConfigured(),
      persistenceMode,
      albums,
    });
  }

  // POST: Upload showcase baru (Owner/Admin), Delete Album/Photo (Owner/Admin), atau Toggle Like
  if (req.method === "POST") {
    try {
      const body =
        typeof req.body === "string"
          ? JSON.parse(req.body)
          : (req.body as Record<string, any>) || {};
      const { action } = body;

      const staffSession = readStaffSession(req);
      const discordSession = readDiscordSession(req);
      const { db } = await loadPermanentDb(true);

      // 1. Toggle Like pada album (duplikat dicegah)
      if (action === "toggle_like") {
        const { albumId, userId: rawUserId, username: rawUsername } = body;
        if (!albumId) {
          return res.status(400).json({ error: "albumId diperlukan." });
        }

        const verifiedUid =
          staffSession?.id ||
          (discordSession?.isMember ? `discord_${discordSession.discordId}` : null);
        const userId = String(verifiedUid || rawUserId || "").slice(0, 64);
        const username =
          staffSession?.username ||
          (discordSession?.isMember
            ? discordSession.globalName || discordSession.username
            : null) ||
          String(rawUsername || userId || "Pengunjung Web").slice(0, 40);

        if (!userId) {
          return res.status(400).json({ error: "Identitas pengguna diperlukan." });
        }

        const album = db.gallery.albums.find((a) => a.id === albumId);
        if (!album) {
          return res.status(404).json({ error: "Album tidak ditemukan." });
        }

        const uniqueLiked = Array.from(new Set(album.likedUserIds || []));
        const hasLiked = uniqueLiked.includes(userId);
        if (hasLiked) {
          album.likedUserIds = uniqueLiked.filter((id) => id !== userId);
        } else {
          album.likedUserIds = [...uniqueLiked, userId];
        }
        album.likesCount = album.likedUserIds.length;

        await savePermanentDb(db);

        await postDiscordEmbed({
          username: "Joverse Gallery Activity",
          title: !hasLiked ? "❤️ Like Showcase Gallery" : "↩️ Batal Like Gallery",
          description: `**${username}** ${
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

      // 2. Upload Showcase Baru (Wajib Staff Session Owner/Admin terverifikasi di server!)
      if (action === "create_album") {
        if (!staffSession) {
          return res.status(403).json({
            error: "Akses ditolak: Silakan login ulang sebagai Owner atau Admin untuk mengunggah Gallery.",
          });
        }

        if (!isWebhookConfigured()) {
          return res.status(503).json({
            error:
              "DISCORD_COMMUNITY_WEBHOOK_URL belum disetel di Environment Variables Vercel sehingga gambar tidak dapat di-upload ke penyimpanan permanen.",
          });
        }

        const { title, category, description, images } = body;

        if (!title || !String(title).trim()) {
          return res.status(400).json({ error: "Judul showcase wajib diisi." });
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

        const normalizedImages: Array<{ url: string; caption?: string }> = [];
        for (let i = 0; i < images.length; i++) {
          const item = images[i];
          const url = typeof item === "string" ? item : String(item?.url || "");
          const caption =
            typeof item === "object" ? String(item?.caption || "").slice(0, 120) : "";

          if (!ALLOWED_IMAGE_DATA_RE.test(url)) {
            return res.status(400).json({
              error: `Format gambar #${i + 1} tidak didukung. Hanya JPEG, PNG, atau WEBP yang diizinkan.`,
            });
          }
          // Pastikan ukuran base64 per gambar wajar (< 2.5MB)
          if (url.length > 3_400_000) {
            return res.status(400).json({
              error: `Ukuran gambar #${i + 1} terlalu besar setelah kompresi.`,
            });
          }
          normalizedImages.push({ url, caption });
        }

        const cleanTitle = String(title).trim().slice(0, 120);
        const cleanCategory = (category || "Map Obstacle") as GalleryAlbumItem["category"];
        const cleanDescription = String(description || "").trim().slice(0, 800);
        const cleanAuthor = `${staffSession.username} (${
          staffSession.role === "owner" ? "Owner" : "Admin"
        })`;

        const discordUpload = await uploadAlbumPhotosToDiscord({
          title: cleanTitle,
          category: cleanCategory,
          description: cleanDescription,
          author: cleanAuthor,
          images: normalizedImages,
        });

        if (!discordUpload.delivered || discordUpload.images.length === 0) {
          return res.status(502).json({
            error:
              "Upload ke Discord Webhook gagal atau ditolak. Pastikan DISCORD_COMMUNITY_WEBHOOK_URL valid.",
          });
        }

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

      // 3. Hapus Foto Tunggal di Album (Wajib Staff Session)
      if (action === "delete_photo") {
        if (!staffSession) {
          return res.status(403).json({
            error: "Akses ditolak: Hanya Owner atau Admin resmi yang dapat menghapus foto.",
          });
        }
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

      // 4. Hapus Album Showcase (Wajib Staff Session)
      if (action === "delete_album") {
        if (!staffSession) {
          return res.status(403).json({
            error: "Akses ditolak: Hanya Owner atau Admin resmi yang dapat menghapus album.",
          });
        }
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
            description: `Album **${removed.title}** telah dihapus dari Galeri Web oleh **${staffSession.username}**.`,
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
