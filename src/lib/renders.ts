import type { MapCategory } from "../../shared/content";
import club from "@/assets/render/club.webp";
import ekspedisi from "@/assets/render/ekspedisi.webp";
import hangout from "@/assets/render/hangout.webp";
import horor from "@/assets/render/horor.webp";
import obby from "@/assets/render/obby.webp";
import obstacle from "@/assets/render/obstacle.webp";

/** Gambar statis dari maket 3D di hero, dipakai sebagai ilustrasi layanan dan cadangan tanpa WebGL. */
export const RENDERS: Record<MapCategory, string> = {
  "Map Ekspedisi": ekspedisi,
  "Map Obstacle": obstacle,
  "Map Obby Tower": obby,
  "Map Hangout": hangout,
  "Map Horor": horor,
  "Map Club": club,
};

export const renderFor = (name: string): string | undefined => RENDERS[name as MapCategory];
