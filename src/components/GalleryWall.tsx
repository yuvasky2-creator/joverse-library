import React, { useSyncExternalStore } from "react";
import type { GalleryCard, ProjectCard } from "../../shared/content";
import { imageProps } from "@/lib/data";
import { galleryLabel } from "@/lib/format";
import { Link } from "@/lib/router";
import { Picture, ProjectTile } from "./Project";

function useColumns(): number {
  return useSyncExternalStore(
    (fn) => {
      addEventListener("resize", fn);
      return () => removeEventListener("resize", fn);
    },
    () => (innerWidth >= 1100 ? 3 : innerWidth >= 640 ? 2 : 1)
  );
}

const Tile: React.FC<{ post: GalleryCard; sizes: string; eager: boolean }> = ({ post, sizes, eager }) => (
  <Link href={`/galeri/${post.slug}`} morph style={{ "--vt": `karya-${post.slug}` } as React.CSSProperties} className="tile rise panel group block p-2.5">
    <span className="block">
      <span className="shot" style={{ aspectRatio: `${post.cover.width} / ${post.cover.height}` }}>
        <Picture photo={post.cover} alt="" sizes={sizes} eager={eager} />
        {post.peek && (
          <img
            {...imageProps(post.peek, sizes)}
            alt=""
            loading="lazy"
            className="absolute inset-0 opacity-0 !transition-opacity !duration-500 group-hover:opacity-100"
          />
        )}
        <span className="absolute bottom-3 right-3 rounded-full bg-ink/85 px-2.5 py-1 text-[0.9rem] font-semibold text-text">{post.count} foto</span>
      </span>
      <span className="block p-4">
        <h3 className="h3">{post.title}</h3>
        <span className="mt-1 block text-mid">{galleryLabel(post.category)}</span>
      </span>
    </span>
  </Link>
);

/** Kolom sama lebar. Tiap foto tampil dengan rasio aslinya, masuk ke kolom yang paling pendek. */
export const GalleryWall: React.FC<{ posts: GalleryCard[] }> = ({ posts }) => {
  const count = useColumns();
  const heights: number[] = Array(count).fill(0);
  const columns: { post: GalleryCard; index: number }[][] = heights.map(() => []);
  posts.forEach((post, index) => {
    const at = heights.indexOf(Math.min(...heights));
    columns[at].push({ post, index });
    heights[at] += post.cover.height / post.cover.width + 0.3;
  });
  return (
    <div className="grid items-start gap-5" style={{ gridTemplateColumns: `repeat(${count}, minmax(0, 1fr))` }}>
      {columns.map((column, i) => (
        <div key={i} className="grid gap-5">
          {column.map(({ post, index }) => (
            <Tile key={post.slug} post={post} eager={index < 2} sizes={`${Math.round(100 / count)}vw`} />
          ))}
        </div>
      ))}
    </div>
  );
};

/** Galeri yang belum berisi: jujur bahwa masih kosong, sambil menunjukkan project yang memang sudah ada. */
export const GalleryEmpty: React.FC<{ projects: ProjectCard[]; filtered?: boolean }> = ({ projects, filtered }) => {
  const shown = projects.filter((p) => p.released).slice(0, 6);
  return (
    <>
      <div className="mb-8">
        <h3 className="h2">{filtered ? "Belum ada karya di kategori ini" : "Foto galeri sedang disiapkan"}</h3>
        {shown.length > 0 && <p className="mt-2 text-mid">Sambil menunggu, lihat map yang sudah rilis.</p>}
      </div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {shown.map((p) => (
          <ProjectTile key={p.slug} project={p} />
        ))}
      </div>
    </>
  );
};
