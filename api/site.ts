import { SITE_URL } from "../shared/content.js";
import type { Service, SiteContent } from "../shared/content.js";
import { db, hasDb, rows } from "./_db.js";
import { api, first, HttpError } from "./_http.js";
import { readServices, readSettings } from "./_read.js";
import { SEED_CATEGORIES, SEED_PROJECTS, SEED_SERVICES, SEED_SETTINGS } from "./_seed.js";

async function readSite(): Promise<SiteContent> {
  if (!hasDb()) return { settings: SEED_SETTINGS, categories: SEED_CATEGORIES, services: SEED_SERVICES };
  const source = await db();
  const [settings, all, categories] = await Promise.all([
    readSettings(source),
    readServices(source),
    rows<{ name: string }>(source, "select name from service_categories order by position, id"),
  ]);
  const services: Service[] = all.filter((s) => s.active).map(({ active: _a, categoryId: _c, ...service }) => service);
  return {
    settings,
    services,
    categories: categories.map((c) => c.name).filter((name) => services.some((s) => s.category === name)),
  };
}

async function sitemap(): Promise<string> {
  const paths = ["/", "/portofolio", "/galeri", "/layanan", "/tentang", "/kontak"];
  if (hasDb()) {
    const source = await db();
    const [projects, posts] = await Promise.all([
      rows<{ slug: string }>(source, "select slug from portfolio_projects where published order by position"),
      rows<{ slug: string }>(source, "select slug from gallery_posts where published order by created_at desc limit 1000"),
    ]);
    paths.push(...projects.map((p) => `/portofolio/${p.slug}`), ...posts.map((p) => `/galeri/${p.slug}`));
  } else {
    paths.push(...SEED_PROJECTS.map((p) => `/portofolio/${p.slug}`));
  }
  const urls = paths.map((p) => `  <url><loc>${SITE_URL}${p}</loc></url>`).join("\n");
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`;
}

/** Teks halaman, kontak, layanan, dan harga untuk website publik. */
export default api(async (req, res) => {
  if (req.method !== "GET") throw new HttpError(405, "Metode tidak didukung.");
  if (first(req.query.format) === "sitemap") {
    const xml = await sitemap();
    res.setHeader("Cache-Control", "public, max-age=0, s-maxage=3600");
    res.setHeader("Content-Type", "application/xml; charset=utf-8");
    return res.status(200).end(xml);
  }
  const site = await readSite();
  // Harga baru tampil ke semua pengunjung dalam hitungan detik.
  res.setHeader("Cache-Control", "public, max-age=0, s-maxage=5, stale-while-revalidate=20");
  return res.status(200).json(site);
});
