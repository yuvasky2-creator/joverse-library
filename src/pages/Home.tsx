import React from "react";
import { ArrowRight, Plus } from "lucide-react";
import { Hero } from "@/components/Hero";
import { LoadError } from "@/components/Layout";
import { ProjectRow, ProjectSkeleton } from "@/components/Project";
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
  const builds = services.filter((s) => s.kind === "build");
  const polish = services.filter((s) => s.kind === "polish");

  return (
    <>
      <Hero services={services} />

      <section id="tentang" className="section">
        <div className="wrap">
          <h2 className="sr-only">Tentang Joverse Studio</h2>
          <InkText className="max-w-[22em] font-display text-[clamp(1.7rem,3.9vw,3.6rem)] font-semibold leading-[1.14] tracking-[-0.035em]">
            Joverse Studio adalah studio pembuatan map dan aset Roblox. Kami mengerjakan map dari terrain kosong sampai siap dimainkan, dan memoles map yang sudah ada.
          </InkText>
          <div className="mt-16 grid gap-x-16 gap-y-12 lg:mt-24 lg:grid-cols-[1fr_1.45fr]">
            <dl className="rise flex gap-12 lg:flex-col lg:gap-10">
              <div className="flex flex-col-reverse">
                <dt className="mt-1 text-mid">map sudah rilis di Roblox</dt>
                <dd className="font-display text-6xl font-semibold tabular-nums tracking-[-0.05em] lg:text-8xl">
                  {live.length || "–"}
                </dd>
              </div>
              <div className="flex flex-col-reverse">
                <dt className="mt-1 text-mid">total kunjungan pemain</dt>
                <dd className="whitespace-nowrap font-display text-6xl font-semibold tabular-nums tracking-[-0.05em] lg:text-8xl">
                  {visits ? compact(visits) : "–"}
                </dd>
              </div>
            </dl>
            <ul>
              {CAPABILITIES.map(([title, text]) => (
                <li key={title} className="rise grid gap-x-10 gap-y-2 border-t border-line py-7 last:border-b md:grid-cols-2">
                  <h3 className="text-xl tracking-tight lg:text-2xl">{title}</h3>
                  <p className="leading-relaxed text-mid">{text}</p>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      <section className="section border-t border-line">
        <div className="wrap">
          <div className="rise mb-14 flex flex-wrap items-end justify-between gap-x-8 gap-y-4 lg:mb-20">
            <h2 className="h2">Paling banyak dikunjungi</h2>
            <Link href="/portofolio" className="link">
              Semua map <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
          {error && !data ? (
            <LoadError message={error} onRetry={reload} />
          ) : (
            <div className="space-y-20 lg:space-y-32">
              {data ? featured.map((m, i) => <ProjectRow key={m.id} map={m} flip={i % 2 === 1} />) : <ProjectSkeleton />}
            </div>
          )}
        </div>
      </section>

      {photos.length > 2 && (
        <section className="overflow-hidden border-t border-line py-[clamp(5rem,9vw,8rem)]">
          <div className="wrap rise mb-12 flex flex-wrap items-end justify-between gap-x-8 gap-y-4">
            <h2 className="h2">Dari dalam map</h2>
            <Link href="/galeri" className="link">
              Buka galeri <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
          <div className="slide">
            <div className="rail flex gap-4 px-[4vw] lg:gap-6" tabIndex={0} role="group" aria-label="Cuplikan galeri, geser untuk melihat">
              {photos.map((p, i) => (
                <img
                  key={p.id}
                  src={p.url}
                  alt={`${p.title}, ${p.category}`}
                  loading="lazy"
                  decoding="async"
                  width={768}
                  height={432}
                  className={`aspect-video h-auto shrink-0 snap-center rounded-[3px] bg-surface object-cover ${
                    i % 2 ? "mt-12 w-[68vw] lg:mt-24 lg:w-[30vw]" : "w-[80vw] self-start lg:w-[42vw]"
                  }`}
                />
              ))}
            </div>
          </div>
        </section>
      )}

      <section className="section border-t border-line">
        <div className="wrap">
          <div className="rise grid gap-x-16 gap-y-6 lg:grid-cols-[1.45fr_1fr] lg:items-end">
            <h2 className="h2">Mulai dari {Number.isFinite(lowest) ? rupiah(lowest) : "harga sesuai brief"}</h2>
            <div>
              <p className="max-w-[44ch] text-lg leading-relaxed text-mid">
                Bikin map dari nol, poles detail, atau optimasi map yang sudah ada.
              </p>
              <Link href="/pricelist" className="link mt-2">
                Pricelist lengkap <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>
          </div>
          <ul className="mt-12 grid grid-cols-2 gap-x-4 gap-y-10 lg:mt-16 lg:grid-cols-3 lg:gap-x-10 lg:gap-y-16">
            {builds.map((s) => {
              const from = priceRange(s.fullRange)?.[0];
              return (
                <li key={s.id} className="rise">
                  <Link href={`/pricelist#${s.id}`} className="group block">
                    <img
                      src={renderFor(s.title)}
                      alt=""
                      width={1100}
                      height={900}
                      loading="lazy"
                      className="w-full transition-transform duration-700 ease-out group-hover:-translate-y-3 group-hover:scale-[1.05]"
                    />
                    <span className="mt-2 flex flex-col gap-x-4 lg:flex-row lg:items-baseline lg:justify-between">
                      <span className="font-display text-lg font-semibold tracking-tight lg:text-2xl">{s.title}</span>
                      <span className="whitespace-nowrap tabular-nums text-mid">{from ? `dari ${rupiah(from)}` : s.fullRange}</span>
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
          <div className="mt-16 grid gap-x-10 md:grid-cols-2">
            {polish.map((s) => (
              <Link key={s.id} href={`/pricelist#${s.id}`} className="rise flex min-h-[5rem] flex-wrap items-center justify-between gap-x-4 border-t border-line py-4 hover:border-white/50">
                <span className="font-display text-lg font-semibold tracking-tight lg:text-2xl">{s.title}</span>
                <span className="tabular-nums text-mid">{s.fullRange}</span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      <section className="section border-t border-line bg-surface">
        <div className="wrap">
          <h2 className="h2 rise">Dari ticket sampai map jadi</h2>
          <ol className="mt-14 grid gap-x-8 gap-y-10 sm:grid-cols-2 lg:mt-20 lg:grid-cols-4">
            {STEPS.map(([title, text], i) => (
              <li key={title} className="rise lg:pt-[calc((3-var(--n))*3.25rem)]" style={{ "--n": i } as React.CSSProperties}>
                {/* Setiap langkah naik satu undakan, seperti tangga blok. */}
                <div className="border-t-[3px] border-text pt-5">
                  <h3 className="text-xl tracking-tight lg:text-2xl">
                    {i + 1}. {title}
                  </h3>
                  <p className="mt-3 leading-relaxed text-mid">{text}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <Reviews />

      <section className="section border-t border-line">
        <div className="wrap grid gap-10 lg:grid-cols-[1fr_1.45fr] lg:gap-20">
          <h2 className="h2 rise">Pertanyaan umum</h2>
          <div>
            {FAQ.map(([q, a]) => (
              <details key={q} className="group border-t border-line last:border-b">
                <summary className="flex min-h-[5rem] cursor-pointer list-none items-center justify-between gap-5 py-4 font-display text-lg font-semibold tracking-tight lg:text-xl [&::-webkit-details-marker]:hidden">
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
