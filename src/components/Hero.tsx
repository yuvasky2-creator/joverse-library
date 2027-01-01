import React from "react";
import { ArrowRight } from "lucide-react";
import { useProjects, useSite } from "@/lib/data";
import { compact, rupiah } from "@/lib/format";
import { Link } from "@/lib/router";
import { Emblem } from "./Emblem";
import { SplitText } from "./Text";

/** Angka diambil dari data layanan dan project. Yang belum ada tidak ditampilkan. */
function useNumbers(): [string, string][] {
  const services = useSite().data?.services ?? [];
  const released = (useProjects().data?.projects ?? []).filter((p) => p.released);
  const visits = released.reduce((sum, p) => sum + (p.live?.visits ?? 0), 0);
  const prices = services.filter((s) => s.priceKind !== "custom").map((s) => s.priceMin);
  const all: [string, string, boolean][] = [
    [String(released.length), "map sudah rilis", released.length > 0],
    [compact(visits), "kunjungan di Roblox", visits > 0],
    [String(services.length), "jenis layanan", services.length > 0],
    [prices.length ? rupiah(Math.min(...prices)) : "", "harga mulai", prices.length > 0],
  ];
  return all.filter(([, , show]) => show).map(([value, label]) => [value, label]);
}

export const Hero: React.FC = () => {
  const { data, error } = useSite();
  const numbers = useNumbers();
  const settings = data?.settings;
  const title = settings?.heroTitle ?? (error ? "Joverse Studio" : "");

  return (
    <section aria-label="Joverse Studio" className="wrap pb-10 pt-24 lg:pb-14 lg:pt-28">
      <div className="grid items-center gap-x-12 lg:grid-cols-[1.25fr_1fr]">
        <Emblem className="mx-auto w-full max-w-[15rem] sm:max-w-[20rem] lg:order-2 lg:max-w-[28rem] 2xl:max-w-[33rem]" />
        <div>
          <h1 className="h-hero max-w-[12em] min-h-[3.2em] sm:min-h-[2.15em]">{title && <SplitText>{title}</SplitText>}</h1>
          <div className="mt-4 min-h-[11rem] sm:min-h-[8.5rem]">
            {title && (
              <>
                <p className="lead enter max-w-[46ch] text-mid">{settings?.heroText}</p>
                <div className="enter mt-6 flex flex-wrap gap-3 max-sm:[&>*]:flex-1" style={{ "--i": 1 } as React.CSSProperties}>
                  <Link href="/kontak#order" className="btn btn-main">
                    Order map <ArrowRight aria-hidden="true" />
                  </Link>
                  <Link href="/portofolio" className="btn btn-line">
                    Lihat portofolio
                  </Link>
                </div>
              </>
            )}
          </div>
        </div>
      </div>
      {/* Garis antar angka berasal dari celah 1 px di atas latar, jadi tetap rapi di 2 maupun 4 kolom. */}
      <dl className="mt-6 grid min-h-[5.5rem] grid-cols-2 gap-px overflow-hidden rounded-lg border border-line bg-line lg:mt-8 lg:auto-cols-fr lg:grid-flow-col lg:grid-cols-none">
        {numbers.map(([value, label]) => (
          <div key={label} className="flex flex-col-reverse justify-end bg-[#121214] px-4 py-4 sm:px-6 lg:py-5">
            <dt className="text-[0.85rem] text-mid sm:text-[0.9rem]">{label}</dt>
            <dd className="whitespace-nowrap text-xl font-bold tabular-nums lg:text-2xl">{value}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
};
