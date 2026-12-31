import type { Photo } from "../../shared/content";
import { upload } from "./api";

/** Batas isi permintaan server. Foto di bawah ini dikirim utuh. */
const MAX_BYTES = 4_200_000;
const MAX_INPUT = 40_000_000;
export const PHOTO_TYPES = "image/jpeg,image/png,image/webp";

/** Foto besar dikecilkan di browser sampai muat, dengan kualitas setinggi mungkin. */
async function fit(file: File): Promise<Blob> {
  if (file.size <= MAX_BYTES) return file;
  const bitmap = await createImageBitmap(file);
  try {
    for (const [side, quality] of [[3200, 0.92], [2600, 0.9], [2200, 0.88], [1800, 0.82]]) {
      const scale = Math.min(1, side / Math.max(bitmap.width, bitmap.height));
      const canvas = document.createElement("canvas");
      canvas.width = Math.round(bitmap.width * scale);
      canvas.height = Math.round(bitmap.height * scale);
      const pen = canvas.getContext("2d")!;
      pen.fillStyle = "#fff";
      pen.fillRect(0, 0, canvas.width, canvas.height);
      pen.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
      const blob = await new Promise<Blob | null>((done) => canvas.toBlob(done, "image/jpeg", quality));
      if (blob && blob.size <= MAX_BYTES) return blob;
    }
  } finally {
    bitmap.close();
  }
  throw new Error();
}

/** Mengembalikan alasan penolakan, atau string kosong bila file boleh dicoba. */
export function rejectReason(file: File): string {
  if (!PHOTO_TYPES.split(",").includes(file.type)) return `${file.name}: hanya JPG, PNG, atau WebP.`;
  if (file.size > MAX_INPUT) return `${file.name}: ukurannya lebih dari 40 MB.`;
  return "";
}

export async function uploadPhoto(file: File): Promise<Photo> {
  const body = await fit(file);
  return (await upload<{ photo: Photo }>("/api/upload", body)).photo;
}
