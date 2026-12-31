import { randomUUID } from "node:crypto";
import type { PublicReview } from "../shared/content.js";
import { db, hasDb, rows } from "./_db.js";
import { api, cleanText, HttpError, rateLimit, readBody, requireSameOrigin } from "./_http.js";
import { notifyDiscord } from "./_notify.js";
import { requireOwner } from "./_owner.js";
import { formatDate } from "./_read.js";
import { resolveVisitor } from "./_session.js";

/** visitor_id sengaja tidak dikirim ke browser. */
async function readReviews(): Promise<PublicReview[]> {
  if (!hasDb()) return [];
  const list = await rows<PublicReview & { created_at: Date }>(
    await db(),
    "select id, username, rating, comment, verified, created_at from reviews order by created_at desc limit 200"
  );
  return list.map(({ created_at, ...r }) => ({ ...r, date: formatDate(created_at) }));
}

export default api(async (req, res) => {
  if (req.method === "GET") return res.status(200).json({ reviews: await readReviews(), open: hasDb() });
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
    if (!Number.isInteger(rating) || rating < 1 || rating > 5) throw new HttpError(400, "Pilih nilai 1 sampai 5.");
    // Satu pengunjung satu ulasan: ulasan baru menggantikan miliknya sendiri.
    await (await db()).query(
      `insert into reviews (id, visitor_id, username, rating, comment, verified) values ($1, $2, $3, $4, $5, $6)
       on conflict (visitor_id) do update set username = excluded.username, rating = excluded.rating,
         comment = excluded.comment, verified = excluded.verified, created_at = now()`,
      [randomUUID(), visitor.id, username, rating, comment, visitor.verified]
    );
    await notifyDiscord("Ulasan baru di website", comment, [
      ["Nama", username],
      ["Nilai", `${rating}/5`],
    ]);
    return res.status(201).json({ reviews: await readReviews(), open: true });
  }

  if (body.action === "delete_review") {
    const owner = await requireOwner(req);
    const source = await db();
    const [gone] = await rows<{ username: string }>(source, "delete from reviews where id = $1 returning username", [
      cleanText(body.id, 64),
    ]);
    if (gone) {
      await source.query("insert into activity_logs (user_id, action) values ($1, $2)", [
        owner.id,
        `Menghapus ulasan dari ${gone.username}`,
      ]);
    }
    return res.status(200).json({ reviews: await readReviews(), open: true });
  }
  throw new HttpError(400, "Aksi tidak dikenal.");
});
