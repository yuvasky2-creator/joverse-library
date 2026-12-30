import React from "react";
import { ArrowRight, Plus, Wrench } from "lucide-react";
import { Hero } from "@/components/Hero";
import { LoadError, SectionHead, StatStrip } from "@/components/Layout";
import { ProjectCard, ProjectSkeleton } from "@/components/Project";
import { Reviews } from "@/components/Reviews";
import { InkText } from "@/components/SplitText";
import { compact, lowestPrice, priceRange, rupiah } from "@/lib/format";
import { toPhotos, useAlbums, useMaps } from "@/lib/photos";
import { renderFor } from "@/lib/renders";
import { Link, usePageMeta } from "@/lib/router";
import { useServices } from "@/lib/services";

const CAPABILITIES = [
  ["Terrain dan environment", "Pegunungan, danau, hutan, sampai arena, dengan rute dan layout yang enak dijelajahi."],
  ["Lighting dan atmosfer", "Pencahayaan, kabut, cuaca, dan suara yang membentuk suasana setiap area."],
  ["Sistem gameplay", "Checkpoint, leaderboard, stamina, trap, musik, dan UI yang siap dipakai pemain."],
  ["Optimasi", "Part, mesh, dan script dirapikan supaya map tetap ringan di HP dan PC low-end."],
];

const STEPS = [
  ["Buka ticket", "Masuk ke Discord Joverse Studio dan buka ticket order."],
  ["Brief dan harga", "Bahas ukuran map, referensi, dan aset. Harga disepakati di sini."],
  ["Pengerjaan", "Map dibangun di Roblox Studio, progresnya dikabari lewat ticket."],
  ["Serah terima", "Review akhir, optimasi performa, lalu map diserahkan."],
];

const FAQ = [
  [
    "Bagaimana cara order map?",
    "Isi formulir order di halaman ini, salin pesannya, lalu tempel di ticket Discord Joverse Studio. Pembahasan harga dan konsep dilanjutkan di ticket.",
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

export const Home: React.FC = () => {
  usePageMeta(
    "Joverse Studio | Jasa Pembuatan Map Roblox",
    "Portofolio, galeri, dan pricelist jasa pembuatan map Roblox oleh Joverse Studio: ekspedisi, obstacle, obby tower, hangout, horor, dan club."
  );
  const { data, error, reload } = useMaps();
  const { data: gallery } = useAlbums();
  const services = useServices();
  const maps = data?.maps ?? [];
  const live = maps.filter((m) => m.status === "published");
  const visits = live.reduce((sum, m) => sum + (m.visits ?? 0), 0);
  const featured = [...live].sort((a, b) => (b.visits ?? 0) - (a.visits ?? 0)).slice(0, 3);
  // Satu foto per judul, didahulukan yang belum tampil di bagian map terpopuler.
  const photos = toPhotos(gallery?.albums ?? [], maps)
    .filter((p, i, all) => all.findIndex((x) => x.title === p.title) === i)
    .sort((a, b) => Number(featured.some((m) => m.title === a.title)) - Number(featured.some((m) => m.title === b.title)))
    .slice(0, 8);
  const lowest = lowestPrice(services);
  const highest = Math.max(1, ...services.map((s) => priceRange(s.fullRange)?.[1] ?? 0));

  return (
    <>
      <Hero services={services} />

      <section id="tentang" className="section border-t border-line">
        <div className="wrap">
          <h2 className="sr-only">Tentang Joverse Studio</h2>
          <div className="grid gap-x-12 gap-y-10 xl:grid-cols-[1fr_1.5fr]">
            <InkText className="h2 max-w-[20em] font-display font-semibold !leading-[1.22]">
              Joverse Studio mengerjakan map Roblox dari terrain kosong sampai siap dimainkan, dan memoles map yang sudah ada.
            </InkText>
            <ul className="grid gap-x-8 gap-y-7 sm:grid-cols-2">
              {CAPABILITIES.map(([title, text]) => (
                <li key={title} className="rise border-l border-white/20 pl-5">
                  <h3 className="text-lg tracking-tight">{title}</h3>
                  <p className="mt-1.5 leading-relaxed text-text/70">{text}</p>
                </li>
              ))}
            </ul>
          </div>
          <StatStrip
            className="mt-12"
            stats={[
              ["map sudah rilis di Roblox", live.length ? String(live.length) : "–"],
              ["total kunjungan pemain", visits ? compact(visits) : "–"],
              ["layanan", String(services.length)],
              ["harga mulai", Number.isFinite(lowest) ? rupiah(lowest) : "–"],
            ]}
          />
        </div>
      </section>

      <section className="section border-t border-line">
        <div className="wrap">
          <SectionHead title="Paling banyak dikunjungi">
            <Link href="/portofolio" className="link">
              Semua map <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </SectionHead>
          {error && !data ? (
            <LoadError message={error} onRetry={reload} />
          ) : (
            <div className="grid gap-5 md:grid-cols-2">
              {data
                ? featured.map((m, i) => (
                    <ProjectCard key={m.id} map={m} wide={i === 0} className={i === 0 ? "md:col-span-2" : ""} />
                  ))
                : [1, 2].map((n) => <ProjectSkeleton key={n} />)}
            </div>
          )}
        </div>
      </section>

      {photos.length > 2 && (
        <section className="overflow-hidden border-t border-line py-[clamp(3.75rem,6vw,6rem)]">
          <div className="wrap">
            <SectionHead title="Dari dalam map">
              <Link href="/galeri" className="link">
                Buka galeri <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </SectionHead>
          </div>
          <div className="slide">
            <div className="rail flex gap-4 px-[4vw] lg:gap-5" tabIndex={0} role="group" aria-label="Cuplikan galeri, geser untuk melihat">
              {photos.map((p) => (
                <img
                  key={p.id}
                  src={p.url}
                  alt={`${p.title}, ${p.category}`}
                  loading="lazy"
                  decoding="async"
                  width={768}
                  height={432}
                  className="aspect-video h-auto w-[78vw] shrink-0 snap-center rounded-[14px] border border-line bg-surface object-cover sm:w-[calc(var(--cw)*0.4)]"
                />
              ))}
            </div>
          </div>
        </section>
      )}

      <section className="section border-t border-line">
        <div className="wrap">
          <SectionHead title="Daftar harga">
            <Link href="/pricelist" className="link">
              Rincian semua paket <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </SectionHead>
          <ul className="panel overflow-hidden">
            {services.map((s) => {
              const range = priceRange(s.fullRange);
              const image = renderFor(s.title);
              return (
                <li key={s.id} className="border-t border-line first:border-t-0">
                  <Link
                    href={`/pricelist#${s.id}`}
                    className="group grid min-h-[5.25rem] grid-cols-[4.5rem_minmax(0,1fr)] items-center gap-x-4 px-4 py-2.5 transition-colors hover:bg-white/[0.06] md:grid-cols-[4.5rem_12rem_1fr_auto] md:gap-x-6 lg:px-6"
                  >
                    {image ? (
                      <img src={image} alt="" width={1100} height={900} loading="lazy" className="row-span-2 w-[4.5rem] transition-transform duration-500 group-hover:scale-110 md:row-span-1" />
                    ) : (
                      <span className="row-span-2 grid h-11 w-11 place-items-center justify-self-center rounded-[10px] border border-line bg-bg/60 text-mid md:row-span-1">
                        <Wrench className="h-5 w-5" aria-hidden="true" />
                      </span>
                    )}
                    <span className="font-display text-lg font-semibold tracking-tight">{s.title}</span>
                    {/* Posisi rentang harga pada skala dari nol sampai harga tertinggi. */}
                    <span aria-hidden="true" className="relative hidden h-1.5 rounded-full bg-white/10 md:block">
                      {range && (
                        <span
                          className="absolute inset-y-0 rounded-full bg-gradient-to-r from-white/60 to-white"
                          style={{ left: `${(range[0] / highest) * 100}%`, right: `${100 - (range[1] / highest) * 100}%` }}
                        />
                      )}
                    </span>
                    <span className="font-semibold tabular-nums text-text/85 md:whitespace-nowrap md:min-w-[13.5rem] md:text-right">{s.fullRange}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      </section>

      <section className="section border-t border-line">
        <div className="wrap">
          <SectionHead title="Dari ticket sampai map jadi" />
          <ol className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {STEPS.map(([title, text], i) => (
              <li key={title} className="rise panel p-6">
                <h3 className="text-lg tracking-tight">
                  {i + 1}. {title}
                </h3>
                <p className="mt-2 leading-relaxed text-mid">{text}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <Reviews />

      <section className="section border-t border-line">
        <div className="wrap grid gap-8 xl:grid-cols-[1fr_1.9fr] xl:gap-12">
          <h2 className="h2">Pertanyaan umum</h2>
          <div className="panel px-5 lg:px-6">
            {FAQ.map(([q, a]) => (
              <details key={q} className="group border-t border-line first:border-t-0">
                <summary className="flex min-h-[4.25rem] cursor-pointer list-none items-center justify-between gap-5 py-4 font-display text-lg font-semibold tracking-tight lg:text-xl [&::-webkit-details-marker]:hidden">
                  {q}
                  <Plus className="h-5 w-5 shrink-0 text-mid transition-transform duration-300 group-open:rotate-45" aria-hidden="true" />
                </summary>
                <p className="max-w-[62ch] pb-7 leading-relaxed text-mid">{a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>
    </>
  );
};
