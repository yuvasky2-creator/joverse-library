import type { PublicReview } from "../shared/content.js";
import { notifyDiscord, readDb, updateDb } from "./_db.js";
import type { FeedbackItem, PermanentDatabase } from "./_db.js";
import { api, cleanText, HttpError, rateLimit, readBody, requireSameOrigin } from "./_http.js";
import { readStaffSession, resolveVisitor } from "./_session.js";

/** userId sengaja tidak dikirim ke browser. */
const publicReviews = (db: PermanentDatabase): PublicReview[] =>
  db.community.feedbacks.map((f: FeedbackItem) => ({
    id: f.id,
    username: f.username,
    rating: f.rating,
    comment: f.comment,
    date: f.date,
    verified: Boolean(f.verified),
  }));

export default api(async (req, res) => {
  if (req.method === "GET") {
    return res.status(200).json({ reviews: publicReviews(await readDb()) });
  }
  if (req.method !== "POST") throw new HttpError(405, "Metode tidak didukung.");
  requireSameOrigin(req);
  const body = readBody(req);

  if (body.action === "add_review") {
    await rateLimit(req, "review", 4, 60 * 60);
    const visitor = resolveVisitor(req, res);
    const username = visitor.name || cleanText(body.username, 40);
    const comment = cleanText(body.comment, 500);
    const rating = Number(body.rating);
    if (!username) throw new HttpError(400, "Nama wajib diisi.");
    if (comment.length < 5) throw new HttpError(400, "Ulasan terlalu pendek.");
    if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
      throw new HttpError(400, "Pilih nilai 1 sampai 5.");
    }

    const now = new Date();
    const review: FeedbackItem = {
      id: `fb_${now.getTime()}_${Math.random().toString(36).slice(2, 7)}`,
      userId: visitor.id,
      username,
      rating,
      comment,
      date: now.toLocaleDateString("id-ID", {
        day: "numeric",
        month: "short",
        year: "numeric",
        timeZone: "Asia/Jakarta",
      }),
      createdAt: now.toISOString(),
      verified: visitor.verified,
    };
    const reviews = await updateDb((db) => {
      // Satu pengunjung satu ulasan: ulasan baru menggantikan miliknya sendiri.
      db.community.feedbacks = [
        review,
        ...db.community.feedbacks.filter((f) => f.userId !== visitor.id),
      ].slice(0, 120);
      return publicReviews(db);
    });
    await notifyDiscord({
      title: "💬 Ulasan baru di website",
      description: comment,
      color: 0x4ade80,
      fields: [
        { name: "Nama", value: username, inline: true },
        { name: "Nilai", value: `${rating}/5`, inline: true },
      ],
    });
    return res.status(201).json({ reviews });
  }

  if (body.action === "delete_review") {
    if (!readStaffSession(req)) throw new HttpError(403, "Khusus Owner atau Admin.");
    const id = cleanText(body.id, 64);
    const reviews = await updateDb((db) => {
      db.community.feedbacks = db.community.feedbacks.filter((f) => f.id !== id);
      return publicReviews(db);
    });
    return res.status(200).json({ reviews });
  }

  throw new HttpError(400, "Aksi tidak dikenal.");
});
