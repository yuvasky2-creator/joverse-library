/**
 * Konten inti situs. Dipakai bersama oleh frontend (src/) dan API (api/),
 * jadi harga dan daftar map bawaan hanya perlu diubah di satu tempat ini.
 */

export const SITE = {
  name: "Joverse Studio",
  url: "https://joversestudio.web.id",
  discord: "https://discord.gg/BrRNSzxTEW",
} as const;

export const MAP_CATEGORIES = [
  "Map Ekspedisi",
  "Map Obstacle",
  "Map Obby Tower",
  "Map Hangout",
  "Map Horor",
  "Map Club",
] as const;
export type MapCategory = (typeof MAP_CATEGORIES)[number];

export const ALBUM_CATEGORIES = [
  "Map Ekspedisi",
  "Map Obstacle",
  "Map Hangout",
  "Lighting Showcase",
  "Realistic Terrain",
] as const;
export type AlbumCategory = (typeof ALBUM_CATEGORIES)[number];

export interface StudioMap {
  id: string;
  placeId: string;
  title: string;
  category: MapCategory;
  description: string;
  status: "published" | "private";
}

/** StudioMap ditambah data langsung dari Roblox. null = Roblox tidak memberi data. */
export interface LiveMap extends StudioMap {
  url: string;
  /** Screenshot asli dari halaman game Roblox. Yang pertama jadi gambar utama. */
  images: string[];
  playing: number | null;
  visits: number | null;
  likePercent: number | null;
}

export interface ServicePrice {
  fullRange: string;
  freeAssetTier?: string;
  premiumAssetTier?: string;
}

export interface Service extends ServicePrice {
  id: string;
  title: string;
  kind: "build" | "polish";
  note: string;
  features: string[];
}

export interface PublicAlbum {
  id: string;
  title: string;
  category: AlbumCategory;
  description: string;
  date: string;
  likesCount: number;
  liked: boolean;
  images: { id: string; url: string; caption?: string }[];
}

export interface PublicReview {
  id: string;
  username: string;
  rating: number;
  comment: string;
  date: string;
  verified: boolean;
}

export const DEFAULT_MAPS: StudioMap[] = [
  {
    id: "pf-nalluka",
    placeId: "130077577067224",
    title: "Nalluka Race - 26 Checkpoint",
    category: "Map Obstacle",
    description:
      "Lintasan balap rintangan kompetitif dengan 26 checkpoint bertingkat, trap berkecepatan tinggi, dan sistem leaderboard.",
    status: "published",
  },
  {
    id: "pf-nerava",
    placeId: "134517367608142",
    title: "Mount Nerava – 30 Checkpoints",
    category: "Map Obstacle",
    description:
      "Rute balap rintangan bertingkat ekstrem dengan 30 checkpoint menantang, elevasi pegunungan tinggi, dan navigasi presisi.",
    status: "published",
  },
  {
    id: "pf-naise",
    placeId: "78435078346136",
    title: "NAISE OBSTACLE",
    category: "Map Obstacle",
    description:
      "Rangkaian arena obstacle interaktif dengan desain visual futuristik, stage bertingkat, dan mekanik parkour.",
    status: "published",
  },
  {
    id: "pf-petanahan",
    placeId: "125277132946497",
    title: "Petanahan Expedition [ BETA ]",
    category: "Map Ekspedisi",
    description:
      "Eksplorasi alam liar pesisir dan tebing berbatu dengan mekanik pendakian realistis dan atmosfer pencahayaan sore hari.",
    status: "published",
  },
  {
    id: "pf-lakeside",
    placeId: "87870146202685",
    title: "Lakeside Hangout",
    category: "Map Hangout",
    description:
      "Pemandangan tepi danau yang tenang dengan dermaga kayu, tata cahaya malam estetik, dan performa yang dioptimalkan.",
    status: "published",
  },
  {
    id: "pf-everdusk",
    placeId: "121211314613539",
    title: "Everdusk Pines - New Hangout",
    category: "Map Hangout",
    description:
      "Tempat bersantai bernuansa senja di tengah pepohonan pinus rindang dengan spot api unggun, musik santai, dan animasi.",
    status: "published",
  },
  {
    id: "pf-naresta",
    placeId: "109721889873488",
    title: "Mount Naresta Wilderness Trail Expedition",
    category: "Map Ekspedisi",
    description:
      "Rute pendakian pegunungan terjal dengan biome hutan pinus, cuaca kabut dinamis, dan sistem stamina survival.",
    status: "private",
  },
];

export const SERVICES: Service[] = [
  {
    id: "srv-hangout",
    title: "Map Hangout",
    kind: "build",
    fullRange: "Rp1.000.000 – Rp5.000.000",
    freeAssetTier: "Rp1.000.000 – Rp2.500.000",
    premiumAssetTier: "Rp2.600.000 – Rp5.000.000",
    note: "Harga menyesuaikan ukuran map, tema, layout, dan kompleksitas lighting.",
    features: [
      "Custom Atmosphere & Lighting PBR",
      "Layout Area Interaktif & Spot Foto",
      "System Duduk, Ragdoll, & UI Musik",
      "Optimasi Mobile & Low-End PC Bebas Lag",
    ],
  },
  {
    id: "srv-ekspedisi",
    title: "Map Ekspedisi",
    kind: "build",
    fullRange: "Rp1.500.000 – Rp5.000.000",
    freeAssetTier: "Rp1.500.000 – Rp2.500.000",
    premiumAssetTier: "Rp2.600.000 – Rp5.000.000",
    note: "Harga menyesuaikan panjang rute, jumlah checkpoint, biome, dan cuaca dinamis.",
    features: [
      "Terrain Voxel Halus & Rute Pendakian Realistis",
      "System Checkpoint & Stamina / Suhu Tubuh",
      "Efek Kabut, Badai & Siklus Siang-Malam",
      "Backpack & Gear Tool System Siap Pakai",
    ],
  },
  {
    id: "srv-obstacle",
    title: "Map Obstacle",
    kind: "build",
    fullRange: "Rp1.000.000 – Rp4.500.000",
    freeAssetTier: "Rp1.000.000 – Rp2.500.000",
    premiumAssetTier: "Rp2.600.000 – Rp4.500.000",
    note: "Harga menyesuaikan jumlah rintangan, mekanik trap, timer leaderboards, dan tema visual.",
    features: [
      "Mekanik Trap Halus & Responsif (0% Glitch)",
      "Leaderboard Kecepatan & Checkpoint Otomatis",
      "Sfx & Vfx Feedback Trap Real-time",
      "Stage Difficulty Scaling (Mudah ke Sulit)",
    ],
  },
  {
    id: "srv-obby",
    title: "Map Obby Tower",
    kind: "build",
    fullRange: "Rp1.500.000 – Rp3.500.000",
    freeAssetTier: "Rp1.500.000 – Rp2.500.000",
    premiumAssetTier: "Rp2.600.000 – Rp3.500.000",
    note: "Harga menyesuaikan tinggi tower (lantai/section), tema per section, dan system modifiers.",
    features: [
      "Vertical Stage Architecture Estetik",
      "System Timer Tower & Mutator Acak",
      "Shop Items (Gravity Coil, Speed, Shield)",
      "Spectator Mode & Victory Podium Celebration",
    ],
  },
  {
    id: "srv-horor",
    title: "Map Horor",
    kind: "build",
    fullRange: "Rp3.500.000 – Rp7.500.000",
    freeAssetTier: "Rp3.500.000 – Rp4.500.000",
    premiumAssetTier: "Rp4.600.000 – Rp6.000.000",
    note: "Harga menyesuaikan jumlah CP, layout, tema, dan system.",
    features: [
      "Desain Atmosfer Horor & Audio Spasial Mencekam",
      "Jumpscare Scripting & Monster AI Pathfinding",
      "Sistem Senter Baterai, Kunci & Puzzle Interaktif",
      "Cutscene Sinematik & Storyline Imersif",
    ],
  },
  {
    id: "srv-club",
    title: "Map Club",
    kind: "build",
    fullRange: "Rp1.500.000 – Rp5.500.000",
    freeAssetTier: "Rp1.500.000 – Rp2.500.000",
    premiumAssetTier: "Rp2.600.000 – Rp5.500.000",
    note: "Harga menyesuaikan jumlah CP, layout, tema, dan system.",
    features: [
      "Stage Lighting Dinamis, Laser & Strobo Beam",
      "DJ Booth Interaktif & Audio Visualizer",
      "VIP Lounge, Bar Area & Custom Dance Emotes",
      "Optimasi Lag-Free untuk Banyak Pemain",
    ],
  },
  {
    id: "srv-detail",
    title: "Detailing Map",
    kind: "polish",
    fullRange: "Rp400.000 – Rp1.000.000",
    note: "Harga menyesuaikan area yang perlu dipoles dan kerapatan props dekorasi.",
    features: [
      "Penataan Props Realistis & Foliage Detailing",
      "Polesan Material Texturing & Roughness Maps",
      "Lighting Remaster (Future Lighting V6)",
      "Soundscape Ambient Audio Tambahan",
    ],
  },
  {
    id: "srv-optimize",
    title: "Optimize Map",
    kind: "polish",
    fullRange: "Rp350.000 – Rp700.000",
    note: "Harga menyesuaikan jumlah parts awal dan target kenaikan FPS yang diinginkan.",
    features: [
      "Part Instancing & StreamingEnabled Setup",
      "Mesh LOD Generation & Collision Simplification",
      "Script Garbage Collection & Network Throttling",
      "Garansi Bebas Crash di HP Ram 2GB-3GB",
    ],
  },
];
