import React, { useState } from "react";
import { MAP_CATEGORIES } from "../../shared/content";
import type { LiveMap } from "../../shared/content";
import { Filter } from "@/components/Filter";
import { LoadError, PageHead } from "@/components/Layout";
import { MapCard, MapSkeleton } from "@/components/MapCard";
import { useData } from "@/lib/api";
import { usePageMeta } from "@/lib/router";

export const Portfolio: React.FC = () => {
  usePageMeta(
    "Portofolio Map Roblox | Joverse Studio",
    "Map Roblox buatan Joverse Studio lengkap dengan jumlah kunjungan dan rating langsung dari Roblox."
  );
  const { data, error, reload } = useData<{ maps: LiveMap[] }>("/api/roblox");
  const [category, setCategory] = useState("");
  const maps = data?.maps ?? [];

  return (
    <>
      <PageHead title="Portofolio">
        Semua map ini bisa dicek langsung di Roblox. Jumlah kunjungan dan ratingnya diambil dari Roblox.
      </PageHead>
      <div className="wrap pb-24">
        <Filter options={MAP_CATEGORIES.filter((c) => maps.some((m) => m.category === c))} value={category} onChange={setCategory} />
        {error && !data ? (
          <LoadError message={error} onRetry={reload} />
        ) : (
          <div className="grid gap-x-8 gap-y-14 md:grid-cols-2">
            {data
              ? maps.filter((m) => !category || m.category === category).map((m) => <MapCard key={m.id} map={m} />)
              : [1, 2, 3, 4].map((n) => <MapSkeleton key={n} />)}
          </div>
        )}
      </div>
    </>
  );
};
