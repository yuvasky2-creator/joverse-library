/**
 * Bentuk lambang Joverse: bintang empat sudut, dua lengan J, cincin, dan duri kecil.
 * Dijiplak dari gambar logo resmi dalam satuan piksel gambar (y ke bawah). Dipakai logo 3D.
 */
export type Step = ["M" | "L", number, number] | ["Q", number, number, number, number];

export const ARM_LEFT: Step[] = [
  ["M", 45, 550], ["Q", 470, 560, 720, 508], ["L", 768, 650], ["L", 768, 1050], ["Q", 680, 1165, 460, 1240],
  ["Q", 596, 1120, 600, 1000], ["L", 600, 880], ["Q", 598, 800, 510, 755], ["Q", 250, 655, 45, 550],
];
export const ARM_RIGHT: Step[] = [
  ["M", 1645, 555], ["Q", 1200, 562, 968, 508], ["L", 918, 650], ["L", 918, 1020], ["Q", 880, 1160, 660, 1228],
  ["Q", 470, 1262, 250, 1210], ["Q", 400, 1312, 660, 1308], ["Q", 1010, 1300, 1180, 1126], ["L", 1150, 1060],
  ["L", 1150, 880], ["Q", 1155, 790, 1290, 735], ["Q", 1480, 660, 1645, 555],
];
export const THORN: Step[] = [["M", 138, 845], ["Q", 320, 925, 510, 968], ["Q", 400, 1002, 300, 978], ["Q", 205, 930, 138, 845]];

/** Titik luar bintang searah jarum jam, mulai dari puncak. */
export const STAR: [number, number][] = [
  [845, 40], [968, 503], [1178, 568], [928, 640], [812, 1072], [757, 640], [512, 566], [716, 503],
];
export const STAR_CENTER: [number, number] = [843, 572];

export const RING = { x: 841, y: 891, outer: 656, inner: 556, from: 219, to: -66 };

/** Cincin terbuka yang meruncing di kedua ujungnya. */
export function ringPoints(): [number, number][] {
  const { x, y, outer, inner, from, to } = RING;
  const middle = 515, taper = 34, steps = 120;
  const edge = (radius: number) => (i: number): [number, number] => {
    const t = (i / steps) * (from - to);
    const k = Math.min(1, t / taper, (from - to - t) / taper);
    const r = middle + (radius - middle) * Math.sin((k * Math.PI) / 2);
    const a = ((from - t) * Math.PI) / 180;
    return [x + Math.cos(a) * r, y - Math.sin(a) * r];
  };
  const index = Array.from({ length: steps + 1 }, (_, i) => i);
  return [...index.map(edge(outer)), ...index.reverse().slice(1, -1).map(edge(inner))];
}
