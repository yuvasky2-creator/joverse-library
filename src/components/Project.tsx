import React, { useState } from "react";
import { ArrowRight } from "lucide-react";
import type { LiveMap } from "../../shared/content";
import { compact } from "@/lib/format";
import { renderFor } from "@/lib/renders";
import { Link } from "@/lib/router";

export const projectPath = (map: LiveMap) => `/portofolio/${map.id.toLowerCase()}`;
const sharedName = (map: LiveMap) => `map-${map.id.replace(/[^\w-]/g, "")}`;

/** Screenshot asli dari Roblox. Bila belum ada, ilustrasi maket sesuai kategorinya. */
export const ProjectImage: React.FC<{ map: LiveMap; eager?: boolean }> = ({ map, eager }) => {
  const [failed, setFailed] = useState(false);
  const photo = failed ? undefined : map.images[0];
  return (
    <div className="tilt" data-tilt>
      <div
        className="tilt-body relative aspect-video bg-bg/60"
        style={{ viewTransitionName: sharedName(map) } as React.CSSProperties}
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
          <span className="absolute left-4 top-3 text-sm text-mid">Ilustrasi, screenshot menyusul</span>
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

const Status: React.FC<{ map: LiveMap }> = ({ map }) => (
  <span className="flex items-center gap-2 whitespace-nowrap text-sm text-mid">
    <span className={`h-2 w-2 rounded-full ${map.status === "published" ? "bg-green" : "bg-white/40"}`} aria-hidden="true" />
    {map.status === "published" ? "Bisa dimainkan" : "Dalam pengembangan"}
  </span>
);

/** Kartu map. `wide` menaruh teks di samping gambar pada layar lebar. */
export const ProjectCard: React.FC<{ map: LiveMap; eager?: boolean; wide?: boolean; className?: string }> = ({
  map,
  eager,
  wide,
  className = "",
}) => (
  <article className={`panel panel-link relative flex flex-col overflow-hidden ${wide ? "xl:flex-row" : ""} ${className}`}>
    <div className={wide ? "xl:w-[62%]" : ""}>
      <ProjectImage map={map} eager={eager} />
    </div>
    <div className={`flex flex-1 flex-col p-5 lg:p-6 ${wide ? "xl:justify-center xl:p-8" : ""}`}>
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
        <p className="text-sm font-semibold text-mid">{map.category}</p>
        <Status map={map} />
      </div>
      <h3 className="h3 mt-2.5">
        <Link href={projectPath(map)} className="after:absolute after:inset-0 after:rounded-[14px]">
          {map.title}
        </Link>
      </h3>
      <p className={`mt-2.5 leading-relaxed text-mid ${wide ? "" : "line-clamp-2"}`}>{map.description}</p>
      <div className={`flex items-end justify-between gap-4 pt-5 ${wide ? "" : "mt-auto"}`}>
        <dl className="flex flex-wrap gap-x-7 gap-y-2">
          {map.status === "published" &&
            projectStats(map).map(([label, value]) => (
              <div key={label} className="flex flex-col-reverse">
                <dt className="text-sm text-mid">{label}</dt>
                <dd className="font-display text-lg font-semibold tabular-nums tracking-tight">{value}</dd>
              </div>
            ))}
        </dl>
        <ArrowRight className="mb-1 h-5 w-5 shrink-0 text-mid" aria-hidden="true" />
      </div>
    </div>
  </article>
);

export const ProjectSkeleton: React.FC = () => <div aria-hidden="true" className="panel aspect-[4/5] animate-pulse" />;
