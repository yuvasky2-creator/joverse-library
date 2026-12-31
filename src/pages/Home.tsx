import React, { useState } from "react";
import { ArrowRight } from "lucide-react";
import asset from "@/assets/world/asset.webp";
import detail from "@/assets/world/detail.webp";
import environment from "@/assets/world/environment.webp";
import game from "@/assets/world/game.webp";
import map from "@/assets/world/map.webp";
import gameWide from "@/assets/world/game-wide.webp";
import modeling from "@/assets/world/modeling.webp";
import { GalleryEmpty, GalleryWall } from "@/components/GalleryWall";
import { Hero } from "@/components/Hero";
import { ProjectTile } from "@/components/Project";
import { InkText, LoadError, SectionHead } from "@/components/Text";
import { useData } from "@/lib/api";
import { useFeatured, useSite } from "@/lib/data";
import type { GalleryPage } from "@/lib/data";
import { priceText, rupiah } from "@/lib/format";
import { Link, usePageMeta } from "@/lib/router";

const CAPABILITIES = [
  ["Roblox map building", "Terrain dan layout disusun dari baseplate kosong, dengan rute yang enak dijelajahi.", map],
  ["Environment design", "Hutan, danau, gunung, dan cahaya yang memberi suasana pada setiap area.", environment],
  ["3D modeling", "Bangunan dan objek dimodelkan sesuai tema map kamu.", modeling],
  ["Game asset development", "Prop dan perlengkapan siap pakai yang tetap ringan di HP.", asset],
  ["Map detailing", "Map yang sudah ada dipoles: detail, pencahayaan, dan kerapian part.", detail],
  ["Custom game development", "Checkpoint, leaderboard, dan sistem permainan yang menyatu dengan map.", game],
];

const SPOTS = [
  { place: "lg:col-span-8", shape: "aspect-video", sizes: "(min-width: 1024px) 64vw, 92vw" },
  { place: "lg:col-span-4 lg:pt-52", shape: "aspect-[4/3]", sizes: "(min-width: 1024px) 32vw, 92vw" },
  { place: "lg:col-span-5", shape: "aspect-[4/3]", sizes: "(min-width: 1024px) 40vw, 92vw" },
  { place: "lg:col-span-7 lg:pt-28", shape: "aspect-video", sizes: "(min-width: 1024px) 56vw, 92vw" },
];

const Featured: React.FC = () => {
  const { list, loading, error, reload } = useFeatured(4);
  return (
    <section className="section">
      <div className="wrap">
        <SectionHead title="Map yang sudah kami bangun">
          <Link href="/portofolio" className="link">
            Semua project <ArrowRight className="h-5 w-5" aria-hidden="true" />
          </Link>
        </SectionHead>
        {error ? (
          <LoadError message={error} onRetry={reload} />
        ) : loading ? (
          <div className="skeleton aspect-video w-full lg:w-2/3" />
        ) : list.length === 0 ? (
          <p className="h3 text-mid">Project pertama sedang disiapkan.</p>
        ) : (
          <div className="grid gap-x-10 gap-y-16 lg:grid-cols-12 lg:gap-y-24">
            {list.map((p, i) => (
              <ProjectTile key={p.slug} project={p} big={i === 0} className={SPOTS[i].place} shape={SPOTS[i].shape} sizes={SPOTS[i].sizes} />
            ))}
          </div>
        )}
      </div>
    </section>
  );
};

/** Satu pulau yang sama di enam tahap. Di layar lebar, gambar mengikuti baris yang disorot. */
const Capabilities: React.FC = () => {
  const [active, setActive] = useState(0);
  return (
    <section className="section border-t border-line">
      <div className="wrap">
        <SectionHead title="Yang kami kerjakan di balik sebuah map" />
        <div className="grid gap-x-16 lg:grid-cols-[1fr_1.05fr]">
          <ul>
            {CAPABILITIES.map(([title, text, image], i) => (
              <li
                key={title}
                onPointerEnter={() => setActive(i)}
                className="grid gap-x-5 border-t border-line py-6 first:border-t-0 max-lg:grid-cols-[7rem_1fr] max-lg:items-center sm:max-lg:grid-cols-[14rem_1fr] lg:py-7"
              >
                <img src={image} alt="" width={1040} height={780} loading="lazy" className="aspect-[4/3] w-full rounded object-cover lg:hidden" />
                <div>
                  <h3 className={`h3 transition-[color,transform] duration-500 lg:text-[clamp(1.5rem,2.3vw,2.2rem)] ${active === i ? "lg:translate-x-3" : "lg:text-mid"}`}>{title}</h3>
                  <p className="mt-2 max-w-[44ch] leading-normal text-mid max-sm:text-base">{text}</p>
                </div>
              </li>
            ))}
          </ul>
          <div className="hidden lg:block">
            <div data-tilt className="tilt sticky top-[12vh]">
              <div className="relative aspect-[4/3.6] overflow-hidden rounded">
                {CAPABILITIES.map(([title, , image], i) => (
                  <img
                    key={title}
                    src={image}
                    alt=""
                    width={1040}
                    height={780}
                    loading="lazy"
                    className="absolute inset-0 h-full w-full object-cover transition-[opacity,transform] duration-700 [transition-timing-function:var(--out)]"
                    style={{ opacity: active === i ? 1 : 0, transform: active === i ? "none" : "scale(1.08)" }}
                  />
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

const GalleryPreview: React.FC = () => {
  const { data, error, reload } = useData<GalleryPage>("/api/gallery");
  const { all } = useFeatured(4);
  return (
    <section className="section border-t border-line">
      <div className="wrap">
        <SectionHead title="Terbaru dari galeri">
          <Link href="/galeri" className="link">
            Buka galeri <ArrowRight className="h-5 w-5" aria-hidden="true" />
          </Link>
        </SectionHead>
        {error && !data ? (
          <LoadError message={error} onRetry={reload} />
        ) : !data ? (
          <div className="skeleton h-96" />
        ) : data.posts.length > 0 ? (
          <GalleryWall posts={data.posts.slice(0, 5)} />
        ) : (
          <GalleryEmpty projects={all} />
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
  const lowest = Math.min(...services.filter((s) => s.priceKind !== "custom").map((s) => s.priceMin));
  return (
    <section className="silver section">
      <div className="wrap">
        <SectionHead title={Number.isFinite(lowest) ? `Layanan mulai ${rupiah(lowest)}` : "Layanan dan harga"}>
          <Link href="/layanan" className="link">
            Rincian semua layanan <ArrowRight className="h-5 w-5" aria-hidden="true" />
          </Link>
        </SectionHead>
        {error && !data && <LoadError message={error} onRetry={reload} />}
        <ul className="border-t border-line">
          {list.map((s) => (
            <li key={s.id} className="border-b border-line">
              <Link
                href={`/layanan#${s.id}`}
                className="group relative isolate grid gap-x-8 gap-y-1 py-6 transition-[padding,color] duration-500 [transition-timing-function:var(--out)] before:absolute before:inset-y-0 before:-left-4 before:-right-4 before:-z-10 before:origin-bottom before:scale-y-0 before:rounded before:bg-ink before:transition-transform before:duration-500 before:[transition-timing-function:var(--out)] hover:pl-4 hover:text-white hover:before:scale-y-100 md:grid-cols-[1fr_auto_auto] md:items-center lg:py-7"
              >
                <span className="flex flex-wrap items-center gap-x-4 gap-y-1">
                  <span className="big text-[clamp(1.5rem,2.9vw,2.7rem)]">{s.title}</span>
                  {s.label && <span className="rounded bg-blue px-2.5 py-1 text-[0.85rem] font-semibold leading-none text-white">{s.label}</span>}
                </span>
                <span className="text-lg font-semibold tabular-nums">{priceText(s)}</span>
                <ArrowRight className="go hidden h-6 w-6 transition-transform duration-500 md:block" aria-hidden="true" />
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
};

export const Closing: React.FC = () => {
  const discord = useSite().data?.settings.discord;
  return (
    <section className="grow relative isolate overflow-hidden">
      <img src={gameWide} alt="" width={1600} height={900} loading="lazy" className="absolute inset-0 -z-20 h-full w-full object-cover object-[50%_30%]" />
      <div className="absolute inset-0 -z-10 bg-gradient-to-t from-ink via-ink/60 to-ink/20" />
      <div className="wrap flex min-h-[88svh] flex-col justify-end py-20 lg:py-28">
        <h2 className="h1 max-w-[9em]">Punya ide map? Kita bangun.</h2>
        <div className="mt-8 flex flex-wrap gap-3">
          <Link href="/kontak#order" data-magnetic className="btn btn-main">
            Order map
          </Link>
          {discord && (
            <a href={discord} target="_blank" rel="noopener noreferrer" data-magnetic className="btn btn-line bg-ink/50">
              Ngobrol di Discord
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
  const settings = useSite().data?.settings;
  return (
    <>
      <Hero />
      <Featured />
      <Capabilities />
      <GalleryPreview />
      <Prices />
      {settings && (
        <section className="section">
          <div className="wrap">
            <h2 className="sr-only">{settings.introTitle}</h2>
            <InkText className="big max-w-[21em] text-[clamp(1.6rem,3.5vw,3.3rem)] !leading-[1.16]">{settings.introText}</InkText>
            <Link href="/tentang" className="link mt-10">
              Tentang studio <ArrowRight className="h-5 w-5" aria-hidden="true" />
            </Link>
          </div>
        </section>
      )}
      <Closing />
    </>
  );
};
