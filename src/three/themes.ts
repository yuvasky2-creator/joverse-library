import type { MapCategory } from "../../shared/content";

/** Semua ukuran memakai satuan satu blok. Papan berbentuk lingkaran dengan pusat (0, 0). */
export const GRID = 34;
export const RADIUS = 16.2;

export type PropKind = "pine" | "dead" | "box" | "roof" | "light" | "beacon" | "beam";

export interface Prop {
  kind: PropKind;
  /** x, tinggi dari permukaan tanah, z */
  at: [number, number, number];
  size?: [number, number, number];
  turn?: number;
  tilt?: number;
  color?: string;
}

export interface Theme {
  /** Tinggi kolom tanah dalam blok. */
  height: (x: number, z: number) => number;
  /** Kecerahan logam 0 (grafit) sampai 1 (perak terang). */
  shade: (x: number, z: number, h: number) => number;
  water?: number;
  props: Prop[];
  light: string;
}

const GREEN = "#4ade80";
const WHITE = "#f4f4f5";
const CYAN = "#00d4ff";
const PURPLE = "#7b61ff";
const RED = "#f87171";

/** Acak yang selalu sama supaya bentuk map konsisten di setiap kunjungan. */
const rand = (x: number, z: number) => {
  const s = Math.sin(x * 127.1 + z * 311.7) * 43758.5453;
  return s - Math.floor(s);
};
const wave = (x: number, z: number) =>
  Math.sin(x * 0.42 + 1.3) * Math.cos(z * 0.36) + 0.5 * Math.sin(x * 0.9 + z * 0.7);
const bump = (x: number, z: number, cx: number, cz: number, r: number) =>
  Math.exp(-((x - cx) ** 2 + (z - cz) ** 2) / (r * r));

/** Sebar benda di papan, hanya di titik yang lolos syarat. */
function scatter(count: number, seed: number, ok: (x: number, z: number) => boolean, make: (x: number, z: number, r: number) => Prop): Prop[] {
  const out: Prop[] = [];
  for (let i = 0; out.length < count && i < count * 14; i++) {
    const a = rand(i, seed) * Math.PI * 2;
    const d = Math.sqrt(rand(i, seed + 7)) * (RADIUS - 1.6);
    const x = Math.round(Math.cos(a) * d);
    const z = Math.round(Math.sin(a) * d);
    if (ok(x, z) && !out.some((p) => Math.hypot(p.at[0] - x, p.at[2] - z) < 1.3)) {
      out.push(make(x, z, rand(i, seed + 13)));
    }
  }
  return out;
}

const pine = (x: number, z: number, r: number): Prop => {
  const s = 0.8 + r * 0.75;
  return { kind: "pine", at: [x, 0, z], size: [s, s * (1 + r * 0.25), s], turn: r * 6 };
};

const house = (x: number, z: number, w: number, h: number, d: number, lit: string): Prop[] => [
  { kind: "box", at: [x, 0, z], size: [w, h, d], color: "#3a3a42" },
  { kind: "roof", at: [x, h, z], size: [w * 1.22, h * 0.62, d * 1.22], color: "#c9c9d1" },
  { kind: "light", at: [x - w * 0.22, h * 0.45, z + d / 2], size: [w * 0.18, h * 0.24, 0.12], color: lit },
  { kind: "light", at: [x + w * 0.22, h * 0.45, z + d / 2], size: [w * 0.18, h * 0.24, 0.12], color: lit },
];

const beacon = (x: number, z: number): Prop => ({ kind: "beacon", at: [x, 0, z], color: GREEN });

/* Ekspedisi: jalur melingkar menuju puncak bersalju. */
const peak = (x: number, z: number) =>
  12.5 * bump(x, z, 1, -3, 5.4) + 6.5 * bump(x, z, -7, -5, 4.2) + 5 * bump(x, z, 9, -4, 3.8) + wave(x, z) * 0.7 + 1.6;
const trail: [number, number][] = [[-5, 11], [2, 8.5], [8, 5], [7, 0], [3, 2], [-2, 1], [-2, -2], [1, -3]];
const nearTrail = (x: number, z: number) => {
  let best = Infinity;
  for (let i = 1; i < trail.length; i++) {
    const [ax, az] = trail[i - 1];
    const [bx, bz] = trail[i];
    const t = Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (z - az) * (bz - az)) / ((bx - ax) ** 2 + (bz - az) ** 2)));
    best = Math.min(best, Math.hypot(x - ax - t * (bx - ax), z - az - t * (bz - az)));
  }
  return best;
};

/* Obstacle: lintasan zigzag yang naik turun, terputus oleh celah lompatan. */
const lane = (x: number) => Math.sin(x * 0.42) * 7;
const onLane = (x: number, z: number) => Math.abs(z - lane(x)) < 1.7 + Math.abs(Math.cos(x * 0.42)) * 1.6;
const laneHeight = (x: number) => 3 + (Math.floor((x + 17) / 3) % 4) * 1.5;

/* Obby tower: tangga spiral mengelilingi inti menara. */
const spiral = (x: number, z: number) => {
  const d = Math.hypot(x, z);
  if (d < 1.8) return 17;
  if (d > 7.4) return -1;
  const turn = (Math.atan2(z, x) + Math.PI) / (Math.PI * 2);
  if (d < 4.6) return 8.5 + Math.floor(turn * 9) * 0.9;
  return 1.6 + Math.floor(turn * 10) * 0.75;
};

/* Hangout: danau, dermaga, dan rumah. */
const lake = (x: number, z: number) => Math.hypot((x - 2.5) / 1.35, z - 3.5) + wave(x, z) * 0.7;

/* Club: arena bertingkat menghadap panggung. */
const danceFloor = (x: number, z: number) => Math.abs(x) <= 5 && z >= -2 && z <= 6;

export const THEMES: Record<MapCategory, Theme> = {
  "Map Ekspedisi": {
    light: WHITE,
    height: (x, z) => Math.max(1, peak(x, z) - (nearTrail(x, z) < 1 ? 0.8 : 0)),
    shade: (x, z, h) => (nearTrail(x, z) < 0.9 ? 0.8 : h > 7.5 ? 1 : h > 5.5 ? 0.45 : 0.12 + rand(x, z) * 0.14),
    props: [
      ...scatter(46, 3, (x, z) => peak(x, z) < 5.4 && nearTrail(x, z) > 1.5, pine),
      ...trail.filter((_, i) => i !== 4).map(([x, z]) => beacon(Math.round(x), Math.round(z))),
      { kind: "roof", at: [-8, 0, 8], size: [2.6, 1.7, 2.2], color: "#d4d4d8", turn: 0.5 },
      { kind: "roof", at: [-10, 0, 5], size: [2.2, 1.5, 1.9], color: "#8a8a94", turn: 1.1 },
      { kind: "light", at: [-7, 0.2, 5], size: [0.5, 0.5, 0.5], color: WHITE },
    ],
  },
  "Map Obstacle": {
    light: WHITE,
    height: (x, z) => {
      if (onLane(x, z) && Math.floor(x + 17) % 6 !== 5) return laneHeight(x);
      return 1 + Math.max(0, wave(x, z)) * 0.5;
    },
    shade: (x, z, h) => (onLane(x, z) && h > 2 ? 0.7 + ((Math.floor((x + 17) / 3) % 2) * 0.3) : 0.08 + rand(x, z) * 0.1),
    props: [
      ...[-13, -7, -1, 5, 11].map((x) => beacon(x, Math.round(lane(x)))),
      ...[-10, -4, 2, 8].flatMap((x): Prop[] => {
        const z = Math.round(lane(x));
        return [
          { kind: "box", at: [x, 0, z - 1.4], size: [0.4, 3.4, 0.4], color: "#c9c9d1" },
          { kind: "box", at: [x, 0, z + 1.4], size: [0.4, 3.4, 0.4], color: "#c9c9d1" },
          { kind: "box", at: [x, 3.2, z], size: [0.5, 0.45, 3.4], color: "#f4f4f5" },
          { kind: "light", at: [x, 1.2, z], size: [0.18, 0.18, 2.6], color: RED },
        ];
      }),
      ...scatter(14, 21, (x, z) => Math.abs(z - lane(x)) > 5, (x, z, r) => ({
        kind: "box", at: [x, 0, z], size: [1 + r, 1 + r * 5, 1 + r], color: "#4a4a54", turn: r * 3,
      })),
    ],
  },
  "Map Obby Tower": {
    light: WHITE,
    height: (x, z) => {
      const s = spiral(x, z);
      return s > 0 ? s : 1 + Math.max(0, wave(x, z)) * 0.6;
    },
    shade: (x, z) => {
      const d = Math.hypot(x, z);
      if (d < 1.8) return 1;
      if (d < 7.4) return Math.floor(((Math.atan2(z, x) + Math.PI) / (Math.PI * 2)) * 10) % 2 ? 0.75 : 0.35;
      return 0.08 + rand(x, z) * 0.12;
    },
    props: [
      beacon(0, 0),
      ...[0.5, 1.7, 2.9, 4.1, 5.4].map((a) => beacon(Math.round(Math.cos(a) * 6), Math.round(Math.sin(a) * 6))),
      ...[0.2, 1.3, 2.3, 3.4, 4.5, 5.6].map((a, i): Prop => ({
        kind: "box", at: [Math.cos(a) * 11, 3 + i * 1.9, Math.sin(a) * 11], size: [2.2, 0.6, 2.2], color: i % 2 ? "#f4f4f5" : "#7a7a85", turn: a,
      })),
      ...scatter(16, 5, (x, z) => Math.hypot(x, z) > 9, pine),
    ],
  },
  "Map Hangout": {
    light: WHITE,
    water: 1.7,
    height: (x, z) => {
      const d = lake(x, z);
      if (d < 6.2) return 0.4;
      return Math.max(2, 2 + 5.5 * bump(x, z, -8, -9, 4.5) + 4 * bump(x, z, 7, -11, 4) + Math.max(0, wave(x, z)) * 0.7);
    },
    shade: (x, z, h) => (lake(x, z) < 7.2 && h > 1 ? 0.62 : h > 5 ? 0.5 : 0.14 + rand(x, z) * 0.14),
    props: [
      ...house(-6, -3, 3.4, 2.5, 2.8, WHITE),
      ...house(-10.5, 1, 2.6, 2, 2.4, WHITE),
      ...house(8, -7, 3, 2.2, 2.6, WHITE),
      ...[0, 1, 2, 3, 4].map((i): Prop => ({ kind: "box", at: [-5 + i * 1.25, 1.75, 4], size: [1.1, 0.25, 2], color: "#d4d4d8" })),
      { kind: "box", at: [1.6, 1.75, 4], size: [2.6, 0.25, 3.4], color: "#f4f4f5" },
      { kind: "light", at: [2.6, 2, 5.4], size: [0.35, 1.2, 0.35], color: GREEN },
      { kind: "light", at: [2.6, 2, 2.6], size: [0.35, 1.2, 0.35], color: GREEN },
      ...scatter(36, 9, (x, z) => lake(x, z) > 8 && Math.hypot(x + 6, z + 3) > 3.4 && Math.hypot(x + 10.5, z - 1) > 2.8 && Math.hypot(x - 8, z + 7) > 3, pine),
    ],
  },
  "Map Horor": {
    light: "#c7d2fe",
    height: (x, z) => 1.5 + Math.max(0, wave(x, z)) * 0.9 + 4 * bump(x, z, 0, -6, 5.5) - (Math.abs(x) < 1.2 && z > -2 ? 0.5 : 0),
    shade: (x, z) => (Math.abs(x) < 1.2 && z > -2 ? 0.5 : 0.02 + rand(x, z) * 0.08),
    props: [
      ...house(0, -6, 6, 5, 4, RED),
      { kind: "box", at: [-4, 0, -6], size: [2.4, 7, 2.4], color: "#2c2c33" },
      { kind: "roof", at: [-4, 7, -6], size: [3, 3, 3], color: "#a1a1aa" },
      { kind: "light", at: [-4, 5, -4.75], size: [0.7, 1.1, 0.12], color: RED },
      { kind: "light", at: [0, 0, -3.95], size: [0.9, 1.6, 0.12], color: RED },
      ...scatter(20, 31, (x, z) => Math.abs(x) > 2.5 && Math.hypot(x, z + 6) > 6.5, (x, z, r) => ({
        kind: "dead", at: [x, 0, z], size: [1 + r * 0.6, 1.1 + r, 1 + r * 0.6], turn: r * 6,
      })),
      ...[-6, -4, 4, 6].flatMap((x) => [5, 8, 11].map((z): Prop => ({
        kind: "box", at: [x, 0, z], size: [0.8, 1.1 + rand(x, z) * 0.4, 0.25], color: "#8a8a94", tilt: (rand(z, x) - 0.5) * 0.4,
      }))),
    ],
  },
  "Map Club": {
    light: "#d8ccff",
    height: (x, z) => {
      if (z < -5 && z > -10 && Math.abs(x) <= 9) return 3;
      if (danceFloor(x, z)) return 1;
      return 1 + Math.max(0, Math.min(5, Math.floor((Math.hypot(x, z - 1) - 6.5) / 1.6))) * 0.9;
    },
    shade: (x, z) => (z < -5 && z > -10 && Math.abs(x) <= 9 ? 0.75 : 0.1 + (Math.floor(Math.hypot(x, z - 1) / 1.6) % 2) * 0.22),
    props: [
      { kind: "box", at: [0, 0, -9], size: [13, 6.4, 0.5], color: "#1f1f25" },
      ...[-5, -3, -1, 1, 3, 5].flatMap((x, i) => [1, 2.6, 4.2].map((y, j): Prop => ({
        kind: "light", at: [x, y, -8.65], size: [1.6, 1.2, 0.12], color: [CYAN, PURPLE, WHITE][(i + j) % 3],
      }))),
      { kind: "box", at: [0, 0, -6.6], size: [4, 1.5, 1.2], color: "#d4d4d8" },
      { kind: "light", at: [0, 0.5, -5.95], size: [3.2, 0.4, 0.1], color: GREEN },
      ...[-8, 8].flatMap((x): Prop[] => [
        { kind: "box", at: [x, 0, -7], size: [1.8, 5, 1.6], color: "#2c2c33" },
        { kind: "light", at: [x, 1.1, -6.15], size: [1, 1, 0.1], color: WHITE },
        { kind: "light", at: [x, 3, -6.15], size: [1, 1, 0.1], color: WHITE },
      ]),
      ...[-4, -2, 0, 2, 4].flatMap((x, i) => [-1, 1, 3, 5].filter((_, j) => (i + j) % 2 === 0).map((z, j): Prop => ({
        kind: "light", at: [x, 0.02, z], size: [1.7, 0.1, 1.7], color: j % 2 ? CYAN : PURPLE,
      }))),
      { kind: "beam", at: [-6, 3, -8], size: [2, 9.5, 2], tilt: -0.5, color: CYAN },
      { kind: "beam", at: [-2, 3, -8], size: [1.8, 10.5, 1.8], tilt: -0.17, color: PURPLE },
      { kind: "beam", at: [2, 3, -8], size: [1.8, 10.5, 1.8], tilt: 0.17, color: PURPLE },
      { kind: "beam", at: [6, 3, -8], size: [2, 9.5, 2], tilt: 0.5, color: CYAN },
    ],
  },
};
