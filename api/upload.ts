import { api, HttpError, requireSameOrigin } from "./_http.js";
import { removeAbandoned, storePhoto, toPhoto } from "./_media.js";
import { requireOwner } from "./_owner.js";
import type { ApiRequest } from "./_types.js";

/** Batas isi permintaan di Vercel 4,5 MB. Browser mengecilkan foto sebelum mengirim. */
const MAX_BYTES = 4_400_000;

async function readFile(req: ApiRequest): Promise<Buffer> {
  if (Buffer.isBuffer(req.body)) return req.body;
  const chunks: Buffer[] = [];
  let size = 0;
  for await (const chunk of req as AsyncIterable<Buffer>) {
    size += chunk.length;
    if (size > MAX_BYTES) throw new HttpError(413, "Ukuran foto terlalu besar.");
    chunks.push(chunk);
  }
  return Buffer.concat(chunks);
}

/** Terima satu foto. Foto baru tampil di website setelah dipasang ke sebuah postingan. */
export default api(async (req, res) => {
  if (req.method !== "POST") throw new HttpError(405, "Metode tidak didukung.");
  requireSameOrigin(req);
  await requireOwner(req);
  if (req.headers["content-type"] !== "application/octet-stream") throw new HttpError(415, "Format kiriman tidak didukung.");
  const data = await readFile(req);
  if (data.length > MAX_BYTES) throw new HttpError(413, "Ukuran foto terlalu besar.");
  const photo = toPhoto(await storePhoto(data));
  await removeAbandoned();
  return res.status(201).json({ photo });
});
