import React, { useState } from "react";
import { MAP_CATEGORIES } from "../../shared/content";
import { Filter } from "@/components/Filter";
import { LoadError, PageHead } from "@/components/Layout";
import { ProjectRow, ProjectSkeleton } from "@/components/Project";
import { transition } from "@/lib/motion";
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

  return (
    <>
      <PageHead title="Portofolio">
        Semua map ini bisa dicek langsung di Roblox. Jumlah kunjungan dan ratingnya diambil dari Roblox.
      </PageHead>
      <div className="wrap pb-32">
        <Filter
          options={MAP_CATEGORIES.filter((c) => maps.some((m) => m.category === c))}
          value={category}
          onChange={(c) => transition(() => setCategory(c))}
        />
        {error && !data ? (
          <LoadError message={error} onRetry={reload} />
        ) : (
          <div className="space-y-20 lg:space-y-32">
            {data
              ? maps
                  .filter((m) => !category || m.category === category)
                  .map((m, i) => <ProjectRow key={m.id} map={m} flip={i % 2 === 1} eager={i === 0} />)
              : [1, 2].map((n) => <ProjectSkeleton key={n} />)}
          </div>
        )}
      </div>
    </>
  );
};
