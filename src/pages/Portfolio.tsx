import React, { useState } from "react";
import { MAP_CATEGORIES } from "../../shared/content";
import { Filter } from "@/components/Filter";
import { LoadError, PageHead, StatStrip } from "@/components/Layout";
import { ProjectCard, ProjectSkeleton } from "@/components/Project";
import { transition } from "@/lib/motion";
import { compact } from "@/lib/format";
import { useMaps } from "@/lib/photos";
import { usePageMeta } from "@/lib/router";

export const Portfolio: React.FC = () => {
  usePageMeta(
    "Portofolio Map Roblox | Joverse Studio",
    "Map Roblox buatan Joverse Studio lengkap dengan jumlah kunjungan dan rating langsung dari Roblox."
  );
  const { data, error, reload } = useMaps();
  const [category, setCategory] = useState("");
  const maps = data?.maps ?? [];
  const shown = maps.filter((m) => !category || m.category === category);
  const live = maps.filter((m) => m.status === "published");
  const sum = (key: "visits" | "playing") => live.reduce((total, m) => total + (m[key] ?? 0), 0);

  return (
    <>
      <PageHead title="Portofolio">
        Semua map ini bisa dicek langsung di Roblox. Jumlah kunjungan dan ratingnya diambil dari Roblox.
      </PageHead>
      <div className="wrap pb-24">
        <StatStrip
          className="mb-8"
          stats={[
            ["total map", data ? String(maps.length) : "–"],
            ["bisa dimainkan", data ? String(live.length) : "–"],
            ["total kunjungan", sum("visits") ? compact(sum("visits")) : "–"],
            ["sedang main", data ? compact(sum("playing")) : "–"],
          ]}
        />
        <Filter
          options={MAP_CATEGORIES.filter((c) => maps.some((m) => m.category === c))}
          value={category}
          onChange={(c) => transition(() => setCategory(c))}
        />
        {error && !data ? (
          <LoadError message={error} onRetry={reload} />
        ) : (
          <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
            {data
              ? shown.map((m, i) => {
                  // Kartu pertama melebar bila sisanya pas mengisi tiga kolom.
                  const wide = i === 0 && shown.length % 3 === 1;
                  return <ProjectCard key={m.id} map={m} eager={i < 2} wide={wide} className={wide ? "md:col-span-2 xl:col-span-3" : ""} />;
                })
              : [1, 2, 3].map((n) => <ProjectSkeleton key={n} />)}
          </div>
        )}
      </div>
    </>
  );
};
