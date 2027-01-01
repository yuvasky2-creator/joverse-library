import React, { useEffect, useState } from "react";
import { ArrowRight, Check, ChevronDown } from "lucide-react";
import type { Service } from "../../shared/content";
import { Picture } from "@/components/Project";
import { LoadError, PageHead } from "@/components/Text";
import { serviceRender, useSite } from "@/lib/data";
import { priceText, span } from "@/lib/format";
import { Link, usePageMeta } from "@/lib/router";

const ServiceCard: React.FC<{ service: Service }> = ({ service: s }) => {
  const [open, setOpen] = useState(false);
  const render = serviceRender(s.id);
  return (
    <section id={s.id} aria-labelledby={`${s.id}-judul`} className="rise panel flex flex-col p-4 sm:p-6">
      <div className="flex gap-4 sm:gap-6">
        {(s.thumbnail || render) && (
          <div className="stage relative aspect-square w-[5.5rem] shrink-0 self-start overflow-hidden rounded sm:aspect-[5/4] sm:w-[11rem] [&_img]:h-full [&_img]:w-full [&_img]:object-cover">
            {s.thumbnail ? (
              <Picture photo={s.thumbnail} alt={s.title} sizes="11rem" />
            ) : (
              <img src={render} alt="" width={1100} height={900} loading="lazy" className="float !object-contain p-1.5" />
            )}
          </div>
        )}
        <div className="min-w-0 self-center">
          <h3 id={`${s.id}-judul`} className="h2 flex flex-wrap items-center gap-x-3 gap-y-1.5">
            {s.title}
            {s.label && <span className="rounded-full bg-accent px-2.5 py-1.5 text-[0.8rem] leading-none tracking-normal text-ink">{s.label}</span>}
          </h3>
          <p className="mt-1.5 whitespace-pre-line text-[0.95rem] text-mid">{s.description}</p>
        </div>
      </div>
      <div className="flex flex-1 flex-col">
        <dl className="mt-4 grid gap-2.5 sm:mt-5 sm:grid-cols-2">
          {(s.packages.length > 0 ? s.packages : [null]).map((pack) => (
            <div key={pack?.name ?? "harga"} className="rounded border border-line bg-ink/40 px-4 py-3">
              <dt className="text-[0.9rem] text-mid">{pack?.name ?? (s.priceKind === "range" ? "Kisaran harga" : "Harga")}</dt>
              <dd className="mt-0.5 font-bold tabular-nums">{pack ? span(pack.min, pack.max) : priceText(s)}</dd>
              {pack?.note && <dd className="mt-0.5 text-[0.9rem] text-mid">{pack.note}</dd>}
            </div>
          ))}
        </dl>

        {s.features.length > 0 && (
          <>
            {/* Di HP isi paket dilipat supaya daftar layanan tidak kepanjangan. */}
            <button type="button" aria-expanded={open} onClick={() => setOpen(!open)} className="mt-2 flex min-h-[3rem] w-full items-center justify-between font-semibold sm:hidden">
              Yang kamu dapat
              <ChevronDown className={`h-5 w-5 text-mid transition-transform ${open ? "rotate-180" : ""}`} aria-hidden="true" />
            </button>
            <ul className={`mt-1 gap-x-6 gap-y-2 pb-3 sm:mt-5 sm:grid sm:grid-cols-2 sm:pb-0 ${open ? "unfold grid" : "hidden"}`}>
              {s.features.map((f) => (
                <li key={f} className="flex gap-2.5 text-[0.95rem] leading-snug">
                  <Check className="mt-px h-[1.15rem] w-[1.15rem] shrink-0 text-sky" aria-hidden="true" />
                  {f}
                </li>
              ))}
            </ul>
          </>
        )}
        {s.delivery && (
          <p className="mt-4 text-[0.95rem]">
            <span className="text-mid">Pengerjaan:</span> <strong>{s.delivery}</strong>
          </p>
        )}
        {s.note && <p className="mt-3 max-w-[60ch] text-[0.95rem] text-mid">{s.note}</p>}
        <div className="mt-auto pt-4 sm:pt-6">
          <Link href={`/kontak?layanan=${s.id}#order`} className="btn btn-main max-sm:w-full">
            Order {s.title} <ArrowRight aria-hidden="true" />
          </Link>
        </div>
      </div>
    </section>
  );
};

export const Services: React.FC = () => {
  usePageMeta("Layanan dan Harga | Joverse Studio", "Harga jasa pembuatan map Roblox dari Joverse Studio, lengkap dengan isi paketnya. Bayar lewat QRIS.");
  const { data, error, reload } = useSite();
  const services = data?.services ?? [];
  const ready = services.length > 0;

  useEffect(() => {
    if (ready && location.hash) document.getElementById(location.hash.slice(1))?.scrollIntoView({ behavior: "instant" });
  }, [ready]);

  return (
    <>
      <PageHead title="Layanan dan harga">Harga akhir mengikuti ukuran map, jumlah checkpoint, sistem, dan aset yang dipakai.</PageHead>
      <div className="wrap pb-14 lg:pb-20">
        {error && !data && <LoadError message={error} onRetry={reload} />}
        {!data && !error && <div className="skeleton h-[70svh]" />}
        {data && !ready && <p className="h3 py-10">Daftar layanan sedang diperbarui. Tanyakan langsung lewat Discord.</p>}
        {ready && (
          <nav aria-label="Daftar layanan" className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-2 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:px-0">
            {services.map((s) => (
              <a key={s.id} href={`#${s.id}`} className="chip">
                {s.title}
              </a>
            ))}
          </nav>
        )}
        {data?.categories.map((name) => {
          const list = services.filter((s) => s.category === name);
          return (
            <div key={name}>
              <h2 className="h3 pb-3 pt-8">{name}</h2>
              <div className="grid gap-4 xl:grid-cols-2">
                {list.map((s) => (
                  <ServiceCard key={s.id} service={s} />
                ))}
              </div>
            </div>
          );
        })}
      </div>
    </>
  );
};
