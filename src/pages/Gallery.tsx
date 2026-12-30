import React, { useState } from "react";
import { ALBUM_CATEGORIES } from "../../shared/content";
import { AlbumGrid, useAlbums } from "@/components/Albums";
import { Filter } from "@/components/Filter";
import { LoadError, PageHead } from "@/components/Layout";
import { MapSkeleton } from "@/components/MapCard";
import { Link, usePageMeta } from "@/lib/router";

export const Gallery: React.FC = () => {
  usePageMeta(
    "Galeri Build Map Roblox | Joverse Studio",
    "Kumpulan screenshot build, lighting, dan terrain map Roblox karya Joverse Studio."
  );
  const { data, error, reload, setData } = useAlbums();
  const [category, setCategory] = useState("");
  const albums = data?.albums ?? [];
  const shown = albums.filter((a) => !category || a.category === category);

  return (
    <>
      <PageHead title="Galeri">Screenshot build, lighting, dan terrain dari map yang kami kerjakan.</PageHead>
      <div className="wrap pb-24">
        <Filter options={ALBUM_CATEGORIES.filter((c) => albums.some((a) => a.category === c))} value={category} onChange={setCategory} />
        {error && !data ? (
          <LoadError message={error} onRetry={reload} />
        ) : !data ? (
          <div className="grid gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3].map((n) => (
              <MapSkeleton key={n} />
            ))}
          </div>
        ) : albums.length === 0 ? (
          <div className="border-t border-line pt-8">
            <p className="text-lg text-mid">Belum ada album di galeri. Sementara itu, map yang sudah rilis bisa dilihat di portofolio.</p>
            <Link href="/portofolio" className="btn btn-line mt-6">
              Lihat portofolio
            </Link>
          </div>
        ) : (
          <AlbumGrid albums={shown} onChange={(next) => setData({ albums: albums.map((a) => (a.id === next.id ? next : a)) })} />
        )}
      </div>
    </>
  );
};
