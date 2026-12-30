import React, { useState } from "react";
import { ArrowRight } from "lucide-react";
import type { LiveMap } from "../../shared/content";
import { compact } from "@/lib/format";
import { renderFor } from "@/lib/renders";
import { Link } from "@/lib/router";

export const projectPath = (map: LiveMap) => `/portofolio/${map.id.toLowerCase()}`;
const sharedName = (map: LiveMap) => `map-${map.id.replace(/[^\w-]/g, "")}`;

/** Screenshot asli dari Roblox. Bila belum ada, ilustrasi maket sesuai kategorinya. */
export const ProjectImage: React.FC<{ map: LiveMap; eager?: boolean; shared?: boolean }> = ({ map, eager, shared = true }) => {
  const [failed, setFailed] = useState(false);
  const photo = failed ? undefined : map.images[0];
  return (
    <div className="tilt" data-tilt>
      <div
        className="tilt-body relative aspect-video rounded-[3px] bg-surface"
        style={shared ? ({ viewTransitionName: sharedName(map) } as React.CSSProperties) : undefined}
      >
        <img
          src={photo ?? renderFor(map.category)}
          alt={photo ? `Tampilan map ${map.title}` : `Ilustrasi ${map.category}, bukan screenshot map`}
          width={768}
          height={432}
          loading={eager ? "eager" : "lazy"}
          decoding="async"
          onError={() => setFailed(true)}
          className={`h-full w-full ${photo ? "object-cover" : "object-contain opacity-70"}`}
        />
        {!photo && (
          <span className="absolute bottom-3 left-4 text-sm text-mid">Ilustrasi, screenshot menyusul</span>
        )}
      </div>
    </div>
  );
};

/** Hanya angka yang benar-benar didapat dari Roblox yang ditampilkan. */
export const projectStats = (map: LiveMap): [string, string][] =>
  map.status === "private"
    ? [["Status", "Dalam pengembangan"]]
    : [
        map.visits !== null && ["Kunjungan", compact(map.visits)],
        map.likePercent !== null && ["Disukai", `${map.likePercent}%`],
        map.playing !== null && map.playing > 0 && ["Sedang main", compact(map.playing)],
      ].filter((s): s is [string, string] => Boolean(s));

export const ProjectRow: React.FC<{ map: LiveMap; flip?: boolean; eager?: boolean }> = ({ map, flip, eager }) => (
  <article className="grid items-end gap-x-12 gap-y-6 lg:grid-cols-12">
    <Link
      href={projectPath(map)}
      tabIndex={-1}
      aria-hidden="true"
      className={`unmask block lg:col-span-8 ${flip ? "lg:order-last" : ""}`}
    >
      <ProjectImage map={map} eager={eager} />
    </Link>
    <div className="rise lg:col-span-4 lg:pb-2">
      <p className="font-semibold text-mid">{map.category}</p>
      <h3 className="h3 mt-2">
        <Link href={projectPath(map)} className="hover:text-white/80">
          {map.title}
        </Link>
      </h3>
      <p className="mt-4 max-w-[46ch] leading-relaxed text-mid">{map.description}</p>
      <dl className="mt-6 flex flex-wrap gap-x-8 gap-y-3">
        {projectStats(map).map(([label, value]) => (
          <div key={label}>
            <dt className="text-sm text-mid">{label}</dt>
            <dd className="mt-0.5 font-display text-xl font-semibold tabular-nums tracking-tight">{value}</dd>
          </div>
        ))}
      </dl>
      <Link href={projectPath(map)} className="link mt-5" aria-label={`Lihat detail ${map.title}`}>
        Lihat detail <ArrowRight className="h-4 w-4" aria-hidden="true" />
      </Link>
    </div>
  </article>
);

export const ProjectSkeleton: React.FC = () => (
  <div aria-hidden="true" className="grid animate-pulse gap-x-12 gap-y-6 lg:grid-cols-12">
    <div className="aspect-video bg-surface lg:col-span-8" />
    <div className="space-y-4 self-end lg:col-span-4">
      <div className="h-8 w-3/4 bg-surface" />
      <div className="h-20 bg-surface" />
    </div>
  </div>
);
