import { useMemo } from "react";
import type { GalleryCard, Photo, ProjectCard, SiteContent } from "../../shared/content";
import club from "@/assets/render/club.webp";
import ekspedisi from "@/assets/render/ekspedisi.webp";
import hangout from "@/assets/render/hangout.webp";
import horor from "@/assets/render/horor.webp";
import obby from "@/assets/render/obby.webp";
import obstacle from "@/assets/render/obstacle.webp";
import { useData } from "./api";

export interface GalleryPage {
  posts: GalleryCard[];
  more: boolean;
  categories: string[];
}

export const useSite = () => useData<SiteContent>("/api/site");
export const useProjects = () => useData<{ projects: ProjectCard[] }>("/api/portfolio");

/** Project unggulan pilihan Owner. Belum ada yang dipilih: pakai yang sudah rilis, yang punya gambar lebih dulu. */
export function useFeatured(count: number) {
  const { data, error, reload } = useProjects();
  const list = useMemo(() => {
    const all = data?.projects ?? [];
    const chosen = all.filter((p) => p.featured);
    return (chosen.length > 0 ? chosen : all.filter((p) => p.released).sort((a, b) => Number(Boolean(b.cover)) - Number(Boolean(a.cover)))).slice(0, count);
  }, [data, count]);
  return { list, all: data?.projects ?? [], loading: !data && !error, error: data ? "" : error, reload };
}

/** Maket 3D untuk layanan bawaan, dipakai selama Owner belum mengunggah gambar layanan. */
const RENDERS: Record<string, string> = {
  "srv-club": club,
  "srv-ekspedisi": ekspedisi,
  "srv-hangout": hangout,
  "srv-horor": horor,
  "srv-obby": obby,
  "srv-obstacle": obstacle,
};
export const serviceRender = (id: string): string | undefined => RENDERS[id];

/** Maket untuk project yang gambarnya belum ada, dicocokkan dari nama kategorinya. */
export function categoryRender(category: string): string | undefined {
  const name = category.toLowerCase();
  return Object.entries(RENDERS).find(([id]) => name.includes(id.slice(4)))?.[1];
}

export const imageProps = (photo: Photo, sizes: string) => ({
  src: photo.url,
  srcSet: photo.srcSet,
  sizes: photo.srcSet ? sizes : undefined,
  width: photo.width,
  height: photo.height,
  decoding: "async" as const,
});
