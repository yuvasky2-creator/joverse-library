import React from "react";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import emblem from "@/assets/brand/emblem.webp";
import { GalleryWall } from "@/components/GalleryWall";
import { Hero } from "@/components/Hero";
import { Picture, ProjectTile } from "@/components/Project";
import { LoadError, SectionHead } from "@/components/Text";
import { useData } from "@/lib/api";
import { serviceRender, useFeatured, useSite } from "@/lib/data";
import type { GalleryPage } from "@/lib/data";
import { priceText } from "@/lib/format";
import { Link, usePageMeta } from "@/lib/router";

const CAPABILITIES = [
  ["Bangun map", "Terrain dan layout disusun dari baseplate kosong, dengan rute yang enak dijelajahi."],
  ["Desain lingkungan", "Hutan, danau, gunung, dan cahaya yang memberi suasana pada setiap area."],
  ["Model 3D", "Bangunan dan objek dimodelkan sesuai tema map kamu."],
  ["Aset game", "Prop dan perlengkapan siap pakai yang tetap ringan di HP."],
  ["Detailing map", "Map yang sudah ada dipoles: detail, pencahayaan, dan kerapian part."],
  ["Sistem game", "Checkpoint, leaderboard, dan sistem permainan yang menyatu dengan map."],
];

const Featured: React.FC = () => {
  const { list, loading, error, reload } = useFeatured(4);
  return (
    <section className="section">
      <div className="wrap">
        <SectionHead title="Map yang sudah kami bangun">
          <Link href="/portofolio" className="link">
            Semua project <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </SectionHead>
        {error ? (
          <LoadError message={error} onRetry={reload} />
        ) : loading ? (
          <div className="skeleton h-96" />
        ) : list.length === 0 ? (
          <p className="text-mid">Project pertama sedang disiapkan.</p>
        ) : (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 sm:max-lg:[&>*:first-child]:col-span-2 sm:max-lg:[&>*:nth-child(4)]:hidden">
            {list.map((p, i) => (
              <ProjectTile key={p.slug} project={p} wide={i === 0} />
            ))}
          </div>
        )}
      </div>
    </section>
  );
};

const Prices: React.FC = () => {
  const { data, error, reload } = useSite();
  const services = data?.services ?? [];
  const chosen = services.filter((s) => s.featured);
  const list = (chosen.length > 0 ? chosen : services).slice(0, 6);
  return (
    <section className="section !pt-0">
      <div className="wrap">
        <SectionHead title="Pilih jenis map" text="Harga pasti mengikuti ukuran, sistem, dan aset yang dipakai.">
          <Link href="/layanan" className="link">
            Semua layanan <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </SectionHead>
        {error && !data && <LoadError message={error} onRetry={reload} />}
        <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {list.map((s) => {
            const render = serviceRender(s.id);
            return (
              <li key={s.id} className="rise min-w-0">
                <Link href={`/layanan#${s.id}`} className="panel group flex h-full items-center p-2.5 sm:block">
                  <span className="stage block aspect-square w-[6.5rem] shrink-0 overflow-hidden rounded sm:aspect-[16/10] sm:w-full">
                    {s.thumbnail ? (
                      <span className="block h-full [&_img]:h-full [&_img]:w-full [&_img]:object-cover">
                        <Picture photo={s.thumbnail} alt="" sizes="(min-width: 1024px) 25rem, 50vw" />
                      </span>
                    ) : (
                      render && <img src={render} alt="" width={1100} height={900} loading="lazy" className="h-full w-full object-contain p-1.5 transition-transform duration-500 group-hover:scale-[1.04] sm:p-3" />
                    )}
                  </span>
                  <span className="flex min-w-0 flex-1 items-center justify-between gap-2 p-4 max-sm:pr-2">
                    <span>
                      <h3 className="h3 flex flex-wrap items-center gap-2">
                        {s.title}
                        {s.label && <span className="rounded bg-blue px-2 py-1 text-[0.8rem] leading-none text-white">{s.label}</span>}
                      </h3>
                      <span className="mt-1 block tabular-nums text-mid min-[360px]:whitespace-nowrap max-sm:text-[0.9rem] max-sm:tracking-tight">{priceText(s)}</span>
                    </span>
                    <ArrowRight className="go h-5 w-5 shrink-0 text-sky" aria-hidden="true" />
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
};

const Capabilities: React.FC = () => {
  const settings = useSite().data?.settings;
  return (
    <section className="section border-t border-line">
      <div className="wrap grid gap-x-16 gap-y-10 lg:grid-cols-[1fr_1.7fr]">
        <div className="lg:sticky lg:top-32 lg:self-start">
          <h2 className="h2">{settings?.introTitle}</h2>
          <p className="mt-4 whitespace-pre-line text-mid">{settings?.introText}</p>
          <Link href="/tentang" className="link mt-4">
            Tentang studio <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
        <ul className="grid gap-x-10 sm:grid-cols-2">
          {CAPABILITIES.map(([title, text]) => (
            <li key={title} className="border-t border-line py-6 first:border-t-0 first:pt-0 sm:[&:nth-child(2)]:border-t-0 sm:[&:nth-child(2)]:pt-0">
              <h3 className="h3">{title}</h3>
              <p className="mt-2 text-mid">{text}</p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
};

/** Hanya tampil kalau galeri memang sudah berisi. */
const GalleryPreview: React.FC = () => {
  const { data } = useData<GalleryPage>("/api/gallery");
  if (!data?.posts.length) return null;
  return (
    <section className="section border-t border-line">
      <div className="wrap">
        <SectionHead title="Terbaru dari galeri">
          <Link href="/galeri" className="link">
            Buka galeri <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </SectionHead>
        <GalleryWall posts={data.posts.slice(0, 6)} />
      </div>
    </section>
  );
};

export const Closing: React.FC = () => {
  const discord = useSite().data?.settings.discord;
  return (
    <section className="wrap pb-20 pt-4 lg:pb-28">
      <div className="panel relative isolate overflow-hidden px-6 py-12 sm:px-12 lg:py-20">
        <div className="absolute inset-0 -z-10 bg-[radial-gradient(40rem_26rem_at_85%_50%,rgb(43_92_255/0.38),transparent_70%)]" />
        <img src={emblem} alt="" width={1100} height={1100} loading="lazy" className="absolute -right-6 top-1/2 -z-10 hidden w-[25rem] -translate-y-1/2 md:block lg:right-10 lg:w-[27rem]" />
        <h2 className="h1 max-w-[9em]">Punya ide map? Kita bangun.</h2>
        <p className="lead mt-4 max-w-[36ch] text-mid">Ceritakan konsepnya, harga dan jadwalnya dibahas di ticket Discord.</p>
        <div className="mt-7 flex flex-wrap gap-3">
          <Link href="/kontak#order" className="btn btn-main">
            Order map <ArrowRight aria-hidden="true" />
          </Link>
          {discord && (
            <a href={discord} target="_blank" rel="noopener noreferrer" className="btn btn-line">
              Buka Discord <ArrowUpRight aria-hidden="true" />
            </a>
          )}
        </div>
      </div>
    </section>
  );
};

export const Home: React.FC = () => {
  usePageMeta(
    "Joverse Studio | Jasa Pembuatan Map Roblox",
    "Studio pembuatan map dan aset Roblox. Lihat portofolio, galeri, layanan, dan harga pembuatan map oleh Joverse Studio."
  );
  return (
    <>
      <Hero />
      <Featured />
      <Prices />
      <Capabilities />
      <GalleryPreview />
      <Closing />
    </>
  );
};
