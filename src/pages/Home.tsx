import React from "react";
import { ArrowRight, Plus } from "lucide-react";
import type { LiveMap } from "../../shared/content";
import hero from "@/assets/hero.webp";
import heroMobile from "@/assets/hero-mobile.webp";
import { AlbumGrid, useAlbums } from "@/components/Albums";
import { LoadError } from "@/components/Layout";
import { MapCard, MapSkeleton } from "@/components/MapCard";
import { OrderLink } from "@/components/OrderLink";
import { Reviews } from "@/components/Reviews";
import { useData } from "@/lib/api";
import { compact, lowestPrice, priceRange, rupiah } from "@/lib/format";
import { Link, usePageMeta } from "@/lib/router";
import { useServices } from "@/lib/services";

const STEPS = [
  ["Buka ticket", "Masuk ke Discord Joverse Studio dan buka ticket order."],
  ["Brief dan harga", "Bahas ukuran map, referensi, dan aset. Harga disepakati di sini."],
  ["Pengerjaan", "Map dibangun di Roblox Studio, progresnya dikabari lewat ticket."],
  ["Serah terima", "Review akhir, optimasi performa, lalu map diserahkan."],
];

const FAQ = [
  [
    "Bagaimana cara order map?",
    "Buka ticket di Discord Joverse Studio. Tombol order di halaman pricelist otomatis menyalin format pesannya, jadi tinggal ditempel dan diisi.",
  ],
  [
    "Kenapa harganya berupa rentang?",
    "Setiap map berbeda ukuran, jumlah checkpoint, sistem, dan asetnya. Harga pasti diberikan setelah brief di ticket.",
  ],
  [
    "Apa beda free asset dan premium custom?",
    "Free asset memakai aset gratis yang tersedia sehingga lebih hemat. Premium custom memakai aset yang dibuat khusus untuk map kamu.",
  ],
  [
    "Bisa bayar lewat apa?",
    "Lewat QRIS, dari aplikasi bank atau e-wallet apa pun yang mendukung QRIS. Kirim bukti transfernya di ticket Discord.",
  ],
];

const Hero: React.FC<{ maps: LiveMap[] | undefined }> = ({ maps }) => {
  const live = maps?.filter((m) => m.status === "published") ?? [];
  const visits = live.reduce((sum, m) => sum + (m.visits ?? 0), 0);
  return (
    <section className="relative isolate overflow-hidden">
      <picture>
        <source media="(max-width: 700px)" srcSet={heroMobile} />
        <img src={hero} alt="" fetchPriority="high" className="hero-art absolute inset-0 -z-20 h-full w-full object-cover" />
      </picture>
      <div className="absolute inset-0 -z-10 bg-gradient-to-t from-bg via-bg/65 to-bg/20 md:bg-[linear-gradient(to_top,#09090b,rgba(9,9,11,0.5)_45%,rgba(9,9,11,0.25))]" />
      <div className="wrap flex min-h-[min(46rem,calc(100svh-4.5rem))] flex-col justify-end pb-12 pt-40 md:pb-16">
        <h1 className="h1 max-w-[15ch]">Map Roblox yang bikin pemain betah.</h1>
        <p className="mt-5 max-w-[46ch] text-lg text-text/85">
          Joverse Studio membangun map ekspedisi, obstacle, hangout, horor, sampai club. Lihat hasilnya, cek harganya,
          lalu order lewat Discord.
        </p>
        <div className="mt-8 flex flex-wrap gap-3">
          <Link href="/portofolio" className="btn btn-main">
            Lihat portofolio
          </Link>
          <Link href="/pricelist" className="btn btn-line">
            Cek pricelist
          </Link>
        </div>
        {/* Tinggi dipesan dari awal supaya halaman tidak bergeser saat data Roblox datang. */}
        <p className="mt-8 min-h-[1.5rem] text-[0.95rem] text-text/80">
          {visits > 0 && (
            <>
              <strong className="tabular-nums">{live.length} map</strong> sudah rilis di Roblox dengan total{" "}
              <strong className="tabular-nums">{compact(visits)} kunjungan</strong>.
            </>
          )}
        </p>
      </div>
    </section>
  );
};

export const Home: React.FC = () => {
  usePageMeta(
    "Joverse Studio | Jasa Pembuatan Map Roblox",
    "Portofolio, galeri, dan pricelist jasa pembuatan map Roblox oleh Joverse Studio: ekspedisi, obstacle, obby tower, hangout, horor, dan club."
  );
  const { data, error, reload } = useData<{ maps: LiveMap[] }>("/api/roblox");
  const { data: gallery, setData: setGallery } = useAlbums();
  const services = useServices();

  const featured = [...(data?.maps ?? [])]
    .filter((m) => m.status === "published")
    .sort((a, b) => (b.visits ?? 0) - (a.visits ?? 0))
    .slice(0, 3);
  const albums = gallery?.albums ?? [];
  const lowest = lowestPrice(services);

  return (
    <>
      <Hero maps={data?.maps} />

      <section className="section">
        <div className="wrap">
          <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-3">
            <h2 className="h2">Paling banyak dikunjungi</h2>
            <Link href="/portofolio" className="link">
              Semua map <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
          <div className="mt-10">
            {error && !data ? (
              <LoadError message={error} onRetry={reload} />
            ) : (
              <div className="grid gap-x-8 gap-y-12 lg:grid-cols-[1.75fr_1fr]">
                {data ? featured[0] && <MapCard map={featured[0]} large /> : <MapSkeleton />}
                <div className="grid gap-x-8 gap-y-12 sm:grid-cols-2 lg:grid-cols-1">
                  {data ? featured.slice(1).map((m) => <MapCard key={m.id} map={m} />) : [1, 2].map((n) => <MapSkeleton key={n} />)}
                </div>
              </div>
            )}
          </div>
        </div>
      </section>

      <section className="section border-t border-line bg-surface">
        <div className="wrap grid gap-10 lg:grid-cols-[1fr_1.5fr] lg:gap-20">
          <div>
            <h2 className="h2">
              Mulai dari {Number.isFinite(lowest) ? rupiah(lowest) : "harga sesuai brief"}
            </h2>
            <p className="mt-4 max-w-[42ch] text-lg text-mid">
              Bikin map dari nol, poles detail, atau optimasi map yang sudah ada.
            </p>
            <Link href="/pricelist" className="btn btn-main mt-8">
              Buka pricelist lengkap
            </Link>
          </div>
          <ul>
            {services.map((s) => {
              const from = priceRange(s.fullRange)?.[0];
              return (
                <li key={s.id} className="border-t border-line last:border-b">
                  <Link href={`/pricelist#${s.id}`} className="flex min-h-[3.5rem] items-center justify-between gap-4 py-2 transition-colors hover:text-green">
                    <span className="font-display font-semibold">{s.title}</span>
                    <span className="whitespace-nowrap text-[0.95rem] tabular-nums text-mid">
                      {from ? `dari ${rupiah(from)}` : s.fullRange}
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      </section>

      {albums.length > 0 && (
        <section className="section border-t border-line">
          <div className="wrap">
            <div className="mb-10 flex flex-wrap items-end justify-between gap-x-8 gap-y-3">
              <h2 className="h2">Dari dalam map</h2>
              <Link href="/galeri" className="link">
                Semua album <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>
            <AlbumGrid
              albums={albums.slice(0, 3)}
              onChange={(next) => setGallery({ albums: albums.map((a) => (a.id === next.id ? next : a)) })}
            />
          </div>
        </section>
      )}

      <section className="section border-t border-line">
        <div className="wrap">
          <h2 className="h2">Cara order</h2>
          <ol className="mt-10 grid gap-x-8 gap-y-8 sm:grid-cols-2 lg:grid-cols-4">
            {STEPS.map(([title, text], i) => (
              <li key={title} className="border-t-2 border-white/25 pt-5">
                <h3 className="text-lg tracking-tight">
                  <span className="mr-2 text-mid">{i + 1}.</span>
                  {title}
                </h3>
                <p className="mt-2 text-[0.95rem] leading-relaxed text-mid">{text}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <Reviews />

      <section className="section border-t border-line">
        <div className="wrap grid gap-10 lg:grid-cols-[1fr_1.5fr] lg:gap-20">
          <h2 className="h2">Pertanyaan umum</h2>
          <div>
            {FAQ.map(([q, a]) => (
              <details key={q} className="group border-t border-line last:border-b">
                <summary className="flex min-h-[4rem] cursor-pointer list-none items-center justify-between gap-5 py-3 font-display font-semibold [&::-webkit-details-marker]:hidden">
                  {q}
                  <Plus className="h-5 w-5 shrink-0 text-mid transition-transform group-open:rotate-45" aria-hidden="true" />
                </summary>
                <p className="max-w-[62ch] pb-6 text-mid">{a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      <section className="section border-t border-line bg-surface">
        <div className="wrap flex flex-col items-start gap-8 md:flex-row md:items-end md:justify-between">
          <div>
            <h2 className="h2 max-w-[18ch]">Punya konsep map? Ceritakan ke kami.</h2>
            <p className="mt-4 max-w-[48ch] text-lg text-mid">
              Referensi gambar atau sketsa kasar sudah cukup untuk mulai membahas harga.
            </p>
          </div>
          <OrderLink>Buka ticket di Discord</OrderLink>
        </div>
      </section>
    </>
  );
};
