import React, { useState } from "react";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import type { Project } from "../../shared/content";
import { PhotoStory } from "@/components/Photos";
import { Picture, ProjectTile } from "@/components/Project";
import { LoadError, PageHead, SplitText } from "@/components/Text";
import { useData } from "@/lib/api";
import { useProjects } from "@/lib/data";
import { compact } from "@/lib/format";
import { transition } from "@/lib/motion";
import { Link, usePageMeta } from "@/lib/router";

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
          <div role="group" aria-label="Saring kategori" className="mb-8 flex flex-wrap gap-2">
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
          <div className="skeleton h-96" />
        ) : all.length === 0 ? (
          <div className="panel p-8">
            <h2 className="h2 max-w-[14em]">Project pertama sedang disiapkan</h2>
            <p className="mt-4 text-text/80">Halaman ini terisi begitu studio menayangkannya.</p>
          </div>
        ) : (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {shown.map((p, i) => (
              <ProjectTile key={p.slug} project={p} eager={i < 3} />
            ))}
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
  // Sampul sudah tampil di atas.
  const photos = (full?.photos ?? []).filter((x) => x.url !== p.cover?.url);
  const roblox = p.link.includes("roblox.com");

  return (
    <article>
      <header className="wrap grid items-center gap-x-12 gap-y-7 pb-12 pt-28 lg:grid-cols-[1.45fr_1fr] lg:pb-16 lg:pt-32">
        {/* Sampul dari Roblox berisi judul map dan lebarnya 768 px, jadi tidak dipotong dan tidak dibentang penuh. */}
        <div className="shot aspect-video">
          <Picture photo={p.cover} alt="" category={p.category} sizes="(min-width: 1024px) 44rem, 92vw" eager cover />
        </div>
        <div>
          {preview && full && !full.published && <p className="mb-4 inline-block rounded bg-amber px-3 py-1 font-semibold text-ink">Pratinjau draf</p>}
          <h1 className="h2 break-words">
            <SplitText>{p.title}</SplitText>
          </h1>
          <p className="enter mt-3 text-mid">{p.description}</p>
          <dl className="panel mt-6 px-5 py-1.5">
            {facts.map(([label, value]) => (
              <div key={label} className="flex justify-between gap-6 border-t border-line py-2.5 first:border-t-0">
                <dt className="text-mid">{label}</dt>
                <dd className="text-right font-semibold tabular-nums">{value}</dd>
              </div>
            ))}
          </dl>
          {p.link && (
            <a href={p.link} target="_blank" rel="noopener noreferrer" className="btn btn-main mt-6 max-sm:w-full">
              {roblox ? "Mainkan di Roblox" : "Buka project"} <ArrowUpRight aria-hidden="true" />
            </a>
          )}
        </div>
      </header>

      {full?.development && (
        <section className="wrap pb-12 lg:pb-16">
          <h2 className="h3">Pengerjaan</h2>
          <p className="mt-3 max-w-[68ch] whitespace-pre-line text-mid">{full.development}</p>
        </section>
      )}

      {photos.length > 0 && (
        <section className="wrap pb-24" aria-label="Foto project">
          <PhotoStory photos={photos} title={p.title} />
        </section>
      )}

      {full?.next && (
        <div className="wrap pb-20 lg:pb-28">
          <Link href={`/portofolio/${full.next.slug}`} className="panel group flex items-center justify-between gap-6 p-6 lg:p-9">
            <span>
              <span className="text-mid">Project berikutnya</span>
              <span className="h2 mt-1 block break-words font-bold">{full.next.title}</span>
            </span>
            <ArrowRight className="go h-6 w-6 shrink-0 text-sky" aria-hidden="true" />
          </Link>
        </div>
      )}
    </article>
  );
};
