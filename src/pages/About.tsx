import React from "react";
import detail from "@/assets/world/detail-wide.webp";
import { Reviews } from "@/components/Reviews";
import { LoadError, PageHead, SectionHead } from "@/components/Text";
import { useProjects, useSite } from "@/lib/data";
import { compact } from "@/lib/format";
import { usePageMeta } from "@/lib/router";
import { Closing } from "./Home";

const STEPS = [
  ["Buka ticket", "Masuk ke Discord Joverse Studio dan buka ticket order."],
  ["Brief dan harga", "Bahas ukuran map, referensi, dan aset. Harga disepakati di sini."],
  ["Pengerjaan", "Map dibangun di Roblox Studio, progresnya dikabari lewat ticket."],
  ["Serah terima", "Review akhir, optimasi performa, lalu map diserahkan."],
];

export const About: React.FC = () => {
  usePageMeta("Tentang Studio | Joverse Studio", "Kenalan dengan Joverse Studio, studio pembuatan map dan aset Roblox, dan cara kami mengerjakan order.");
  const { data, error, reload } = useSite();
  const released = (useProjects().data?.projects ?? []).filter((p) => p.released);
  const visits = released.reduce((n, p) => n + (p.live?.visits ?? 0), 0);
  const settings = data?.settings;

  return (
    <>
      <PageHead title={settings?.introTitle ?? "Tentang studio"} />
      <div className="grow overflow-hidden">
        <img src={detail} alt="" width={1600} height={900} className="h-[52svh] w-full object-cover lg:h-[78svh]" />
      </div>
      <section className="section">
        <div className="wrap grid gap-x-16 gap-y-12 lg:grid-cols-[1.5fr_1fr]">
          {error && !data ? (
            <LoadError message={error} onRetry={reload} />
          ) : (
            <p className="max-w-[34em] whitespace-pre-line text-[clamp(1.25rem,2vw,1.75rem)] leading-[1.45]">{settings?.introText}</p>
          )}
          <dl className="grid content-start gap-8 sm:grid-cols-2 lg:grid-cols-1">
            {released.length > 0 && (
              <div className="flex flex-col-reverse">
                <dt className="text-mid">map sudah rilis di Roblox</dt>
                <dd className="h1 font-bold tabular-nums [font-stretch:125%]">{released.length}</dd>
              </div>
            )}
            {visits > 0 && (
              <div className="flex flex-col-reverse">
                <dt className="text-mid">kunjungan pemain, data langsung Roblox</dt>
                <dd className="h1 whitespace-nowrap font-bold tabular-nums [font-stretch:125%]">{compact(visits)}</dd>
              </div>
            )}
          </dl>
        </div>
      </section>
      <section className="silver section">
        <div className="wrap">
          <SectionHead title="Dari ticket sampai map jadi" />
          <ol className="grid gap-x-10 gap-y-10 sm:grid-cols-2 lg:grid-cols-4">
            {STEPS.map(([title, text], i) => (
              <li key={title} className="rise border-t-2 border-text pt-5">
                <h3 className="h3">
                  {i + 1}. {title}
                </h3>
                <p className="mt-3 text-mid">{text}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>
      <Reviews />
      <Closing />
    </>
  );
};
