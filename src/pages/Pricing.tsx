import React, { useEffect, useState } from "react";
import { Download } from "lucide-react";
import qris from "@/assets/qris-joverse.jpg";
import { SITE } from "../../shared/content";
import type { Service } from "../../shared/content";
import { PageHead } from "@/components/Layout";
import { useToast } from "@/components/Toast";
import { lowestPrice, priceRange, rupiah } from "@/lib/format";
import { goToOrder } from "@/lib/order";
import { renderFor } from "@/lib/renders";
import { usePageMeta } from "@/lib/router";
import { useServices } from "@/lib/services";

const STEP = 50_000;
const PAYMENT_TEMPLATE =
  "[KONFIRMASI PEMBAYARAN QRIS - JOVERSE STUDIO]\nLayanan: \nNominal transfer: \nBukti transfer terlampir di ticket ini.";

/** Harga paket ditulis dua baris supaya angkanya bisa besar dan tetap mudah dibandingkan. */
const Price: React.FC<{ text: string; dim: boolean }> = ({ text, dim }) => {
  const range = priceRange(text);
  return (
    <p className={`font-display font-semibold tabular-nums tracking-[-0.03em] transition-colors duration-300 ${dim ? "text-mid" : ""}`}>
      {range && range[0] !== range[1] ? (
        <>
          <span className="block whitespace-nowrap text-[clamp(1.5rem,2.1vw,2rem)] leading-tight">{rupiah(range[0])}</span>
          <span className="block whitespace-nowrap text-base text-mid">sampai {rupiah(range[1])}</span>
        </>
      ) : (
        text
      )}
    </p>
  );
};

const Tier: React.FC<{ name: string; hint: string; price: string; budget: number }> = ({ name, hint, price, budget }) => {
  const over = (priceRange(price)?.[0] ?? 0) > budget;
  return (
    <div className={`min-w-[10.25rem] flex-1 border-t-[3px] pt-4 transition-colors duration-300 ${over ? "border-white/15" : "border-green"}`}>
      <h4 className="font-semibold">{name}</h4>
      <div className="mt-2">
        <Price text={price} dim={over} />
      </div>
      <p className="mt-3 text-[0.95rem] text-mid">{hint}</p>
    </div>
  );
};

const Features: React.FC<{ service: Service }> = ({ service }) => (
  <ul className="space-y-3">
    {service.features.map((f) => (
      <li key={f} className="flex gap-3 leading-relaxed">
        <span className="mt-[0.62em] h-[7px] w-[7px] shrink-0 rotate-45 bg-green" aria-hidden="true" />
        {f}
      </li>
    ))}
  </ul>
);

const BuildRow: React.FC<{ service: Service; budget: number }> = ({ service, budget }) => (
  <section id={service.id} aria-labelledby={`${service.id}-judul`} className="grid grid-cols-[minmax(0,1fr)] gap-x-12 gap-y-8 border-t border-line py-14 md:grid-cols-2 lg:grid-cols-[1.05fr_1fr_1.15fr] lg:py-20">
    <img src={renderFor(service.title)} alt="" width={1100} height={900} loading="lazy" className="rise w-full max-w-[30rem] self-center" />
    <div className="self-center">
      <h3 id={`${service.id}-judul`} className="h3">
        {service.title}
      </h3>
      <p className="mb-7 mt-2 tabular-nums text-mid">{service.fullRange}</p>
      <Features service={service} />
    </div>
    <div className="flex flex-col self-center md:col-span-2 lg:col-span-1">
      <div className="flex flex-wrap gap-x-5 gap-y-8">
        {service.freeAssetTier && <Tier name="Free asset" hint="Memakai aset gratis yang tersedia." price={service.freeAssetTier} budget={budget} />}
        {service.premiumAssetTier && (
          <Tier name="Premium custom" hint="Aset dibuat khusus untuk map kamu." price={service.premiumAssetTier} budget={budget} />
        )}
      </div>
      <p className="mt-6 text-[0.95rem] leading-relaxed text-mid">{service.note}</p>
      <button type="button" className="btn btn-line mt-6 self-start" onClick={() => goToOrder(service.id)}>
        Order {service.title}
      </button>
    </div>
  </section>
);

export const Pricing: React.FC = () => {
  usePageMeta(
    "Pricelist Jasa Map Roblox | Joverse Studio",
    "Harga jasa pembuatan map Roblox: hangout, ekspedisi, obstacle, obby tower, horor, club, detailing, dan optimasi. Bayar lewat QRIS."
  );
  const notify = useToast();
  const services = useServices();
  const [chosen, setChosen] = useState<number | null>(null);

  const ranges = services.map((s) => priceRange(s.fullRange));
  const max = Math.max(1_000_000, ...ranges.map((r) => r?.[1] ?? 0));
  const lowest = lowestPrice(services);
  const min = Number.isFinite(lowest) ? Math.floor(lowest / STEP) * STEP : 0;
  const budget = Math.min(chosen ?? max, max);
  const fits = services.filter((_, i) => (ranges[i]?.[0] ?? 0) <= budget);

  useEffect(() => {
    if (location.hash) document.getElementById(location.hash.slice(1))?.scrollIntoView();
  }, []);

  return (
    <>
      <PageHead title="Pricelist">
        Harga akhir mengikuti ukuran map, jumlah checkpoint, sistem, dan aset yang dipakai.
      </PageHead>

      <div className="sticky top-[4.5rem] z-30 border-y border-line bg-bg/95 backdrop-blur-xl">
        <div className="wrap grid items-center gap-x-10 py-3 md:grid-cols-[auto_1fr_16rem] md:py-4">
          <div className="flex items-baseline justify-between gap-4 md:block">
            <label htmlFor="budget" className="text-[0.95rem] text-mid">
              Budget kamu
            </label>
            <output htmlFor="budget" className="block font-display text-xl font-semibold tabular-nums tracking-tight md:min-w-[9.5rem] md:text-2xl">
              {rupiah(budget)}
            </output>
          </div>
          <input
            id="budget"
            type="range"
            className="budget"
            min={min}
            max={max}
            step={STEP}
            value={budget}
            aria-valuetext={rupiah(budget)}
            style={{ "--at": `${((budget - min) / (max - min)) * 100}%` } as React.CSSProperties}
            onChange={(e) => setChosen(Number(e.target.value))}
          />
          <p className="hidden text-[0.95rem] text-mid md:block" aria-live="polite">
            {chosen === null ? "Geser untuk melihat paket yang masuk budget." : `${fits.length} dari ${services.length} layanan bisa dimulai.`}
          </p>
        </div>
      </div>

      <div className="wrap pt-16 lg:pt-24">
        <h2 className="h2 mb-10 lg:mb-14">Bikin map baru</h2>
        {services.filter((s) => s.kind === "build").map((s) => (
          <BuildRow key={s.id} service={s} budget={budget} />
        ))}
      </div>

      <section className="section border-t border-line bg-surface">
        <div className="wrap">
          <h2 className="h2 rise">Layanan tambahan</h2>
          <p className="rise mt-4 max-w-[50ch] text-lg text-mid">Untuk map yang sudah jadi dan perlu dipoles atau diringankan.</p>
          <div className="mt-14 grid gap-x-16 gap-y-16 md:grid-cols-2">
            {services.filter((s) => s.kind === "polish").map((s) => {
              const over = (priceRange(s.fullRange)?.[0] ?? 0) > budget;
              return (
                <section key={s.id} id={s.id} aria-labelledby={`${s.id}-judul`} className={`flex flex-col border-t-[3px] pt-7 ${over ? "border-white/15" : "border-green"}`}>
                  <div className="mb-7 flex flex-wrap items-start justify-between gap-x-8 gap-y-3">
                    <h3 id={`${s.id}-judul`} className="h3">
                      {s.title}
                    </h3>
                    <Price text={s.fullRange} dim={over} />
                  </div>
                  <Features service={s} />
                  <p className="mt-6 text-[0.95rem] leading-relaxed text-mid">{s.note}</p>
                  <button type="button" className="btn btn-line mt-6 self-start" onClick={() => goToOrder(s.id)}>
                    Order {s.title}
                  </button>
                </section>
              );
            })}
          </div>
        </div>
      </section>

      <section className="section border-t border-line">
        <div className="wrap grid items-center gap-x-20 gap-y-12 md:grid-cols-[1.3fr_1fr]">
          <div className="rise">
            <h2 className="h2">Bayar lewat QRIS</h2>
            <p className="mt-6 max-w-[52ch] text-lg leading-relaxed text-mid">
              Transfer setelah harga disepakati di ticket. Pastikan nama penerima yang muncul adalah{" "}
              <strong className="text-text">Joverse Studio Developmen</strong>, lalu kirim bukti transfer di ticket yang sama.
            </p>
            <p className="mt-4 max-w-[52ch] leading-relaxed text-mid">
              Bisa dari GoPay, DANA, OVO, ShopeePay, BCA, Mandiri, BNI, BRI, dan aplikasi lain yang mendukung QRIS.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <a
                href={SITE.discord}
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn-main"
                onClick={() =>
                  navigator.clipboard?.writeText(PAYMENT_TEMPLATE).then(
                    () => notify("Format konfirmasi sudah disalin. Tempel di ticket Discord."),
                    () => {}
                  )
                }
              >
                Konfirmasi di Discord
              </a>
              <a href={qris} download="qris-joverse-studio.jpg" className="btn btn-line">
                <Download className="h-5 w-5" aria-hidden="true" /> Simpan QRIS
              </a>
            </div>
          </div>
          <img src={qris} alt="Kode QRIS Joverse Studio" width={450} height={450} loading="lazy" className="w-full max-w-[25rem] justify-self-center bg-white p-5" />
        </div>
      </section>
    </>
  );
};
