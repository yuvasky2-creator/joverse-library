import { GALLERY_CATEGORIES } from "../shared/content.js";
import type { Fact, GalleryCard, GalleryPost } from "../shared/content.js";
import { db, hasDb, rows } from "./_db.js";
import { api, cleanText, first, HttpError, rateLimit, readBody, requireSameOrigin } from "./_http.js";
import { toPhoto } from "./_media.js";
import type { UploadRow } from "./_media.js";
import { requireOwner } from "./_owner.js";
import { formatDate } from "./_read.js";
import { currentVisitorId, resolveVisitor } from "./_session.js";

const PAGE_SIZE = 12;

interface PostRow {
  id: string;
  slug: string;
  title: string;
  category: string;
  description: string;
  created_at: Date;
  cover: UploadRow;
}

async function readPage(category: string, page: number) {
  if (!hasDb()) return { posts: [], more: false, categories: [] };
  const source = await db();
  const [found, used] = await Promise.all([
    rows<PostRow & { peek: UploadRow | null; count: number }>(
      source,
      `select p.id, p.slug, p.title, p.category, p.description, p.created_at, to_jsonb(u) as cover,
         (select to_jsonb(pu) from gallery_images i join uploads pu on pu.id = i.upload_id
          where i.post_id = p.id and i.upload_id <> p.cover_id order by i.position limit 1) as peek,
         (select count(*)::int from gallery_images i where i.post_id = p.id) as count
       from gallery_posts p join uploads u on u.id = p.cover_id
       where p.published and ($1 = '' or p.category = $1)
       order by p.created_at desc, p.id limit $2 offset $3`,
      [category, PAGE_SIZE + 1, page * PAGE_SIZE]
    ),
    rows<{ category: string }>(source, "select distinct category from gallery_posts where published"),
  ]);
  const posts: GalleryCard[] = found.slice(0, PAGE_SIZE).map((p) => ({
    slug: p.slug,
    title: p.title,
    category: p.category,
    description: p.description,
    date: formatDate(p.created_at),
    cover: toPhoto(p.cover),
    peek: p.peek && toPhoto(p.peek),
    count: p.count,
  }));
  return {
    posts,
    more: found.length > PAGE_SIZE,
    categories: GALLERY_CATEGORIES.filter((c) => used.some((u) => u.category === c)),
  };
}

export default api(async (req, res) => {
  if (req.method === "GET") {
    const slug = cleanText(first(req.query.slug), 120);
    if (!slug) {
      const page = Math.min(500, Math.max(0, Math.floor(Number(first(req.query.page))) || 0));
      const result = await readPage(cleanText(first(req.query.category), 40), page);
      res.setHeader("Cache-Control", "public, max-age=0, s-maxage=5, stale-while-revalidate=20");
      return res.status(200).json(result);
    }

    const preview = first(req.query.preview) === "1";
    if (preview) await requireOwner(req);
    if (!hasDb()) throw new HttpError(404, "Karya tidak ditemukan.");
    const source = await db();
    const [post] = await rows<PostRow & { tags: string[]; facts: Fact[]; published: boolean }>(
      source,
      `select p.*, to_jsonb(u) as cover from gallery_posts p join uploads u on u.id = p.cover_id
       where p.slug = $1 and (p.published or $2)`,
      [slug, preview]
    );
    if (!post) throw new HttpError(404, "Karya tidak ditemukan.");
    const [images, [likes]] = await Promise.all([
      rows<{ upload: UploadRow; caption: string }>(
        source,
        `select to_jsonb(u) as upload, i.caption from gallery_images i join uploads u on u.id = i.upload_id
         where i.post_id = $1 order by i.position`,
        [post.id]
      ),
      rows<{ total: number; mine: boolean }>(
        source,
        "select count(*)::int as total, coalesce(bool_or(visitor_id = $2), false) as mine from gallery_likes where post_id = $1",
        [post.id, currentVisitorId(req) ?? ""]
      ),
    ]);
    const result: GalleryPost = {
      slug: post.slug,
      title: post.title,
      category: post.category,
      description: post.description,
      date: formatDate(post.created_at),
      cover: toPhoto(post.cover),
      count: images.length,
      tags: post.tags,
      facts: post.facts,
      photos: images.map((i) => toPhoto(i.upload, i.caption)),
      likes: likes.total,
      liked: likes.mine,
      published: post.published,
    };
    return res.status(200).json({ post: result });
  }

  if (req.method !== "POST") throw new HttpError(405, "Metode tidak didukung.");
  requireSameOrigin(req);
  const body = readBody(req);
  if (body.action !== "like") throw new HttpError(400, "Aksi tidak dikenal.");

  await rateLimit(req, "like", 30, 60);
  const visitor = resolveVisitor(req, res);
  const source = await db();
  const [post] = await rows<{ id: string }>(source, "select id from gallery_posts where slug = $1 and published", [
    cleanText(body.slug, 120),
  ]);
  if (!post) throw new HttpError(404, "Karya tidak ditemukan.");
  const removed = await source.query("delete from gallery_likes where post_id = $1 and visitor_id = $2", [post.id, visitor.id]);
  if (!removed.rowCount) {
    await source.query("insert into gallery_likes values ($1, $2) on conflict do nothing", [post.id, visitor.id]);
  }
  const [{ total }] = await rows<{ total: number }>(
    source,
    "select count(*)::int as total from gallery_likes where post_id = $1",
    [post.id]
  );
  return res.status(200).json({ likes: total, liked: !removed.rowCount });
});
