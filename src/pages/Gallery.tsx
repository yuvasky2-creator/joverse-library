import React, { useState } from "react";
import { Heart } from "lucide-react";
import { ALBUM_CATEGORIES, MAP_CATEGORIES } from "../../shared/content";
import type { PublicAlbum } from "../../shared/content";
import { Filter } from "@/components/Filter";
import { LoadError, PageHead } from "@/components/Layout";
import { PhotoWall } from "@/components/PhotoWall";
import { useToast } from "@/components/Toast";
import { errorText, post } from "@/lib/api";
import { transition } from "@/lib/motion";
import { toPhotos, useAlbums, useMaps } from "@/lib/photos";
import type { Photo } from "@/lib/photos";
import { usePageMeta } from "@/lib/router";

const CATEGORIES = [...new Set<string>([...MAP_CATEGORIES, ...ALBUM_CATEGORIES])];

export const Gallery: React.FC = () => {
  usePageMeta(
    "Galeri Map Roblox | Joverse Studio",
    "Kumpulan screenshot build, lighting, dan terrain map Roblox karya Joverse Studio."
  );
  const notify = useToast();
  const maps = useMaps();
  const albums = useAlbums();
  const [category, setCategory] = useState("");
  const [busy, setBusy] = useState(false);

  const list = albums.data?.albums ?? [];
  const photos = toPhotos(list, maps.data?.maps ?? []);
  const loading = !(maps.data || maps.error) || !(albums.data || albums.error);

  const like = async (album: PublicAlbum) => {
    setBusy(true);
    try {
      const result = await post<{ likesCount: number; liked: boolean }>("/api/gallery", { action: "toggle_like", albumId: album.id });
      albums.setData({ albums: list.map((a) => (a.id === album.id ? { ...a, ...result } : a)) });
    } catch (err) {
      notify(errorText(err), true);
    } finally {
      setBusy(false);
    }
  };
  const likeButton = ({ album }: Photo) =>
    album && (
      <button
        type="button"
        disabled={busy}
        aria-pressed={album.liked}
        aria-label={`Suka album ${album.title}, ${album.likesCount} orang`}
        onClick={() => like(album)}
        className="flex h-12 items-center gap-2 px-4 font-bold tabular-nums hover:bg-white/10"
      >
        <Heart className={`h-5 w-5 ${album.liked ? "fill-green text-green" : ""}`} aria-hidden="true" />
        {album.likesCount}
      </button>
    );

  return (
    <>
      <PageHead title="Galeri">Gambar dari map yang kami kerjakan. Klik untuk melihat lebih besar.</PageHead>
      <div className="wrap pb-32">
        <Filter
          options={CATEGORIES.filter((c) => photos.some((p) => p.category === c))}
          value={category}
          onChange={(c) => transition(() => setCategory(c))}
        />
        {photos.length > 0 ? (
          <PhotoWall key={category} photos={photos.filter((p) => !category || p.category === category)} action={likeButton} />
        ) : loading ? (
          <div aria-hidden="true" className="grid animate-pulse gap-10 lg:grid-cols-[1.45fr_1fr]">
            <div className="aspect-video bg-surface" />
            <div className="aspect-video bg-surface lg:mt-40" />
          </div>
        ) : (
          <LoadError
            message={maps.error || albums.error || "Belum ada gambar di galeri."}
            onRetry={() => {
              maps.reload();
              albums.reload();
            }}
          />
        )}
      </div>
    </>
  );
};
