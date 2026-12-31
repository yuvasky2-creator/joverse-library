/** Tipe dan konstanta yang dipakai bersama oleh tampilan (src/) dan server (api/). */

export const STUDIO = "Joverse Studio";
export const SITE_URL = "https://joversestudio.web.id";

export const GALLERY_CATEGORIES = ["Map Building", "Environment", "3D Modeling", "Game Assets", "Other Works"] as const;
export const MAX_PHOTOS = 20;

export interface Photo {
  id: string;
  url: string;
  /** Ukuran lain untuk layar kecil, format atribut srcset. */
  srcSet?: string;
  width: number;
  height: number;
  caption?: string;
}

export interface Fact {
  label: string;
  value: string;
}

export interface GalleryCard {
  slug: string;
  title: string;
  category: string;
  description: string;
  date: string;
  cover: Photo;
  /** Foto kedua, tampil saat kartu disorot. */
  peek: Photo | null;
  count: number;
}

export interface GalleryPost extends Omit<GalleryCard, "peek"> {
  tags: string[];
  facts: Fact[];
  photos: Photo[];
  likes: number;
  liked: boolean;
  published: boolean;
}

export interface LiveStats {
  visits: number | null;
  playing: number | null;
  likePercent: number | null;
}

export interface ProjectCard {
  slug: string;
  title: string;
  category: string;
  description: string;
  /** Status pengerjaan, bukan status tayang di website. */
  released: boolean;
  featured: boolean;
  cover: Photo | null;
  link: string;
  /** Angka langsung dari Roblox. null = bukan game Roblox atau belum rilis. */
  live: LiveStats | null;
}

export interface Project extends ProjectCard {
  development: string;
  facts: Fact[];
  photos: Photo[];
  published: boolean;
  next: { slug: string; title: string } | null;
}

export interface ServicePackage {
  name: string;
  min: number;
  max: number;
  note: string;
}

export interface Service {
  id: string;
  title: string;
  category: string;
  description: string;
  /** range = dari-sampai, fixed = satu harga, custom = dibahas saat brief. */
  priceKind: "range" | "fixed" | "custom";
  priceMin: number;
  priceMax: number;
  packages: ServicePackage[];
  features: string[];
  delivery: string;
  note: string;
  label: string;
  featured: boolean;
  thumbnail: Photo | null;
}

export interface Settings {
  heroTitle: string;
  heroText: string;
  introTitle: string;
  introText: string;
  discord: string;
  email: string;
  whatsapp: string;
  socials: Fact[];
  footerText: string;
}

export interface SiteContent {
  settings: Settings;
  /** Nama kategori layanan sesuai urutan tampil. */
  categories: string[];
  services: Service[];
}

export interface PublicReview {
  id: string;
  username: string;
  rating: number;
  comment: string;
  date: string;
  verified: boolean;
}

/* ---------- Admin Panel ---------- */

export interface AdminPost {
  id: string;
  slug: string;
  title: string;
  category: string;
  description: string;
  tags: string[];
  facts: Fact[];
  published: boolean;
  coverId: string;
  photos: Photo[];
  createdAt: string;
}

export interface AdminProject {
  id: string;
  slug: string;
  title: string;
  category: string;
  description: string;
  development: string;
  facts: Fact[];
  link: string;
  released: boolean;
  featured: boolean;
  published: boolean;
  coverId: string | null;
  photos: Photo[];
}

export interface AdminService extends Service {
  categoryId: number;
  active: boolean;
}

export interface AdminCategory {
  id: number;
  name: string;
}

export interface Activity {
  id: number;
  action: string;
  at: string;
}

export interface AdminData {
  posts: AdminPost[];
  projects: AdminProject[];
  services: AdminService[];
  categories: AdminCategory[];
  settings: Settings;
  activity: Activity[];
  uploads: number;
  storageReady: boolean;
  legacy: boolean;
}
