import React, { useLayoutEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, Heart, X } from "lucide-react";
import type { PublicAlbum } from "../../shared/content";

export const AlbumViewer: React.FC<{
  album: PublicAlbum;
  onClose: () => void;
  onLike: () => void;
}> = ({ album, onClose, onLike }) => {
  const dialog = useRef<HTMLDialogElement>(null);
  const touchX = useRef<number | null>(null);
  const [index, setIndex] = useState(0);
  const total = album.images.length;
  const image = album.images[index];
  const move = (step: number) => setIndex((i) => (i + step + total) % total);

  // <dialog> bawaan browser mengurus jebakan fokus, Escape, dan pengembalian fokus.
  useLayoutEffect(() => {
    const el = dialog.current;
    el?.showModal();
    return () => el?.close();
  }, []);

  return (
    <dialog
      ref={dialog}
      aria-label={`Album ${album.title}`}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onKeyDown={(e) => {
        if (total < 2) return;
        if (e.key === "ArrowLeft") move(-1);
        if (e.key === "ArrowRight") move(1);
      }}
      className="m-0 h-[100dvh] max-h-none w-screen max-w-none bg-bg text-text"
    >
      <div className="flex h-full flex-col">
        <div className="flex items-center justify-between gap-4 px-5 py-3">
          <div className="min-w-0">
            <h2 className="truncate text-lg tracking-tight">{album.title}</h2>
            <p className="text-sm tabular-nums text-mid">
              Foto {index + 1} dari {total}
            </p>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              aria-pressed={album.liked}
              aria-label={`Suka, ${album.likesCount} orang`}
              onClick={onLike}
              className="btn btn-line !min-h-[2.75rem] !px-4 tabular-nums"
            >
              <Heart className={`h-5 w-5 ${album.liked ? "fill-green text-green" : ""}`} aria-hidden="true" />
              {album.likesCount}
            </button>
            <button type="button" aria-label="Tutup album" onClick={onClose} className="grid h-11 w-11 place-items-center rounded-full hover:bg-white/10">
              <X />
            </button>
          </div>
        </div>

        <div
          className="relative min-h-0 flex-1"
          onTouchStart={(e) => (touchX.current = e.touches.length === 1 ? e.touches[0].clientX : null)}
          onTouchEnd={(e) => {
            if (touchX.current === null || total < 2) return;
            const dx = e.changedTouches[0].clientX - touchX.current;
            if (Math.abs(dx) > 50) move(dx > 0 ? -1 : 1);
          }}
        >
          <img key={image.id} src={image.url} alt={image.caption || `${album.title}, foto ${index + 1}`} className="h-full w-full object-contain" />
          {total > 1 && (
            <>
              <button type="button" aria-label="Foto sebelumnya" onClick={() => move(-1)} className="absolute left-3 top-1/2 grid h-12 w-12 -translate-y-1/2 place-items-center rounded-full bg-bg/80 hover:bg-bg">
                <ChevronLeft />
              </button>
              <button type="button" aria-label="Foto berikutnya" onClick={() => move(1)} className="absolute right-3 top-1/2 grid h-12 w-12 -translate-y-1/2 place-items-center rounded-full bg-bg/80 hover:bg-bg">
                <ChevronRight />
              </button>
            </>
          )}
        </div>

        <div className="max-h-[30dvh] overflow-y-auto px-5 py-4">
          {image.caption && <p className="font-semibold">{image.caption}</p>}
          {album.description && <p className="mt-1 max-w-[75ch] text-[0.95rem] text-mid">{album.description}</p>}
        </div>
      </div>
    </dialog>
  );
};
