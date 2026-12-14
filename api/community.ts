import type { VercelRequest, VercelResponse } from "@vercel/node";
import {
  CommunityHistoryItem,
  FeedbackItem,
  isWebhookConfigured,
  loadPermanentDb,
  postDiscordEmbed,
  savePermanentDb,
} from "./_discordDb";
import { readDiscordSession, readStaffSession } from "./_session";

function sanitizeText(input: unknown, maxLen: number): string {
  return String(input ?? "")
    .replace(/[\r\n\t]+/g, " ")
    .trim()
    .slice(0, maxLen);
}

function sanitizeUserId(input: unknown): string {
  const clean = String(input ?? "").replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 64);
  return clean || "anon_visitor";
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  res.setHeader("Access-Control-Allow-Methods", "GET,POST,OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");
  res.setHeader("Cache-Control", "no-store, max-age=0");

  if (req.method === "OPTIONS") {
    return res.status(200).end();
  }

  if (req.method === "GET") {
    const { db, persistenceMode } = await loadPermanentDb(false);
    return res.status(200).json({
      success: true,
      likes: db.community.likes,
      likeCount: db.community.likes.length,
      feedbacks: db.community.feedbacks,
      history: db.community.history,
      discordConnected: isWebhookConfigured(),
      persistenceMode,
      updatedAt: db.community.updatedAt,
    });
  }

  if (req.method === "POST") {
    try {
      const body =
        typeof req.body === "string"
          ? JSON.parse(req.body)
          : (req.body as Record<string, unknown>) || {};
      const action = sanitizeText(body.action, 40);

      const staffSession = readStaffSession(req);
      const discordSession = readDiscordSession(req);

      const { db } = await loadPermanentDb(true);

      if (action === "toggle_like") {
        // Prioritaskan identitas resmi Discord OAuth / Staf jika tersedia agar tidak mudah dimanipulasi
        const verifiedUid =
          staffSession?.id ||
          (discordSession?.isMember ? `discord_${discordSession.discordId}` : null);
        const userId = verifiedUid || sanitizeUserId(body.userId);
        const username =
          staffSession?.username ||
          (discordSession?.isMember
            ? discordSession.globalName || discordSession.username
            : null) ||
          sanitizeText(body.username, 40) ||
          "Pengunjung Web";

        const uniqueLikes = Array.from(new Set(db.community.likes));
        const alreadyLiked = uniqueLikes.includes(userId);
        const nextLikes = alreadyLiked
          ? uniqueLikes.filter((id) => id !== userId)
          : [...uniqueLikes, userId];

        const nowIso = new Date().toISOString();
        const isAdded = !alreadyLiked;

        const discordResult = await postDiscordEmbed({
          title: isAdded
            ? "👍 Like Baru di Website"
            : "↩️ Pembatalan Like di Website",
          description: isAdded
            ? `**${username}** menyukai website JOVERSE LIBRARY.`
            : `**${username}** membatalkan status suka website.`,
          color: isAdded ? 0x22c55e : 0xf59e0b,
          fields: [
            { name: "Pengguna", value: username, inline: true },
            { name: "Visitor ID", value: userId, inline: true },
            {
              name: "Total Like Sekarang",
              value: `${nextLikes.length}`,
              inline: true,
            },
          ],
        });

        const historyEntry: CommunityHistoryItem = {
          id: `hist_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
          type: isAdded ? "like" : "unlike",
          userId,
          username,
          detail: isAdded
            ? "Menyukai website Joverse Library"
            : "Membatalkan like website",
          timeIso: nowIso,
          discordMessageId: discordResult.messageId,
        };

        db.community = {
          likes: nextLikes,
          feedbacks: db.community.feedbacks,
          history: [historyEntry, ...db.community.history].slice(0, 80),
          updatedAt: nowIso,
        };
        await savePermanentDb(db);

        return res.status(200).json({
          success: true,
          liked: isAdded,
          likes: db.community.likes,
          likeCount: db.community.likes.length,
          feedbacks: db.community.feedbacks,
          history: db.community.history,
          discordConnected: isWebhookConfigured(),
          webhookDelivered: discordResult.delivered,
          discordMessageId: discordResult.messageId,
        });
      }

      if (action === "add_feedback") {
        const fbInput = (body.feedback as Record<string, unknown>) || {};
        const verifiedUid =
          staffSession?.id ||
          (discordSession?.isMember ? `discord_${discordSession.discordId}` : null);
        const userId = verifiedUid || sanitizeUserId(fbInput.userId || body.userId);
        const username =
          staffSession?.username ||
          (discordSession?.isMember
            ? discordSession.globalName || discordSession.username
            : null) ||
          sanitizeText(fbInput.username || body.username, 40) ||
          "Roblox Developer";
        const comment = sanitizeText(fbInput.comment, 500);
        const rawRating = Number(fbInput.rating);
        const rating = Number.isFinite(rawRating)
          ? Math.min(5, Math.max(1, Math.round(rawRating)))
          : 5;

        if (!comment) {
          return res.status(400).json({
            success: false,
            error: "Komentar tidak boleh kosong.",
          });
        }

        const nowIso = new Date().toISOString();
        const starsText = "★".repeat(rating) + "☆".repeat(5 - rating);

        const discordResult = await postDiscordEmbed({
          title: "💬 Ulasan & Feedback Baru di Website",
          description: comment,
          color: 0x38bdf8,
          fields: [
            { name: "Reviewer", value: username, inline: true },
            {
              name: "Rating",
              value: `${starsText} (${rating}/5)`,
              inline: true,
            },
            { name: "Visitor ID", value: userId, inline: true },
          ],
        });

        const newFeedback: FeedbackItem = {
          id: sanitizeText(fbInput.id, 64) || `fb_${Date.now()}`,
          userId,
          username,
          rating,
          comment,
          date:
            sanitizeText(fbInput.date, 32) ||
            new Date().toLocaleDateString("id-ID", {
              day: "numeric",
              month: "short",
              year: "numeric",
            }),
          createdAt: nowIso,
          isModerated: true,
          discordMessageId: discordResult.messageId,
        };

        const filteredFeedbacks = db.community.feedbacks.filter(
          (f) => f.userId !== userId
        );
        const nextFeedbacks = [newFeedback, ...filteredFeedbacks].slice(0, 120);

        const historyEntry: CommunityHistoryItem = {
          id: `hist_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
          type: "comment",
          userId,
          username,
          detail: comment,
          rating,
          timeIso: nowIso,
          discordMessageId: discordResult.messageId,
        };

        db.community = {
          likes: db.community.likes,
          feedbacks: nextFeedbacks,
          history: [historyEntry, ...db.community.history].slice(0, 80),
          updatedAt: nowIso,
        };
        await savePermanentDb(db);

        return res.status(200).json({
          success: true,
          likes: db.community.likes,
          likeCount: db.community.likes.length,
          feedbacks: db.community.feedbacks,
          history: db.community.history,
          discordConnected: isWebhookConfigured(),
          webhookDelivered: discordResult.delivered,
          discordMessageId: discordResult.messageId,
        });
      }

      if (action === "delete_feedback") {
        if (!staffSession) {
          return res.status(403).json({
            success: false,
            error: "Akses ditolak: Hanya Owner atau Admin resmi yang dapat menghapus komentar.",
          });
        }
        const targetId = sanitizeText(body.id, 64);
        db.community.feedbacks = db.community.feedbacks.filter(
          (f) => f.id !== targetId
        );
        db.community.updatedAt = new Date().toISOString();
        await savePermanentDb(db);

        return res.status(200).json({
          success: true,
          likes: db.community.likes,
          feedbacks: db.community.feedbacks,
          history: db.community.history,
        });
      }

      return res.status(400).json({
        success: false,
        error: "Action tidak dikenali.",
      });
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : "Invalid request payload";
      return res.status(400).json({
        success: false,
        error: message,
      });
    }
  }

  return res.status(405).json({ error: "Method not allowed" });
}
