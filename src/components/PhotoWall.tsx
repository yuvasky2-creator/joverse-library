import React, { useLayoutEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, X } from "lucide-react";
import { transition } from "@/lib/motion";
import type { Photo } from "@/lib/photos";

const Viewer: React.FC<{
  photos: Photo[];
  index: number;
  onMove: (index: number) => void;
  onClose: () => void;
  action?: (photo: Photo) => React.ReactNode;
}> = ({ photos, index, onMove, onClose, action }) => {
  const dialog = useRef<HTMLDialogElement>(null);
  const touchX = useRef<number | null>(null);
  const photo = photos[index];
  const step = (by: number) => onMove((index + by + photos.length) % photos.length);

  // <dialog> bawaan browser mengurus jebakan fokus, Escape, dan pengembalian fokus.
  useLayoutEffect(() => {
    const el = dialog.current;
    el?.showModal();
    return () => el?.close();
  }, []);

  return (
    <dialog
      ref={dialog}
      aria-label={photo.title}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onKeyDown={(e) => {
        if (e.key === "ArrowLeft") step(-1);
        if (e.key === "ArrowRight") step(1);
      }}
      className="m-0 h-[100dvh] max-h-none w-screen max-w-none bg-transparent text-text"
    >
      <div className="flex h-full flex-col">
        <div className="flex items-center justify-between gap-4 px-5 py-3 lg:px-8">
          <p className="tabular-nums text-mid" aria-live="polite">
            <span className="sr-only">Foto </span>
            {index + 1} / {photos.length}
          </p>
          <div className="flex items-center gap-2">
            {action?.(photo)}
            <button type="button" aria-label="Tutup foto" onClick={onClose} className="grid h-12 w-12 place-items-center rounded-lg hover:bg-white/10">
              <X />
            </button>
          </div>
        </div>
        <div
          className="relative min-h-0 flex-1 lg:px-24"
          onClick={(e) => e.target === e.currentTarget && onClose()}
          onTouchStart={(e) => (touchX.current = e.touches.length === 1 ? e.touches[0].clientX : null)}
          onTouchEnd={(e) => {
            if (touchX.current === null) return;
            const dx = e.changedTouches[0].clientX - touchX.current;
            if (Math.abs(dx) > 50) step(dx > 0 ? -1 : 1);
          }}
        >
          <div className="flex h-full items-center justify-center" onClick={(e) => e.target === e.currentTarget && onClose()}>
            <img
              src={photo.url}
              alt={photo.caption || photo.title}
              style={{ viewTransitionName: "photo" } as React.CSSProperties}
              className="max-h-full w-full max-w-[1200px] object-contain"
            />
          </div>
          {photos.length > 1 && (
            <>
              <button type="button" aria-label="Foto sebelumnya" onClick={() => step(-1)} className="absolute bottom-0 left-4 grid h-12 w-12 place-items-center rounded-lg bg-bg/80 hover:bg-raised lg:bottom-auto lg:top-1/2 lg:-translate-y-1/2">
                <ChevronLeft />
              </button>
              <button type="button" aria-label="Foto berikutnya" onClick={() => step(1)} className="absolute bottom-0 right-4 grid h-12 w-12 place-items-center rounded-lg bg-bg/80 hover:bg-raised lg:bottom-auto lg:top-1/2 lg:-translate-y-1/2">
                <ChevronRight />
              </button>
            </>
          )}
        </div>
        <div className="px-5 py-5 lg:px-8">
          <h2 className="text-xl tracking-tight">{photo.title}</h2>
          <p className="mt-1 line-clamp-2 max-w-[80ch] text-mid">{photo.caption || photo.category}</p>
        </div>
      </div>
    </dialog>
  );
};

const Tile: React.FC<{ photo: Photo; eager: boolean; onOpen: (el: HTMLImageElement) => void }> = ({ photo, eager, onOpen }) => {
  const image = useRef<HTMLImageElement>(null);
  const [failed, setFailed] = useState(false);
  if (failed) return null;
  return (
    <button type="button" data-photo={photo.id} data-tilt className="tilt unmask group block w-full text-left" onClick={() => onOpen(image.current!)}>
      <span className="tilt-body block rounded-[14px] border border-line bg-surface">
        <img
          ref={image}
          src={photo.url}
          alt={photo.caption || `${photo.title}, ${photo.category}`}
          loading={eager ? "eager" : "lazy"}
          decoding="async"
          onError={() => setFailed(true)}
          className="min-h-[9rem] w-full object-cover"
        />
      </span>
      <span className="mt-3 flex flex-wrap items-baseline justify-between gap-x-4">
        <span className="font-display text-lg font-semibold tracking-tight">{photo.title}</span>
        <span className="text-sm text-mid">{photo.category}</span>
      </span>
    </button>
  );
};

/** Dinding foto dua kolom tak sama lebar. Foto yang diklik membesar dari tempatnya. */
export const PhotoWall: React.FC<{ photos: Photo[]; action?: (photo: Photo) => React.ReactNode }> = ({ photos, action }) => {
  const [open, setOpen] = useState<number | null>(null);
  const wall = useRef<HTMLDivElement>(null);
  const setName = (el: HTMLElement | null | undefined, name: string) => el?.style.setProperty("view-transition-name", name);

  const show = (index: number, el: HTMLImageElement) => {
    setName(el, "photo");
    transition(() => {
      setName(el, "");
      setOpen(index);
    });
  };
  const close = () => {
    const id = open === null ? "" : photos[open]?.id;
    const el = wall.current?.querySelector<HTMLElement>(`[data-photo="${CSS.escape(id ?? "")}"] img`);
    transition(() => {
      setOpen(null);
      setName(el, "photo");
    }).then(() => setName(el, ""));
  };

  // Di HP satu kolom mengikuti urutan; di layar lebar dibagi kiri dan kanan.
  const column = (side: number) =>
    photos.map((photo, i) =>
      i % 2 === side ? (
        <div key={photo.id} style={{ order: i }}>
          <Tile photo={photo} eager={i < 2} onOpen={(el) => show(i, el)} />
        </div>
      ) : null
    );

  return (
    <div ref={wall} className="flex flex-col gap-8 lg:grid lg:grid-cols-[1.35fr_1fr] lg:items-start lg:gap-x-6">
      <div className="contents lg:flex lg:flex-col lg:gap-8">{column(0)}</div>
      <div className="contents lg:flex lg:flex-col lg:gap-8">{column(1)}</div>
      {open !== null && photos[open] && (
        <Viewer photos={photos} index={open} onMove={setOpen} onClose={close} action={action} />
      )}
    </div>
  );
};
