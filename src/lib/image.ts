/** Batas isi request Vercel 4,5 MB; sisakan ruang untuk teks album. */
const MAX_TOTAL_CHARS = 4_000_000;

async function encode(bitmap: ImageBitmap, maxSide: number, quality: number): Promise<string> {
  const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL("image/jpeg", quality);
}

/** Kompres foto sampai muat di jatahnya, jadi album 20 foto pun tetap bisa dikirim. */
export async function compress(file: File, photoCount: number): Promise<string> {
  const limit = MAX_TOTAL_CHARS / photoCount;
  const bitmap = await createImageBitmap(file);
  try {
    for (const [side, quality] of [[1920, 0.85], [1600, 0.8], [1280, 0.76], [1080, 0.7], [900, 0.62], [720, 0.55], [560, 0.45]]) {
      const url = await encode(bitmap, side, quality);
      if (url.length <= limit) return url;
    }
  } finally {
    bitmap.close();
  }
  throw new Error("Foto terlalu besar.");
}
