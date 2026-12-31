import React, { useState } from "react";
import { ArrowUpRight } from "lucide-react";
import type { Project } from "../../shared/content";
import { PhotoStory } from "@/components/Photos";
import { Picture, ProjectTile } from "@/components/Project";
import { LoadError, PageHead, SplitText } from "@/components/Text";
import { useData } from "@/lib/api";
import { useProjects } from "@/lib/data";
import { compact } from "@/lib/format";
import { transition } from "@/lib/motion";
import { Link, usePageMeta } from "@/lib/router";

const RHYTHM = [
  { place: "lg:col-span-12", shape: "aspect-video lg:aspect-[21/9]", sizes: "92vw" },
  { place: "lg:col-span-5", shape: "aspect-[4/3]", sizes: "(min-width: 1024px) 40vw, 92vw" },
  { place: "lg:col-span-7 lg:pt-40", shape: "aspect-video", sizes: "(min-width: 1024px) 56vw, 92vw" },
  { place: "lg:col-span-7", shape: "aspect-video", sizes: "(min-width: 1024px) 56vw, 92vw" },
  { place: "lg:col-span-5 lg:pt-40", shape: "aspect-[4/3]", sizes: "(min-width: 1024px) 40vw, 92vw" },
];

export const Portfolio: React.FC = () => {
  usePageMeta("Portofolio Map Roblox | Joverse Studio", "Project map Roblox yang dikerjakan Joverse Studio, lengkap dengan data kunjungan langsung dari Roblox.");
  const { data, error, reload } = useProjects();
  const [filter, setFilter] = useState("");
  const all = data?.projects ?? [];
  const categories = [...new Set(all.map((p) => p.category))];
  const shown = all.filter((p) => !filter || p.category === filter);

  return (
    <>
      <PageHead title="Portofolio">Setiap project bisa dibuka untuk melihat foto dan detail pengerjaannya. Angka kunjungan diambil langsung dari Roblox.</PageHead>
      <div className="wrap pb-28">
        <h2 className="sr-only">Daftar karya</h2>
        {categories.length > 1 && (
          <div role="group" aria-label="Saring kategori" className="mb-12 flex flex-wrap gap-2">
            {["", ...categories].map((c) => (
              <button key={c} type="button" className="chip" aria-pressed={filter === c} onClick={() => transition(() => setFilter(c))}>
                {c || "Semua"}
              </button>
            ))}
          </div>
        )}
        {error && !data ? (
          <LoadError message={error} onRetry={reload} />
        ) : !data ? (
          <div className="skeleton aspect-video lg:aspect-[21/9]" />
        ) : all.length === 0 ? (
          <div className="blocks rounded p-8 lg:p-14">
            <h2 className="h2 max-w-[14em]">Project pertama sedang disiapkan</h2>
            <p className="mt-4 text-text/80">Halaman ini terisi begitu studio menayangkannya.</p>
          </div>
        ) : (
          <div className="grid gap-x-10 gap-y-20 lg:grid-cols-12 lg:gap-y-28">
            {shown.map((p, i) => {
              const spot = RHYTHM[i % RHYTHM.length];
              return <ProjectTile key={p.slug} project={p} big={i % 5 === 0} eager={i === 0} className={spot.place} shape={spot.shape} sizes={spot.sizes} />;
            })}
          </div>
        )}
      </div>
    </>
  );
};

export const ProjectPage: React.FC<{ slug: string }> = ({ slug }) => {
  const preview = new URLSearchParams(location.search).get("pratinjau") === "1";
  const { data, error, reload } = useData<{ project: Project }>(`/api/portfolio?slug=${slug}${preview ? "&preview=1" : ""}`);
  // Data ringkas dari daftar dipakai dulu supaya gambar sampul langsung tersambung.
  const card = useProjects().data?.projects.find((p) => p.slug === slug);
  const full = data?.project;
  const p = full ?? card;
  usePageMeta(`${p?.title ?? "Project"} | Joverse Studio`, p?.description ?? "Project Joverse Studio.", Boolean(p) && !preview);

  if (!p) {
    return (
      <div className="wrap min-h-[70svh] pb-28 pt-36">
        {error ? (
          <>
            <h1 className="h1 mb-10">Project tidak ditemukan</h1>
            <LoadError message={error} onRetry={reload} />
          </>
        ) : (
          <div className="skeleton h-[60svh]" />
        )}
      </div>
    );
  }

  const facts: [string, string][] = [
    ["Kategori", p.category],
    ["Status", p.released ? "Selesai dan rilis" : "Dalam pengerjaan"],
    ...(p.live?.visits != null ? ([["Kunjungan", compact(p.live.visits)]] as [string, string][]) : []),
    ...(p.live?.playing ? ([["Sedang bermain", compact(p.live.playing)]] as [string, string][]) : []),
    ...(p.live?.likePercent != null ? ([["Disukai", `${p.live.likePercent}%`]] as [string, string][]) : []),
    ...(full?.facts ?? []).map((f): [string, string] => [f.label, f.value]),
  ];
  const roblox = p.link.includes("roblox.com");

  return (
    <article>
      <header className="relative isolate overflow-hidden pt-[44svh] lg:pt-[62svh]">
        <div className="absolute inset-x-0 top-0 -z-20 h-[56svh] lg:h-[82svh] [&_img]:h-full [&_img]:w-full [&_img]:object-cover">
          <Picture photo={p.cover} alt="" sizes="100vw" eager cover />
        </div>
        <div className="absolute inset-x-0 top-0 -z-10 h-[57svh] bg-gradient-to-t from-ink via-ink/30 via-45% to-ink/25 lg:h-[83svh]" />
        <div className="wrap pb-6">
          {preview && full && !full.published && <p className="mb-4 inline-block rounded bg-amber px-3 py-1 font-semibold text-ink">Pratinjau draf</p>}
          <h1 className="h1 max-w-[11em] break-words">
            <SplitText>{p.title}</SplitText>
          </h1>
          <p className="lead enter mt-6 max-w-[54ch] text-text/90">{p.description}</p>
        </div>
      </header>

      <div className="wrap grid gap-x-16 gap-y-12 py-16 lg:grid-cols-[1.5fr_1fr] lg:py-24">
        <div>
          <h2 className="h3">Pengerjaan</h2>
          <p className="lead mt-4 max-w-[58ch] whitespace-pre-line text-text/85">
            {full?.development || `Kategori ${p.category.toLowerCase()} yang ${p.released ? "sudah bisa dimainkan di Roblox" : "masih dikerjakan studio"}.`}
          </p>
          {p.link && (
            <a href={p.link} target="_blank" rel="noopener noreferrer" data-magnetic className="btn btn-main mt-8">
              {roblox ? "Mainkan di Roblox" : "Buka project"} <ArrowUpRight className="h-5 w-5" aria-hidden="true" />
            </a>
          )}
        </div>
        <dl className="self-start border-t border-line">
          {facts.map(([label, value]) => (
            <div key={label} className="flex justify-between gap-6 border-b border-line py-3.5">
              <dt className="text-mid">{label}</dt>
              <dd className="text-right font-semibold tabular-nums">{value}</dd>
            </div>
          ))}
        </dl>
      </div>

      {full && full.photos.length > 0 && (
        <section className="wrap pb-24" aria-label="Foto project">
          <PhotoStory photos={full.photos} title={p.title} />
        </section>
      )}

      {full?.next && (
        <Link href={`/portofolio/${full.next.slug}`} className="silver group block">
          <span className="wrap flex min-h-[16rem] flex-col justify-center py-14 lg:min-h-[22rem]">
            <span className="text-mid">Project berikutnya</span>
            <span className="h1 big mt-2 block max-w-[12em] break-words transition-transform duration-700 [transition-timing-function:var(--out)] group-hover:translate-x-4">
              {full.next.title}
            </span>
          </span>
        </Link>
      )}
    </article>
  );
};
