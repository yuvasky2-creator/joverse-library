import React, { useState } from "react";
import { Heart } from "lucide-react";
import type { PublicAlbum } from "../../shared/content";
import { errorText, post, useData } from "@/lib/api";
import { AlbumViewer } from "./AlbumViewer";
import { useToast } from "./Toast";

export const useAlbums = () => useData<{ albums: PublicAlbum[] }>("/api/gallery");

export const AlbumGrid: React.FC<{
  albums: PublicAlbum[];
  onChange: (album: PublicAlbum) => void;
}> = ({ albums, onChange }) => {
  const notify = useToast();
  const [openId, setOpenId] = useState<string | null>(null);
  const [liking, setLiking] = useState(false);
  const opened = albums.find((a) => a.id === openId);

  const like = async (album: PublicAlbum) => {
    if (liking) return;
    setLiking(true);
    try {
      const result = await post<{ likesCount: number; liked: boolean }>("/api/gallery", {
        action: "toggle_like",
        albumId: album.id,
      });
      onChange({ ...album, ...result });
    } catch (err) {
      notify(errorText(err), true);
    } finally {
      setLiking(false);
    }
  };

  return (
    <>
      <ul className="grid gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
        {albums.map((album) => (
          <li key={album.id}>
            <button type="button" className="group block w-full text-left" onClick={() => setOpenId(album.id)}>
              <span className="block aspect-[4/3] overflow-hidden rounded-2xl bg-raised">
                <img
                  src={album.images[0]?.url}
                  alt=""
                  loading="lazy"
                  decoding="async"
                  className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-[1.03]"
                />
              </span>
              <span className="mt-4 block font-display text-lg font-semibold leading-snug tracking-tight">{album.title}</span>
              <span className="mt-1 flex flex-wrap items-center gap-x-3 text-sm text-mid">
                <span>{album.category}</span>
                <span>{album.images.length} foto</span>
                {album.likesCount > 0 && (
                  <span className="inline-flex items-center gap-1">
                    <Heart className="h-3.5 w-3.5" aria-hidden="true" />
                    {album.likesCount}
                    <span className="sr-only">suka</span>
                  </span>
                )}
              </span>
            </button>
          </li>
        ))}
      </ul>
      {opened && opened.images.length > 0 && (
        <AlbumViewer key={opened.id} album={opened} onClose={() => setOpenId(null)} onLike={() => like(opened)} />
      )}
    </>
  );
};
