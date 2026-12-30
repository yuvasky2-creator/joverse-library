import { DEFAULT_MAPS } from "../shared/content.js";
import type { LiveMap, StudioMap } from "../shared/content.js";
import { readDb } from "./_db.js";
import { api, HttpError } from "./_http.js";

async function getJson<T>(url: string): Promise<T | null> {
  try {
    const res = await fetch(url, {
      headers: { Accept: "application/json" },
      signal: AbortSignal.timeout(5000),
    });
    return res.ok ? ((await res.json()) as T) : null;
  } catch {
    return null;
  }
}

/** Data langsung dari API publik Roblox. Angka yang tidak didapat dikirim sebagai null. */
async function withLiveData(maps: StudioMap[]): Promise<LiveMap[]> {
  const universes = new Map<string, number>();
  await Promise.all(
    maps.map(async (m) => {
      const data = await getJson<{ universeId?: number }>(
        `https://apis.roblox.com/universes/v1/places/${m.placeId}/universe`
      );
      if (data?.universeId) universes.set(m.placeId, data.universeId);
    })
  );

  const ids = [...new Set(universes.values())].join(",");
  const [games, votes, thumbs] = ids
    ? await Promise.all([
        getJson<{ data: { id: number; playing?: number; visits?: number }[] }>(
          `https://games.roblox.com/v1/games?universeIds=${ids}`
        ),
        getJson<{ data: { id: number; upVotes: number; downVotes: number }[] }>(
          `https://games.roblox.com/v1/games/votes?universeIds=${ids}`
        ),
        getJson<{ data: { universeId: number; thumbnails?: { state?: string; imageUrl?: string }[] }[] }>(
          `https://thumbnails.roblox.com/v1/games/multiget/thumbnails?universeIds=${ids}&countPerUniverse=10&defaults=false&size=768x432&format=Webp`
        ),
      ])
    : [null, null, null];

  return maps.map((m) => {
    const universe = universes.get(m.placeId);
    const game = games?.data?.find((g) => g.id === universe);
    const vote = votes?.data?.find((v) => v.id === universe);
    const total = vote ? vote.upVotes + vote.downVotes : 0;
    const isPublic = m.status === "published";
    return {
      ...m,
      url: `https://www.roblox.com/games/${m.placeId}`,
      images: (thumbs?.data?.find((t) => t.universeId === universe)?.thumbnails ?? [])
        // Gambar yang belum selesai diproses Roblox hanya berisi kotak kosong.
        .filter((t) => t.state === "Completed" && t.imageUrl)
        .map((t) => t.imageUrl!),
      playing: isPublic ? game?.playing ?? null : null,
      visits: isPublic ? game?.visits ?? null : null,
      likePercent: isPublic && total > 0 ? Math.round((vote!.upVotes / total) * 100) : null,
    };
  });
}

export default api(async (req, res) => {
  if (req.method !== "GET") throw new HttpError(405, "Metode tidak didukung.");
  // Portofolio harus tetap tampil walaupun penyimpanan sedang bermasalah.
  const maps = await readDb().then((db) => db.site.maps ?? DEFAULT_MAPS, () => DEFAULT_MAPS);
  const live = await withLiveData(maps);
  // Disimpan di CDN Vercel supaya pengunjung ramai tidak membanjiri API Roblox.
  const complete = live.every((m) => m.status === "private" || (m.images.length > 0 && m.visits !== null));
  res.setHeader("Cache-Control", `public, max-age=0, s-maxage=${complete ? 60 : 15}, stale-while-revalidate=300`);
  return res.status(200).json({ maps: live });
});
