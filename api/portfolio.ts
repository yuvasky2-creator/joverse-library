import type { Fact, Photo, Project, ProjectCard } from "../shared/content.js";
import { db, hasDb, rows } from "./_db.js";
import { api, cleanText, first, HttpError } from "./_http.js";
import { toPhoto } from "./_media.js";
import type { UploadRow } from "./_media.js";
import { requireOwner } from "./_owner.js";
import { placeIdOf, robloxGames } from "./_roblox.js";
import type { RobloxGame } from "./_roblox.js";
import { SEED_PROJECTS } from "./_seed.js";

interface ProjectRow {
  id: string;
  slug: string;
  title: string;
  category: string;
  description: string;
  development: string;
  facts: Fact[];
  link: string;
  released: boolean;
  featured: boolean;
  published: boolean;
  cover: UploadRow | null;
  images: { upload: UploadRow; caption: string }[] | null;
}

async function readProjects(): Promise<ProjectRow[]> {
  if (!hasDb()) {
    return SEED_PROJECTS.map((p) => ({
      ...p,
      id: p.slug,
      development: "",
      facts: [],
      link: `https://www.roblox.com/games/${p.placeId}`,
      featured: false,
      published: true,
      cover: null,
      images: null,
    }));
  }
  return rows<ProjectRow>(
    await db(),
    `select p.*, to_jsonb(u) as cover,
       (select jsonb_agg(jsonb_build_object('upload', to_jsonb(iu), 'caption', i.caption) order by i.position)
        from portfolio_images i join uploads iu on iu.id = i.upload_id where i.project_id = p.id) as images
     from portfolio_projects p left join uploads u on u.id = p.cover_id
     order by p.position, p.created_at desc`
  );
}

/** Foto unggahan Owner didahulukan; gambar resmi dari Roblox jadi pengisi bila belum ada. */
function toCard(p: ProjectRow, game: RobloxGame | undefined): ProjectCard {
  return {
    slug: p.slug,
    title: p.title,
    category: p.category,
    description: p.description,
    released: p.released,
    featured: p.featured,
    link: p.released ? p.link : "",
    cover: p.cover ? toPhoto(p.cover) : p.images?.[0] ? toPhoto(p.images[0].upload) : game?.images[0] ?? null,
    live: p.released && game ? { visits: game.visits, playing: game.playing, likePercent: game.likePercent } : null,
  };
}

export default api(async (req, res) => {
  if (req.method !== "GET") throw new HttpError(405, "Metode tidak didukung.");
  const slug = cleanText(first(req.query.slug), 120);
  const preview = Boolean(slug) && first(req.query.preview) === "1";
  if (preview) await requireOwner(req);

  const all = await readProjects();
  const published = all.filter((p) => p.published);
  const place = (p: ProjectRow) => placeIdOf(p.link) ?? "";

  if (slug) {
    const row = (preview ? all : published).find((p) => p.slug === slug);
    if (!row) throw new HttpError(404, "Project tidak ditemukan.");
    const game = (await robloxGames([place(row)].filter(Boolean))).get(place(row));
    const photos: Photo[] = row.images?.map((i) => toPhoto(i.upload, i.caption)) ?? game?.images ?? [];
    const next = published[(published.findIndex((p) => p.slug === slug) + 1) % published.length];
    const project: Project = {
      ...toCard(row, game),
      development: row.development,
      facts: row.facts,
      photos,
      published: row.published,
      next: next && next.slug !== slug ? { slug: next.slug, title: next.title } : null,
    };
    if (!preview) res.setHeader("Cache-Control", "public, max-age=0, s-maxage=10, stale-while-revalidate=60");
    return res.status(200).json({ project });
  }

  const games = await robloxGames(published.map(place).filter(Boolean));
  res.setHeader("Cache-Control", "public, max-age=0, s-maxage=10, stale-while-revalidate=60");
  return res.status(200).json({ projects: published.map((p) => toCard(p, games.get(place(p)))) });
});
