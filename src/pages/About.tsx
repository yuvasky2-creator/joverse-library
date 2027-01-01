import React from "react";
import art from "@/assets/brand/logo-art.webp";
import { Reviews } from "@/components/Reviews";
import { LoadError, SectionHead, SplitText } from "@/components/Text";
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
  const numbers = [
    ...(released.length > 0 ? [[String(released.length), "map sudah rilis"]] : []),
    ...(visits > 0 ? [[compact(visits), "kunjungan di Roblox"]] : []),
  ];

  return (
    <>
      <div className="wrap grid items-center gap-x-12 pb-10 pt-28 lg:grid-cols-[1.3fr_1fr] lg:pb-12">
        <div>
          <h1 className="h1 max-w-[14em]">
            <SplitText>{settings?.introTitle ?? "Tentang studio"}</SplitText>
          </h1>
          {error && !data ? (
            <div className="mt-6">
              <LoadError message={error} onRetry={reload} />
            </div>
          ) : (
            <p className="lead mt-5 min-h-[6rem] max-w-[56ch] whitespace-pre-line text-mid">{settings?.introText}</p>
          )}
          <dl className="mt-6 grid max-w-[34rem] grid-cols-2 gap-3">
            {numbers.map(([value, label]) => (
              <div key={label} className="panel flex flex-col-reverse justify-end p-4 sm:p-5">
                <dt className="text-[0.95rem] text-mid">{label}</dt>
                <dd className="text-2xl font-bold tabular-nums">{value}</dd>
              </div>
            ))}
          </dl>
        </div>
        <div className="shot depart mx-auto w-full max-w-[26rem] max-lg:mt-10">
          <img src={art} alt="Logo Joverse Studio" width={1024} height={1024} className="block h-auto w-full" />
        </div>
      </div>
      <section className="section border-t border-line">
        <div className="wrap">
          <SectionHead title="Dari ticket sampai map jadi" />
          <ol className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {STEPS.map(([title, text], i) => (
              <li key={title} className="panel rise p-5">
                <span className="grid h-10 w-10 place-items-center rounded-full bg-accent/10 font-bold text-sky" aria-hidden="true">
                  {i + 1}
                </span>
                <h3 className="h3 mt-4">{title}</h3>
                <p className="mt-2 text-mid">{text}</p>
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
