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
  const hasImage = Boolean(s.thumbnail || render);
  return (
    <section id={s.id} aria-labelledby={`${s.id}-judul`} className={`panel grid p-2.5 ${hasImage ? "lg:grid-cols-[1fr_1.45fr]" : ""}`}>
      {hasImage && (
        <div className="stage relative grid aspect-[16/10] place-items-center overflow-hidden rounded lg:aspect-auto lg:h-full [&_img]:h-full [&_img]:w-full [&_img]:object-cover">
          {s.thumbnail ? (
            <Picture photo={s.thumbnail} alt={s.title} sizes="(min-width: 1024px) 30rem, 92vw" />
          ) : (
            <img src={render} alt="" width={1100} height={900} loading="lazy" className="absolute inset-0 !object-contain p-4" />
          )}
        </div>
      )}
      <div className="p-4 pt-5 lg:p-8">
        <h3 id={`${s.id}-judul`} className="h2 flex flex-wrap items-center gap-3">
          {s.title}
          {s.label && <span className="rounded bg-blue px-2.5 py-1.5 text-[0.85rem] leading-none tracking-normal text-white">{s.label}</span>}
        </h3>
        <p className="mt-2 max-w-[54ch] whitespace-pre-line text-mid">{s.description}</p>

        <dl className="mt-6 grid gap-2.5 sm:grid-cols-2">
          {(s.packages.length > 0 ? s.packages : [null]).map((pack) => (
            <div key={pack?.name ?? "harga"} className="rounded border border-line bg-ink/40 p-4">
              <dt className="text-[0.95rem] text-mid">{pack?.name ?? (s.priceKind === "range" ? "Kisaran harga" : "Harga")}</dt>
              <dd className="mt-1 text-[1.05rem] font-bold tabular-nums">{pack ? span(pack.min, pack.max) : priceText(s)}</dd>
              {pack?.note && <dd className="mt-1 text-[0.95rem] text-mid">{pack.note}</dd>}
            </div>
          ))}
        </dl>

        {s.features.length > 0 && (
          <>
            {/* Di HP isi paket dilipat supaya daftar layanan tidak kepanjangan. */}
            <button type="button" aria-expanded={open} onClick={() => setOpen(!open)} className="mt-2 flex min-h-[3rem] w-full items-center justify-between font-semibold lg:hidden">
              Yang kamu dapat
              <ChevronDown className={`h-5 w-5 text-mid transition-transform ${open ? "rotate-180" : ""}`} aria-hidden="true" />
            </button>
            <ul className={`mt-1 gap-x-8 gap-y-2.5 pb-3 sm:grid-cols-2 lg:mt-6 lg:grid lg:pb-0 ${open ? "grid" : "hidden"}`}>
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
          <p className="mt-5">
            <span className="text-mid">Pengerjaan:</span> <strong>{s.delivery}</strong>
          </p>
        )}
        {s.note && <p className="mt-3 max-w-[56ch] text-mid">{s.note}</p>}
        <Link href={`/kontak?layanan=${s.id}#order`} className="btn btn-main mt-4 max-sm:w-full lg:mt-7">
          Order {s.title} <ArrowRight aria-hidden="true" />
        </Link>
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
      <div className="wrap pb-20 lg:pb-28">
        {error && !data && <LoadError message={error} onRetry={reload} />}
        {!data && !error && <div className="skeleton h-[70svh]" />}
        {data && !ready && <p className="h3 py-10">Daftar layanan sedang diperbarui. Tanyakan langsung lewat Discord.</p>}
        {ready && (
          <nav aria-label="Daftar layanan" className="-mx-5 flex gap-2 overflow-x-auto px-5 pb-2 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:px-0">
            {services.map((s) => (
              <a key={s.id} href={`#${s.id}`} className="chip">
                {s.title}
              </a>
            ))}
          </nav>
        )}
        {data?.categories.map((name) => {
          const list = services.filter((s) => s.category === name);
          // Layanan tanpa gambar cukup pendek untuk berdampingan.
          const plain = list.every((s) => !s.thumbnail && !serviceRender(s.id));
          return (
            <div key={name}>
              <h2 className="h3 pb-4 pt-10">{name}</h2>
              <div className={`grid gap-5 ${plain ? "lg:grid-cols-2" : ""}`}>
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
