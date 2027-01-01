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
    [String(services.length), "jenis layanan", services.length > 0 && visits === 0],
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
    <section aria-label="Joverse Studio" className="wrap grid items-center gap-x-8 pb-10 pt-24 lg:min-h-[min(100svh,58rem)] lg:grid-cols-[1.08fr_1fr] lg:pb-14 lg:pt-28">
      <Emblem className="mx-auto w-full max-w-[19rem] sm:max-w-[24rem] lg:order-2 lg:max-w-none" />
      <div>
        <h1 className="h-hero min-h-[3.15em] sm:min-h-[2.1em] lg:min-h-[3.15em]">{title && <SplitText>{title}</SplitText>}</h1>
        <div className="mt-5 min-h-[11.5rem] sm:min-h-[9rem]">
          {title && (
            <>
              <p className="lead enter max-w-[46ch] text-mid">{settings?.heroText}</p>
              <div className="enter mt-7 flex flex-wrap gap-3 max-sm:[&>*]:flex-1" style={{ "--i": 1 } as React.CSSProperties}>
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
        <dl className="mt-8 flex min-h-[4rem] justify-between gap-x-4 sm:justify-start sm:gap-x-9 border-t border-line pt-6">
          {numbers.map(([value, label]) => (
            <div key={label} className="flex flex-col-reverse justify-end">
              <dt className="text-[0.8rem] leading-snug text-mid sm:text-[0.9rem]">{label}</dt>
              <dd className="whitespace-nowrap text-lg font-bold tabular-nums sm:text-2xl">{value}</dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
};
