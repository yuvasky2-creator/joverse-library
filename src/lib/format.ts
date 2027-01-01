import type { Service } from "../../shared/content";

export const compact = (n: number) =>
  new Intl.NumberFormat("id-ID", { notation: "compact", maximumFractionDigits: 1 }).format(n);

export const rupiah = (n: number) => `Rp${new Intl.NumberFormat("id-ID").format(n)}`;

export const span = (min: number, max: number) => (max > min ? `${rupiah(min)} – ${rupiah(max)}` : rupiah(min));

export const priceText = (s: Pick<Service, "priceKind" | "priceMin" | "priceMax">) =>
  s.priceKind === "custom" ? "Sesuai brief" : span(s.priceMin, s.priceMax);

/** Nama kategori galeri untuk pengunjung. Nilai di database tetap memakai nama aslinya. */
const GALLERY_LABELS: Record<string, string> = {
  "Map Building": "Map",
  Environment: "Lingkungan",
  "3D Modeling": "Model 3D",
  "Game Assets": "Aset game",
  "Other Works": "Lainnya",
};
export const galleryLabel = (category: string) => GALLERY_LABELS[category] ?? category;
