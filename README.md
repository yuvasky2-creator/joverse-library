# Joverse Studio

Website studio map dan aset Roblox: https://joversestudio.web.id

| Halaman | Isi |
| --- | --- |
| `/` | Hero dengan logo 3D, project unggulan, jenis map dan harga, kemampuan studio, galeri |
| `/galeri`, `/galeri/:slug` | Postingan foto karya, 1 sampai 20 foto per postingan |
| `/portofolio`, `/portofolio/:slug` | Project beserta detail pengerjaannya |
| `/layanan` | Semua layanan dan harga dari database |
| `/tentang`, `/kontak` | Pengenalan studio, ulasan, formulir order, QRIS |
| `/admin` | Panel Owner: galeri, portofolio, layanan, konten website, ulasan |

## Menyiapkan di Vercel

1. Buka project di Vercel, menu **Storage**. Buat database Postgres (Neon), lalu hubungkan ke project.
2. Masih di **Storage**, buat **Blob** store dengan akses public, lalu hubungkan ke project.
3. Di **Settings > Environment Variables**, isi `OWNER_USERNAME`, `OWNER_PASSWORD` (minimal 10 karakter), dan `AUTH_SESSION_SECRET`. Keterangan lengkap ada di `.env.example`.
4. Redeploy, buka `/admin`, lalu masuk. Tabel database dibuat otomatis dan terisi harga serta project awal.

Tanpa database, website publik tetap tampil dengan isi awal, tetapi panel Owner tidak bisa dipakai.

## Struktur

- `shared/content.ts`: tipe data dan konstanta yang dipakai tampilan dan server.
- `api/`: fungsi serverless Vercel. File berawalan `_` adalah modul bersama. Import relatif di sini wajib memakai akhiran `.js`.
  - `_schema.ts`: migrasi database, dijalankan otomatis. Tambahkan langkah baru di akhir, jangan ubah yang lama.
  - `_seed.ts`: isi awal. Hanya dipakai sekali, saat database masih kosong.
  - `_owner.ts`: login, sesi, dan pemeriksaan izin Owner.
  - `_media.ts`: pemeriksaan dan pengolahan foto. Setiap foto dikodekan ulang menjadi WebP dalam tiga ukuran.
  - `_legacy.ts`: pemindahan data lama dari channel Discord. Jangan hapus pesan snapshot di sana sebelum pemindahan selesai.
- `src/`: React, TypeScript, Tailwind. `src/admin/` dimuat terpisah dan hanya untuk panel Owner.
- `src/three/emblem.ts`: logo Joverse 3D di beranda. Bentuknya ada di `src/three/mark.ts`, dijiplak dari gambar logo. `src/assets/brand/emblem.webp` adalah gambar diam dari sudut yang sama, tampil sebelum 3D siap dan di perangkat yang lemah. Kalau bentuk atau kamera 3D diubah, buat ulang gambarnya.
- `src/lib/motion.ts`: semua gerak halaman publik (muncul saat digulir, kartu miring, efek klik, perpindahan halaman). `src/lib/prefs.ts` menyimpan pilihan pengunjung dari pop up Tampilan.
- `src/components/Field.tsx`: latar hidup di belakang halaman.
- `src/assets/render/`: maket tiap jenis map, dipakai selama belum ada gambar dari Owner atau Roblox.
- `vercel.json`: rewrite dan security header. Host gambar baru harus ditambahkan ke `img-src`.

## Menjalankan

```bash
npm install
npm run dev
```

`npm run dev` hanya menjalankan tampilan. Untuk ikut menjalankan API, pakai `npx vercel dev`. Sebelum deploy, pastikan `npm run build` lolos.
