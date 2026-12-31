/**
 * Isi awal database: project, layanan, dan teks yang sudah ada di website sebelum
 * Admin Panel dibuat. Hanya dipakai sekali saat database baru dibuat, dan sebagai
 * tampilan sementara selama database belum dihubungkan.
 */
import type { Service, Settings } from "../shared/content.js";

export interface SeedProject {
  slug: string;
  placeId: string;
  title: string;
  category: string;
  description: string;
  released: boolean;
}

export const SEED_PROJECTS: SeedProject[] = [
  {"slug": "nalluka", "placeId": "130077577067224", "title": "Nalluka Race - 26 Checkpoint", "category": "Map Obstacle", "description": "Lintasan balap rintangan kompetitif dengan 26 checkpoint bertingkat, trap berkecepatan tinggi, dan sistem leaderboard.", "released": true},
  {"slug": "nerava", "placeId": "134517367608142", "title": "Mount Nerava – 30 Checkpoints", "category": "Map Obstacle", "description": "Rute balap rintangan bertingkat ekstrem dengan 30 checkpoint menantang, elevasi pegunungan tinggi, dan navigasi presisi.", "released": true},
  {"slug": "naise", "placeId": "78435078346136", "title": "NAISE OBSTACLE", "category": "Map Obstacle", "description": "Rangkaian arena obstacle interaktif dengan desain visual futuristik, stage bertingkat, dan mekanik parkour.", "released": true},
  {"slug": "petanahan", "placeId": "125277132946497", "title": "Petanahan Expedition [ BETA ]", "category": "Map Ekspedisi", "description": "Eksplorasi alam liar pesisir dan tebing berbatu dengan mekanik pendakian realistis dan atmosfer pencahayaan sore hari.", "released": true},
  {"slug": "lakeside", "placeId": "87870146202685", "title": "Lakeside Hangout", "category": "Map Hangout", "description": "Pemandangan tepi danau yang tenang dengan dermaga kayu, tata cahaya malam estetik, dan performa yang dioptimalkan.", "released": true},
  {"slug": "everdusk", "placeId": "121211314613539", "title": "Everdusk Pines - New Hangout", "category": "Map Hangout", "description": "Tempat bersantai bernuansa senja di tengah pepohonan pinus rindang dengan spot api unggun, musik santai, dan animasi.", "released": true},
  {"slug": "naresta", "placeId": "109721889873488", "title": "Mount Naresta Wilderness Trail Expedition", "category": "Map Ekspedisi", "description": "Rute pendakian pegunungan terjal dengan biome hutan pinus, cuaca kabut dinamis, dan sistem stamina survival.", "released": false},
];

export const SEED_CATEGORIES = ["Pembuatan map", "Layanan tambahan"];

const service = (
  id: string,
  title: string,
  category: string,
  description: string,
  range: [number, number],
  tiers: [number, number, number, number] | null,
  features: string[]
): Service => ({
  id,
  title,
  category,
  description,
  priceKind: "range",
  priceMin: range[0],
  priceMax: range[1],
  packages: tiers
    ? [
        { name: "Free asset", min: tiers[0], max: tiers[1], note: "Memakai aset gratis yang tersedia." },
        { name: "Premium custom", min: tiers[2], max: tiers[3], note: "Aset dibuat khusus untuk map kamu." },
      ]
    : [],
  features,
  delivery: "",
  note: "",
  label: "",
  featured: false,
  thumbnail: null,
});

export const SEED_SERVICES: Service[] = [
  service("srv-hangout", "Map Hangout", "Pembuatan map", "Harga menyesuaikan ukuran map, tema, layout, dan kompleksitas lighting.", [1000000, 5000000], [1000000, 2500000, 2600000, 5000000], [
    "Custom Atmosphere & Lighting PBR",
    "Layout Area Interaktif & Spot Foto",
    "System Duduk, Ragdoll, & UI Musik",
    "Optimasi Mobile & Low-End PC Bebas Lag",
  ]),
  service("srv-ekspedisi", "Map Ekspedisi", "Pembuatan map", "Harga menyesuaikan panjang rute, jumlah checkpoint, biome, dan cuaca dinamis.", [1500000, 5000000], [1500000, 2500000, 2600000, 5000000], [
    "Terrain Voxel Halus & Rute Pendakian Realistis",
    "System Checkpoint & Stamina / Suhu Tubuh",
    "Efek Kabut, Badai & Siklus Siang-Malam",
    "Backpack & Gear Tool System Siap Pakai",
  ]),
  service("srv-obstacle", "Map Obstacle", "Pembuatan map", "Harga menyesuaikan jumlah rintangan, mekanik trap, timer leaderboards, dan tema visual.", [1000000, 4500000], [1000000, 2500000, 2600000, 4500000], [
    "Mekanik Trap Halus & Responsif (0% Glitch)",
    "Leaderboard Kecepatan & Checkpoint Otomatis",
    "Sfx & Vfx Feedback Trap Real-time",
    "Stage Difficulty Scaling (Mudah ke Sulit)",
  ]),
  service("srv-obby", "Map Obby Tower", "Pembuatan map", "Harga menyesuaikan tinggi tower (lantai/section), tema per section, dan system modifiers.", [1500000, 3500000], [1500000, 2500000, 2600000, 3500000], [
    "Vertical Stage Architecture Estetik",
    "System Timer Tower & Mutator Acak",
    "Shop Items (Gravity Coil, Speed, Shield)",
    "Spectator Mode & Victory Podium Celebration",
  ]),
  service("srv-horor", "Map Horor", "Pembuatan map", "Harga menyesuaikan jumlah CP, layout, tema, dan system.", [3500000, 7500000], [3500000, 4500000, 4600000, 6000000], [
    "Desain Atmosfer Horor & Audio Spasial Mencekam",
    "Jumpscare Scripting & Monster AI Pathfinding",
    "Sistem Senter Baterai, Kunci & Puzzle Interaktif",
    "Cutscene Sinematik & Storyline Imersif",
  ]),
  service("srv-club", "Map Club", "Pembuatan map", "Harga menyesuaikan jumlah CP, layout, tema, dan system.", [1500000, 5500000], [1500000, 2500000, 2600000, 5500000], [
    "Stage Lighting Dinamis, Laser & Strobo Beam",
    "DJ Booth Interaktif & Audio Visualizer",
    "VIP Lounge, Bar Area & Custom Dance Emotes",
    "Optimasi Lag-Free untuk Banyak Pemain",
  ]),
  service("srv-detail", "Detailing Map", "Layanan tambahan", "Harga menyesuaikan area yang perlu dipoles dan kerapatan props dekorasi.", [400000, 1000000], null, [
    "Penataan Props Realistis & Foliage Detailing",
    "Polesan Material Texturing & Roughness Maps",
    "Lighting Remaster (Future Lighting V6)",
    "Soundscape Ambient Audio Tambahan",
  ]),
  service("srv-optimize", "Optimize Map", "Layanan tambahan", "Harga menyesuaikan jumlah parts awal dan target kenaikan FPS yang diinginkan.", [350000, 700000], null, [
    "Part Instancing & StreamingEnabled Setup",
    "Mesh LOD Generation & Collision Simplification",
    "Script Garbage Collection & Network Throttling",
    "Garansi Bebas Crash di HP Ram 2GB-3GB",
  ]),
];

export const SEED_SETTINGS: Settings = {
  heroTitle: "Map Roblox, dibangun blok demi blok.",
  heroText: "Joverse Studio merancang map ekspedisi, hangout, horor, sampai club, dari terrain sampai sistemnya.",
  introTitle: "Dari terrain kosong sampai siap dimainkan.",
  introText:
    "Joverse Studio adalah studio pembuatan map dan aset Roblox. Kami mengerjakan map dari terrain kosong sampai siap dimainkan, dan memoles map yang sudah ada.",
  discord: "https://discord.gg/BrRNSzxTEW",
  email: "",
  whatsapp: "",
  socials: [],
  footerText: "Studio pembuatan, detailing, dan optimasi map Roblox.",
};
