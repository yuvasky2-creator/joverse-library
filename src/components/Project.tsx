import React, { useState } from "react";
import { ArrowRight } from "lucide-react";
import type { Photo, ProjectCard } from "../../shared/content";
import { imageProps } from "@/lib/data";
import { compact } from "@/lib/format";
import { Link } from "@/lib/router";

/** Foto yang gagal dimuat diganti kisi blok, bukan ikon gambar rusak. */
export const Picture: React.FC<{ photo: Photo | null; alt: string; sizes: string; eager?: boolean; cover?: boolean }> = ({
  photo,
  alt,
  sizes,
  eager,
  cover,
}) => {
  const [failed, setFailed] = useState("");
  if (!photo || failed === photo.url) {
    return (
      <span className="blocks grid h-full min-h-[12rem] w-full place-items-center">
        <span className="rounded bg-ink/75 px-3 py-1.5 text-[0.95rem] text-text">Gambar menyusul</span>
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

export const ProjectTile: React.FC<{
  project: ProjectCard;
  shape: string;
  sizes: string;
  big?: boolean;
  className?: string;
  eager?: boolean;
}> = ({ project: p, shape, sizes, big, className = "", eager }) => (
  <article className={className}>
    <Link href={`/portofolio/${p.slug}`} morph data-tilt className="tilt group block">
      <span className="block">
        <span className={`shot ${eager ? "" : "unveil"} ${shape}`}>
          <Picture photo={p.cover} alt="" sizes={sizes} eager={eager} />
        </span>
        <span className="mt-5 grid grid-cols-[1fr_auto] items-start gap-x-6">
          <span>
            <h3 className={big ? "h2" : "h3"}>{p.title}</h3>
            <span className="mt-2 block text-mid">
              {p.category}
              {!p.released && ", dalam pengerjaan"}
              {Boolean(p.live?.visits) && `, ${compact(p.live!.visits!)} kunjungan`}
            </span>
          </span>
          <span className="grid h-11 w-11 place-items-center rounded border border-line transition-colors group-hover:border-blue group-hover:bg-blue group-hover:text-white">
            <ArrowRight className="h-5 w-5" aria-hidden="true" />
          </span>
          <span className={`mt-3 text-text/80 ${big ? "lead max-w-[56ch]" : "line-clamp-3 max-w-[48ch]"}`}>{p.description}</span>
          <span className="sr-only">Lihat project</span>
        </span>
      </span>
    </Link>
  </article>
);
