import type { LiveMap, PublicAlbum } from "../../shared/content";
import { useData } from "./api";

export interface Photo {
  id: string;
  url: string;
  title: string;
  category: string;
  caption?: string;
  album?: PublicAlbum;
}

export const useMaps = () => useData<{ maps: LiveMap[] }>("/api/roblox");
export const useAlbums = () => useData<{ albums: PublicAlbum[] }>("/api/gallery");

/** Galeri = foto album dari Portal Staf, lalu screenshot resmi setiap map di Roblox. */
export const toPhotos = (albums: PublicAlbum[], maps: LiveMap[]): Photo[] => [
  ...albums.flatMap((album) =>
    album.images.map((img) => ({
      id: img.id,
      url: img.url,
      title: album.title,
      category: album.category,
      caption: img.caption || album.description,
      album,
    }))
  ),
  ...maps.flatMap((map) =>
    map.images.map((url, i) => ({ id: `${map.id}-${i}`, url, title: map.title, category: map.category }))
  ),
];
