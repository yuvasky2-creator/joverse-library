# Joverse Studio

Website portofolio, galeri, dan pricelist jasa map Roblox: https://joversestudio.web.id

| Halaman | Isi |
| --- | --- |
| `/` | Hero 3D, tentang studio, map terpopuler, ringkasan harga, cara order, ulasan, FAQ |
| `/portofolio` | Semua map dengan data langsung dari Roblox |
| `/portofolio/:id` | Detail satu map |
| `/galeri` | Foto album staf dan gambar resmi setiap map di Roblox |
| `/pricelist` | Semua layanan, slider budget, QRIS |
| `/admin` | Portal staf: kelola map, harga, galeri, ulasan |

## Struktur

- `shared/content.ts`: link Discord, daftar map bawaan, layanan, dan harga bawaan. Harga yang disimpan lewat `/admin` mengalahkan harga di file ini.
- `src/`: React, TypeScript, Tailwind.
- `src/three/`: maket 3D di hero. `themes.ts` berisi bentuk setiap jenis map, `diorama.ts` mesinnya. Dimuat terpisah setelah halaman tampil.
- `src/assets/latar.webp`: lukisan langit malam dari web lama, dicerminkan supaya bulannya tidak menutupi teks.
- `src/assets/render/`: gambar statis dari maket yang sama, dipakai di pricelist dan sebagai pengganti 3D pada perangkat yang tidak mendukung.
- `api/`: fungsi serverless Vercel. File berawalan `_` adalah modul bersama. Import relatif di sini wajib memakai akhiran `.js`.
- `vercel.json`: rewrite dan security header. Host gambar baru harus ditambahkan ke `img-src`.

## Menjalankan

```bash
npm install
npm run dev
```

`npm run dev` hanya menjalankan tampilan. Untuk ikut menjalankan API, pakai `npx vercel dev`. Sebelum deploy, pastikan `npm run build` lolos (sekaligus memeriksa tipe).

## Environment variables

Lihat `.env.example`. Data disimpan di Redis bila diatur, dengan cadangan snapshot JSON di channel webhook Discord. Jangan hapus pesan snapshot tersebut.
