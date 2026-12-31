import React, { useEffect } from "react";
import { Check } from "lucide-react";
import type { Service } from "../../shared/content";
import { Picture } from "@/components/Project";
import { LoadError, PageHead } from "@/components/Text";
import { serviceRender, useSite } from "@/lib/data";
import { priceText, span } from "@/lib/format";
import { Link, usePageMeta } from "@/lib/router";

const ServiceSheet: React.FC<{ service: Service }> = ({ service: s }) => {
  const render = serviceRender(s.id);
  return (
    <section id={s.id} aria-labelledby={`${s.id}-judul`} className="grid gap-x-14 gap-y-8 border-t border-line py-14 lg:grid-cols-[1fr_1.15fr] lg:py-20">
      <div className="lg:sticky lg:top-10 lg:self-start">
        <h3 id={`${s.id}-judul`} className="h2">
          {s.title}
        </h3>
        {s.label && <p className="mt-4 inline-block rounded bg-blue px-3 py-1.5 font-semibold leading-none text-white">{s.label}</p>}
        <p className="mt-4 max-w-[42ch] whitespace-pre-line text-mid">{s.description}</p>
        {s.thumbnail ? (
          <div className="mt-8 [&_img]:h-auto [&_img]:w-full [&_img]:rounded">
            <Picture photo={s.thumbnail} alt={s.title} sizes="(min-width: 1024px) 42vw, 92vw" />
          </div>
        ) : (
          render && <img src={render} alt="" width={1100} height={900} loading="lazy" className="slide-in mt-4 w-full max-w-[30rem]" />
        )}
      </div>

      <div>
        <p className="text-mid">{s.priceKind === "range" ? "Kisaran harga" : "Harga"}</p>
        <p className="big mt-1 text-[clamp(1.35rem,2.45vw,2.2rem)] tabular-nums">{priceText(s)}</p>
        {s.packages.length > 0 && (
          <dl className="mt-8 border-t border-line">
            {s.packages.map((pack) => (
              <div key={pack.name} className="grid gap-x-6 border-b border-line py-4 sm:grid-cols-[1fr_auto]">
                <dt className="font-semibold">{pack.name}</dt>
                <dd className="font-semibold tabular-nums sm:text-right">{span(pack.min, pack.max)}</dd>
                {pack.note && <dd className="text-mid sm:col-span-2">{pack.note}</dd>}
              </div>
            ))}
          </dl>
        )}
        {s.features.length > 0 && (
          <ul className="mt-8 grid gap-x-8 gap-y-3 sm:grid-cols-2">
            {s.features.map((f) => (
              <li key={f} className="flex gap-3 leading-snug">
                <Check className="mt-0.5 h-5 w-5 shrink-0 text-sky" aria-hidden="true" />
                {f}
              </li>
            ))}
          </ul>
        )}
        {s.delivery && (
          <p className="mt-8">
            <span className="text-mid">Pengerjaan:</span> <strong>{s.delivery}</strong>
          </p>
        )}
        {s.note && <p className="mt-4 max-w-[56ch] text-mid">{s.note}</p>}
        <Link href={`/kontak?layanan=${s.id}#order`} data-magnetic className="btn btn-main mt-8 max-sm:w-full">
          Order {s.title}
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
      {error && !data && (
        <div className="wrap pb-28">
          <LoadError message={error} onRetry={reload} />
        </div>
      )}
      {!data && !error && <div className="silver min-h-[80svh]" />}
      {data && (
        <div className="silver pb-20 pt-10 lg:pt-14">
          <div className="wrap">
            {ready ? (
              <nav aria-label="Daftar layanan" className="flex flex-wrap gap-2 pb-6">
                {services.map((s) => (
                  <a key={s.id} href={`#${s.id}`} className="chip">
                    {s.title}
                  </a>
                ))}
              </nav>
            ) : (
              <p className="h3 py-20">Daftar layanan sedang diperbarui. Tanyakan langsung lewat Discord.</p>
            )}
            {data.categories.map((name) => (
              <div key={name}>
                <h2 className="pb-6 pt-10 text-xl font-semibold text-mid">{name}</h2>
                {services
                  .filter((s) => s.category === name)
                  .map((s) => (
                    <ServiceSheet key={s.id} service={s} />
                  ))}
              </div>
            ))}
          </div>
        </div>
      )}
    </>
  );
};
