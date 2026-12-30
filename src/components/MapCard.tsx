import React, { useState } from "react";
import { ArrowUpRight, Lock } from "lucide-react";
import type { LiveMap } from "../../shared/content";
import { compact } from "@/lib/format";

export const MapImage: React.FC<{ map: LiveMap; eager?: boolean; className?: string }> = ({
  map,
  eager,
  className = "",
}) => {
  const [failed, setFailed] = useState(false);
  return (
    <div className={`relative aspect-video overflow-hidden bg-raised ${className}`}>
      {map.image && !failed ? (
        <img
          src={map.image}
          alt={`Tampilan map ${map.title}`}
          width={768}
          height={432}
          loading={eager ? "eager" : "lazy"}
          decoding="async"
          onError={() => setFailed(true)}
          className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 group-hover:scale-[1.03]"
        />
      ) : (
        <div
          aria-hidden="true"
          className="flex h-full items-end bg-gradient-to-br from-white/10 to-transparent p-5 font-display text-2xl font-semibold leading-tight text-white/25"
        >
          {map.title}
        </div>
      )}
    </div>
  );
};

/** Hanya angka yang benar-benar didapat dari Roblox yang ditampilkan. */
export const MapStats: React.FC<{ map: LiveMap }> = ({ map }) => {
  if (map.status === "private") {
    return (
      <p className="flex items-center gap-2 text-sm font-semibold text-mid">
        <Lock className="h-4 w-4" aria-hidden="true" /> Masih dalam pengembangan
      </p>
    );
  }
  const stats = [
    map.visits !== null && ["kunjungan", compact(map.visits)],
    map.likePercent !== null && ["suka", `${map.likePercent}%`],
    map.playing !== null && ["sedang main", compact(map.playing)],
  ].filter((s): s is string[] => Boolean(s));
  if (stats.length === 0) return null;
  return (
    <dl className="flex flex-wrap gap-x-5 gap-y-1 text-sm">
      {stats.map(([label, value]) => (
        <div key={label} className="flex flex-row-reverse items-baseline gap-1.5">
          <dt className="text-mid">{label}</dt>
          <dd className="font-bold tabular-nums">{value}</dd>
        </div>
      ))}
    </dl>
  );
};

export const MapCard: React.FC<{ map: LiveMap; large?: boolean }> = ({ map, large }) => {
  const isPublic = map.status === "published";
  return (
    <article className="group relative flex h-full flex-col">
      <MapImage map={map} eager={large} className={`rounded-2xl ${large ? "lg:aspect-auto lg:min-h-[22rem] lg:flex-1" : ""}`} />
      <div className={`flex flex-col pt-5 ${large ? "" : "flex-1"}`}>
        <p className="text-sm font-semibold text-mid">{map.category}</p>
        <h3 className={`mt-1 leading-snug tracking-tight ${large ? "text-2xl md:text-3xl" : "text-xl"}`}>
          {isPublic ? (
            <a
              href={map.url}
              target="_blank"
              rel="noopener noreferrer"
              className="after:absolute after:inset-0 after:rounded-2xl group-hover:underline group-hover:decoration-green group-hover:underline-offset-4"
            >
              {map.title}
              <ArrowUpRight className="ml-1 inline h-5 w-5 text-mid" aria-hidden="true" />
              <span className="sr-only"> (buka di Roblox)</span>
            </a>
          ) : (
            map.title
          )}
        </h3>
        <p className="mb-4 mt-2 max-w-[62ch] text-[0.95rem] leading-relaxed text-mid">{map.description}</p>
        <div className="mt-auto">
          <MapStats map={map} />
        </div>
      </div>
    </article>
  );
};

export const MapSkeleton: React.FC = () => (
  <div aria-hidden="true" className="animate-pulse">
    <div className="aspect-video rounded-2xl bg-raised" />
    <div className="mt-5 h-6 w-2/3 rounded bg-raised" />
    <div className="mt-3 h-4 w-full rounded bg-raised" />
  </div>
);
