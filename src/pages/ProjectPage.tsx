import React from "react";
import { ArrowLeft, ArrowRight, ArrowUpRight } from "lucide-react";
import { LoadError, PageHead } from "@/components/Layout";
import { PhotoWall } from "@/components/PhotoWall";
import { ProjectImage, projectPath, projectStats } from "@/components/Project";
import { goToOrder } from "@/lib/order";
import { toPhotos, useMaps } from "@/lib/photos";
import { Link, usePageMeta } from "@/lib/router";
import { useServices } from "@/lib/services";

export const ProjectPage: React.FC<{ id: string }> = ({ id }) => {
  const { data, error, reload } = useMaps();
  const services = useServices();
  const maps = data?.maps ?? [];
  const index = maps.findIndex((m) => m.id.toLowerCase() === id);
  const map = maps[index];
  usePageMeta(
    `${map?.title ?? "Portofolio"} | Joverse Studio`,
    map?.description ?? "Detail map Roblox buatan Joverse Studio.",
    !data || Boolean(map)
  );

  if (error && !data) {
    return (
      <div className="wrap py-24">
        <LoadError message={error} onRetry={reload} />
      </div>
    );
  }
  if (!data) return <div className="wrap min-h-screen py-24 text-mid">Memuat...</div>;
  if (!map) {
    return (
      <>
        <PageHead title="Map tidak ditemukan">Map ini mungkin sudah tidak ada di portofolio.</PageHead>
        <div className="wrap pb-24">
          <Link href="/portofolio" className="btn btn-main">
            Semua map
          </Link>
        </div>
      </>
    );
  }

  const service = services.find((s) => s.title === map.category);
  const more = toPhotos([], [map]).slice(1);
  const next = maps[(index + 1) % maps.length];

  return (
    <article>
      <div className="wrap pt-10 md:pt-16">
        <Link href="/portofolio" className="inline-flex min-h-[2.75rem] items-center gap-2 font-semibold text-mid hover:text-text">
          <ArrowLeft className="h-4 w-4" aria-hidden="true" /> Portofolio
        </Link>
        <h1 className="h2 mt-4 max-w-[16em]">{map.title}</h1>
        <div className="mt-10 grid gap-x-12 gap-y-10 lg:mt-14 lg:grid-cols-12">
          <div className="lg:col-span-8">
            <ProjectImage key={map.id} map={map} eager />
          </div>
          <div className="lg:col-span-4">
            <p className="text-lg leading-relaxed">{map.description}</p>
            <dl className="mt-8 border-b border-line">
              {[["Jenis", map.category], ...projectStats(map)].map(([label, value]) => (
                <div key={label} className="flex items-baseline justify-between gap-4 border-t border-line py-4">
                  <dt className="text-mid">{label}</dt>
                  <dd className="text-right font-display text-lg font-semibold tabular-nums tracking-tight">{value}</dd>
                </div>
              ))}
            </dl>
            {map.status === "published" && (
              <a href={map.url} target="_blank" rel="noopener noreferrer" className="btn btn-main mt-8 w-full">
                Main di Roblox <ArrowUpRight className="h-5 w-5" aria-hidden="true" />
              </a>
            )}
          </div>
        </div>
      </div>

      {more.length > 0 && (
        <section className="wrap pt-24">
          <h2 className="h3 mb-10">Gambar lainnya</h2>
          <PhotoWall photos={more} />
        </section>
      )}

      {service && (
        <section className="wrap pt-24 lg:pt-32">
          <div className="grid gap-x-16 gap-y-8 border-t border-line pt-12 lg:grid-cols-[1fr_1.45fr]">
            <div>
              <h2 className="h3">Mau map seperti ini?</h2>
              <p className="mt-3 text-mid">
                {service.title}, <span className="tabular-nums">{service.fullRange}</span>
              </p>
              <button type="button" className="btn btn-line mt-6" onClick={() => goToOrder(service.id)}>
                Order {service.title}
              </button>
            </div>
            <ul className="grid gap-x-10 sm:grid-cols-2">
              {service.features.map((f) => (
                <li key={f} className="border-t border-line py-4 leading-relaxed">
                  {f}
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}

      {next && next !== map && (
        <Link href={projectPath(next)} className="group mt-24 block border-t border-line lg:mt-32">
          <span className="wrap flex items-center justify-between gap-6 py-14 lg:py-20">
            <span>
              <span className="text-mid">Map berikutnya</span>
              <span className="h2 mt-2 block font-display font-semibold">{next.title}</span>
            </span>
            <ArrowRight className="h-10 w-10 shrink-0 transition-transform duration-500 group-hover:translate-x-3" aria-hidden="true" />
          </span>
        </Link>
      )}
    </article>
  );
};
