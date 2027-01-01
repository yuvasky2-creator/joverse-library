import React, { useState } from "react";
import { ArrowRight } from "lucide-react";
import type { Photo, ProjectCard } from "../../shared/content";
import { categoryRender, imageProps } from "@/lib/data";
import { compact } from "@/lib/format";
import { Link } from "@/lib/router";

/** Foto yang gagal dimuat diganti maket jenis map-nya, bukan ikon gambar rusak. */
export const Picture: React.FC<{ photo: Photo | null; alt: string; sizes: string; eager?: boolean; cover?: boolean; category?: string }> = ({
  photo,
  alt,
  sizes,
  eager,
  cover,
  category = "",
}) => {
  const [failed, setFailed] = useState("");
  if (!photo || failed === photo.url) {
    const render = categoryRender(category);
    return (
      <span className="stage relative grid h-full min-h-[11rem] w-full place-items-center">
        {render ? (
          <img src={render} alt="" loading="lazy" className="absolute inset-0 !object-contain p-3" />
        ) : (
          <span className="text-mid">Gambar menyusul</span>
        )}
      </span>
    );
  }
  return (
    <img
      {...imageProps(photo, sizes)}
      alt={alt}
      loading={eager ? "eager" : "lazy"}
      fetchPriority={eager ? "high" : undefined}
      onError={() => setFailed(photo.url)}
      style={cover ? ({ viewTransitionName: "cover" } as React.CSSProperties) : undefined}
    />
  );
};

/** Semua kartu project berukuran sama. */
export const ProjectTile: React.FC<{ project: ProjectCard; eager?: boolean }> = ({ project: p, eager }) => (
  <Link href={`/portofolio/${p.slug}`} morph style={{ "--vt": `kartu-${p.slug}` } as React.CSSProperties} className={`tile panel group grid min-w-0 grid-rows-[auto_1fr] p-2 ${eager ? "enter" : "rise"}`}>
    <span className="shot aspect-video">
      <Picture photo={p.cover} alt="" category={p.category} sizes="(min-width: 1280px) 22rem, (min-width: 640px) 50vw, 92vw" eager={eager} />
    </span>
    <span className="flex flex-col px-3 pb-3 pt-4">
      <span className="text-[0.85rem] text-mid">
        {p.category}
        {!p.released && ", dalam pengerjaan"}
      </span>
      <h3 className="h3 mt-1">{p.title}</h3>
      <span className="mt-2 line-clamp-2 text-[0.95rem] leading-normal text-mid">{p.description}</span>
      <span className="mt-auto flex items-center justify-between gap-4 pt-4 text-[0.9rem] font-semibold">
        <span className="inline-flex items-center gap-2 text-sky">
          Lihat project <ArrowRight className="go h-4 w-4" aria-hidden="true" />
        </span>
        {Boolean(p.live?.visits) && <span className="whitespace-nowrap tabular-nums text-mid">{compact(p.live!.visits!)} kunjungan</span>}
      </span>
    </span>
  </Link>
);
