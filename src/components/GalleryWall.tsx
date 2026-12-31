import React, { useSyncExternalStore } from "react";
import type { GalleryCard, ProjectCard } from "../../shared/content";
import { imageProps } from "@/lib/data";
import { Link } from "@/lib/router";
import { Picture } from "./Project";

function useColumns(): number {
  return useSyncExternalStore(
    (fn) => {
      addEventListener("resize", fn);
      return () => removeEventListener("resize", fn);
    },
    () => (innerWidth >= 1100 ? 3 : innerWidth >= 640 ? 2 : 1)
  );
}

const WEIGHTS: Record<number, number[]> = { 1: [1], 2: [1.3, 1], 3: [1.45, 1, 1.15] };

const Tile: React.FC<{ post: GalleryCard; sizes: string; eager: boolean }> = ({ post, sizes, eager }) => (
  <Link href={`/galeri/${post.slug}`} morph data-tilt className="tilt group block">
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
        <span className="absolute bottom-3 right-3 rounded bg-ink/85 px-2.5 py-1 text-[0.9rem] font-semibold text-text">{post.count} foto</span>
      </span>
      <span className="mt-4 block">
        <h3 className="h3">{post.title}</h3>
        <span className="mt-1.5 block text-mid">{post.category}</span>
      </span>
    </span>
  </Link>
);

/** Kolom dengan lebar berbeda. Tiap foto tampil dengan rasio aslinya, masuk ke kolom yang paling pendek. */
export const GalleryWall: React.FC<{ posts: GalleryCard[] }> = ({ posts }) => {
  const count = useColumns();
  const weights = WEIGHTS[count];
  const total = weights.reduce((a, b) => a + b, 0);
  const heights: number[] = weights.map((_, i) => (i === 1 && count > 1 ? 0.22 : 0));
  const columns: { post: GalleryCard; index: number }[][] = weights.map(() => []);
  posts.forEach((post, index) => {
    const at = heights.indexOf(Math.min(...heights));
    columns[at].push({ post, index });
    heights[at] += weights[at] * (post.cover.height / post.cover.width) + 0.3;
  });
  return (
    <div className="grid items-start gap-x-6 lg:gap-x-10" style={{ gridTemplateColumns: weights.map((w) => `minmax(0,${w}fr)`).join(" ") }}>
      {columns.map((column, i) => (
        <div key={i} className={`grid gap-12 lg:gap-16 ${i === 1 && count > 1 ? "pt-24" : ""}`}>
          {column.map(({ post, index }) => (
            <Tile key={post.slug} post={post} eager={index < 2} sizes={`${Math.round((weights[i] / total) * 100)}vw`} />
          ))}
        </div>
      ))}
    </div>
  );
};

/** Galeri yang belum berisi: jujur bahwa masih kosong, sambil menunjukkan project yang memang sudah ada. */
export const GalleryEmpty: React.FC<{ projects: ProjectCard[]; filtered?: boolean }> = ({ projects, filtered }) => {
  const shown = projects.filter((p) => p.cover && p.released).slice(0, 3);
  return (
    <div className="blocks grid gap-10 rounded p-6 sm:p-10 lg:grid-cols-[1fr_1.35fr] lg:items-center lg:p-14">
      <div>
        <h3 className="h2">{filtered ? "Belum ada karya di kategori ini" : "Galeri sedang disiapkan"}</h3>
        <p className="mt-4 max-w-[40ch] text-text/80">
          Karya baru tampil di sini begitu diunggah studio.{shown.length > 0 && " Sambil menunggu, ini screenshot dari map yang sudah rilis."}
        </p>
      </div>
      {shown.length > 0 && (
        <ul className="grid grid-cols-2 gap-3 sm:gap-4">
          {shown.map((p, i) => (
            <li key={p.slug} className={i === 0 ? "col-span-2" : ""}>
              <Link href={`/portofolio/${p.slug}`} morph className="group relative block">
                <span className={`shot ${i === 0 ? "aspect-[2/1]" : "aspect-video"}`}>
                  <Picture photo={p.cover} alt={`Screenshot ${p.title}`} sizes={i === 0 ? "(min-width: 1024px) 50vw, 90vw" : "45vw"} />
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};
