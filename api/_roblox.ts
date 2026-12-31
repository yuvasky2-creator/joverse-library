/** Data langsung dari API publik Roblox. Yang tidak didapat dikirim sebagai null. */
import type { LiveStats, Photo } from "../shared/content.js";

export interface RobloxGame extends LiveStats {
  images: Photo[];
}

export const placeIdOf = (link: string) => link.match(/^https:\/\/(?:www\.)?roblox\.com\/(?:[a-z-]+\/)?games\/(\d{5,20})/)?.[1] ?? null;

async function getJson<T>(url: string): Promise<T | null> {
  try {
    const res = await fetch(url, { headers: { Accept: "application/json" }, signal: AbortSignal.timeout(5000) });
    return res.ok ? ((await res.json()) as T) : null;
  } catch {
    return null;
  }
}

const universes = new Map<string, number>();
const games = new Map<string, { game: RobloxGame; until: number }>();

export async function robloxGames(placeIds: string[]): Promise<Map<string, RobloxGame>> {
  const wanted = [...new Set(placeIds)];
  const stale = wanted.filter((id) => (games.get(id)?.until ?? 0) < Date.now());

  await Promise.all(
    stale
      .filter((id) => !universes.has(id))
      .map(async (id) => {
        const data = await getJson<{ universeId?: number }>(`https://apis.roblox.com/universes/v1/places/${id}/universe`);
        if (data?.universeId) universes.set(id, data.universeId);
      })
  );
  const ids = stale.flatMap((id) => universes.get(id) ?? []).join(",");
  if (ids) {
    const [info, votes, thumbs] = await Promise.all([
      getJson<{ data: { id: number; playing?: number; visits?: number }[] }>(
        `https://games.roblox.com/v1/games?universeIds=${ids}`
      ),
      getJson<{ data: { id: number; upVotes: number; downVotes: number }[] }>(
        `https://games.roblox.com/v1/games/votes?universeIds=${ids}`
      ),
      getJson<{ data: { universeId: number; thumbnails?: { state?: string; imageUrl?: string }[] }[] }>(
        `https://thumbnails.roblox.com/v1/games/multiget/thumbnails?universeIds=${ids}&countPerUniverse=10&defaults=false&size=768x432&format=Webp`
      ),
    ]);
    for (const id of stale) {
      const universe = universes.get(id);
      if (!universe) continue;
      const game = info?.data?.find((g) => g.id === universe);
      const vote = votes?.data?.find((v) => v.id === universe);
      const total = vote ? vote.upVotes + vote.downVotes : 0;
      const images = (thumbs?.data?.find((t) => t.universeId === universe)?.thumbnails ?? [])
        // Gambar yang belum selesai diproses Roblox hanya berisi kotak kosong.
        .filter((t) => t.state === "Completed" && t.imageUrl)
        .map((t, i) => ({ id: `${id}-${i}`, url: t.imageUrl!, width: 768, height: 432 }));
      games.set(id, {
        game: {
          images,
          visits: game?.visits ?? null,
          playing: game?.playing ?? null,
          likePercent: total > 0 ? Math.round((vote!.upVotes / total) * 100) : null,
        },
        until: Date.now() + (info && thumbs ? 60_000 : 10_000),
      });
    }
  }
  return new Map(wanted.flatMap((id) => (games.has(id) ? [[id, games.get(id)!.game] as const] : [])));
}
