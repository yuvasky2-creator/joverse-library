import React, { useLayoutEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, X, ZoomIn, ZoomOut } from "lucide-react";
import type { Photo } from "../../shared/content";
import { imageProps } from "@/lib/data";
import { transition } from "@/lib/motion";

const Viewer: React.FC<{ photos: Photo[]; title: string; index: number; onMove: (index: number) => void; onClose: () => void }> = ({
  photos,
  title,
  index,
  onMove,
  onClose,
}) => {
  const dialog = useRef<HTMLDialogElement>(null);
  const touchX = useRef<number | null>(null);
  const [zoom, setZoom] = useState(false);
  const photo = photos[index];
  const step = (by: number) => {
    setZoom(false);
    onMove((index + by + photos.length) % photos.length);
  };

  // <dialog> bawaan browser mengurus jebakan fokus, Escape, dan pengembalian fokus.
  useLayoutEffect(() => {
    const el = dialog.current;
    el?.showModal();
    return () => el?.close();
  }, []);

  const square = "grid h-12 w-12 place-items-center rounded-full";
  return (
    <dialog
      ref={dialog}
      aria-label={`Foto ${title}`}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onKeyDown={(e) => {
        if (e.key === "ArrowLeft") step(-1);
        if (e.key === "ArrowRight") step(1);
      }}
      className="m-0 h-[100dvh] max-h-none w-screen max-w-none bg-[#050506] text-text"
    >
      <div className="flex h-full flex-col">
        <div className="flex items-center justify-between gap-4 px-4 py-2.5 lg:px-6">
          <p className="tabular-nums text-mid" aria-live="polite">
            <span className="sr-only">Foto </span>
            {index + 1} / {photos.length}
          </p>
          <div className="flex gap-1">
            <button type="button" aria-label={zoom ? "Perkecil" : "Perbesar"} onClick={() => setZoom(!zoom)} className={`${square} hover:bg-white/10`}>
              {zoom ? <ZoomOut /> : <ZoomIn />}
            </button>
            <button type="button" aria-label="Tutup foto" onClick={onClose} className={`${square} hover:bg-white/10`}>
              <X />
            </button>
          </div>
        </div>
        <div className="relative min-h-0 flex-1">
          <div
            className={`flex h-full lg:px-24 ${zoom ? "overflow-auto" : "items-center justify-center"}`}
            onClick={(e) => e.target === e.currentTarget && onClose()}
            onTouchStart={(e) => (touchX.current = !zoom && e.touches.length === 1 ? e.touches[0].clientX : null)}
            onTouchEnd={(e) => {
              if (touchX.current === null) return;
              const dx = e.changedTouches[0].clientX - touchX.current;
              if (Math.abs(dx) > 50) step(dx > 0 ? -1 : 1);
            }}
          >
            <img
              key={photo.id}
              {...imageProps(photo, zoom ? "200vw" : "100vw")}
              alt={photo.caption || `${title}, foto ${index + 1}`}
              onDoubleClick={() => setZoom(!zoom)}
              style={{ viewTransitionName: "photo" } as React.CSSProperties}
              className={zoom ? "m-auto h-auto w-[200vw] max-w-none lg:w-[150vw]" : "h-auto max-h-full w-auto max-w-full object-contain"}
            />
          </div>
          {photos.length > 1 && (
            <>
              <button type="button" aria-label="Foto sebelumnya" onClick={() => step(-1)} className={`${square} absolute bottom-3 left-4 bg-ink/85 hover:bg-raised lg:bottom-auto lg:top-1/2 lg:-translate-y-1/2`}>
                <ChevronLeft />
              </button>
              <button type="button" aria-label="Foto berikutnya" onClick={() => step(1)} className={`${square} absolute bottom-3 right-4 bg-ink/85 hover:bg-raised lg:bottom-auto lg:top-1/2 lg:-translate-y-1/2`}>
                <ChevronRight />
              </button>
            </>
          )}
        </div>
        <p className="min-h-[3.5rem] px-4 py-3.5 text-center lg:px-6">{photo.caption}</p>
      </div>
    </dialog>
  );
};

/** Bagi foto menjadi baris 1, 2, 1, 3 supaya iramanya tidak seragam. */
function toRows(photos: Photo[]): Photo[][] {
  const pattern = [1, 2, 1, 3, 2];
  const rows: Photo[][] = [];
  let at = 0;
  for (let i = 0; at < photos.length; i++) {
    const left = photos.length - at;
    let take = Math.min(pattern[i % pattern.length], left);
    // Foto tegak sendirian akan terlalu tinggi, jadi dipasangkan.
    // Foto kecil, misalnya dari Roblox, akan buram kalau dibentang selebar halaman.
    if (take === 1 && left > 1 && (photos[at].height >= photos[at].width || photos[at].width < 1000)) take = 2;
    rows.push(photos.slice(at, at + take));
    at += take;
  }
  return rows;
}

/** Semua foto tanpa dipotong. Dalam satu baris, tingginya sama dan lebarnya mengikuti rasio asli. */
export const PhotoStory: React.FC<{ photos: Photo[]; title: string }> = ({ photos, title }) => {
  const [open, setOpen] = useState<number | null>(null);
  const root = useRef<HTMLDivElement>(null);
  const image = (index: number) => root.current?.querySelector<HTMLElement>(`[data-photo="${index}"] img`);

  const show = (index: number) => {
    const el = image(index);
    el?.style.setProperty("view-transition-name", "photo");
    transition(() => {
      el?.style.removeProperty("view-transition-name");
      setOpen(index);
    });
  };
  const close = () => {
    const el = open === null ? null : image(open);
    transition(() => {
      setOpen(null);
      el?.style.setProperty("view-transition-name", "photo");
    }).then(() => el?.style.removeProperty("view-transition-name"));
  };

  let index = -1;
  return (
    <div ref={root} className="grid gap-4">
      {toRows(photos).map((row) => (
        <div key={row[0].id} className="flex flex-col gap-4 sm:flex-row">
          {row.map((photo) => {
            const at = ++index;
            const ratio = photo.width / photo.height;
            // Foto tegak yang berdiri sendiri dibatasi supaya tetap muat di layar.
            const alone = row.length === 1 && (ratio < 1.2 || photo.width < 1000);
            return (
              <figure key={photo.id} className={`rise min-w-0 ${alone ? `w-full ${ratio < 1.2 ? "max-w-2xl" : "lg:max-w-[calc((100%-3rem)*0.5745)]"}` : ""}`} style={{ flex: alone ? undefined : `${ratio} 1 0%` }}>
                <button type="button" data-photo={at} onClick={() => show(at)} aria-label={`Buka foto ${at + 1}${photo.caption ? `: ${photo.caption}` : ""}`} className="group block w-full cursor-zoom-in">
                  <span className="shot" style={{ aspectRatio: `${ratio}` }}>
                    <img
                      {...imageProps(photo, row.length === 1 ? "100vw" : `(min-width: 640px) ${Math.round(100 / row.length)}vw, 100vw`)}
                      alt={photo.caption || `${title}, foto ${at + 1}`}
                      loading={at === 0 ? "eager" : "lazy"}
                    />
                  </span>
                </button>
                {photo.caption && <figcaption className="mt-2.5 text-[0.95rem] text-mid">{photo.caption}</figcaption>}
              </figure>
            );
          })}
        </div>
      ))}
      {open !== null && photos[open] && <Viewer photos={photos} title={title} index={open} onMove={setOpen} onClose={close} />}
    </div>
  );
};
