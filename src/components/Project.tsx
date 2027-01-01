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

/** wide: kartu mendatar untuk project utama. Selain itu semua kartu berukuran sama. */
export const ProjectTile: React.FC<{ project: ProjectCard; wide?: boolean; eager?: boolean }> = ({ project: p, wide, eager }) => (
  <Link
    href={`/portofolio/${p.slug}`}
    morph
    className={`panel group grid p-2.5 ${eager ? "" : "rise"} ${wide ? "lg:col-span-3 lg:grid-cols-[1.55fr_1fr]" : "grid-rows-[auto_1fr]"}`}
  >
    <span className={`shot aspect-video ${wide ? "lg:min-h-[22rem]" : ""}`}>
      <Picture photo={p.cover} alt="" category={p.category} sizes={wide ? "(min-width: 1024px) 46rem, 92vw" : "(min-width: 1024px) 25rem, 92vw"} eager={eager} />
    </span>
    <span className={`flex flex-col p-4 ${wide ? "lg:justify-center lg:p-9" : ""}`}>
      <span className="text-[0.9rem] text-mid">
        {p.category}
        {!p.released && ", dalam pengerjaan"}
      </span>
      <h3 className={`mt-1.5 ${wide ? "h2" : "h3"}`}>{p.title}</h3>
      <span className={`mt-2.5 text-mid ${wide ? "line-clamp-4" : "line-clamp-2"}`}>{p.description}</span>
      <span className={`flex items-center justify-between gap-4 pt-5 text-[0.95rem] font-semibold ${wide ? "" : "mt-auto"}`}>
        <span className="inline-flex items-center gap-2 text-sky">
          Lihat project <ArrowRight className="go h-4 w-4" aria-hidden="true" />
        </span>
        {Boolean(p.live?.visits) && <span className="tabular-nums text-mid">{compact(p.live!.visits!)} kunjungan</span>}
      </span>
    </span>
  </Link>
);
