import React, { useEffect, useState } from "react";
import { Check, Download } from "lucide-react";
import qris from "@/assets/qris-joverse.jpg";
import { SITE } from "../../shared/content";
import type { Service } from "../../shared/content";
import { PageHead, SectionHead } from "@/components/Layout";
import { useToast } from "@/components/Toast";
import { lowestPrice, priceRange, rupiah } from "@/lib/format";
import { goToOrder } from "@/lib/order";
import { renderFor } from "@/lib/renders";
import { usePageMeta } from "@/lib/router";
import { useServices } from "@/lib/services";

const STEP = 50_000;
const PAYMENT_TEMPLATE =
  "[KONFIRMASI PEMBAYARAN QRIS - JOVERSE STUDIO]\nLayanan: \nNominal transfer: \nBukti transfer terlampir di ticket ini.";

const starts = (price: string) => priceRange(price)?.[0] ?? 0;

const Tier: React.FC<{ name: string; hint: string; price: string; budget: number }> = ({ name, hint, price, budget }) => {
  const over = starts(price) > budget;
  return (
    <div className="border-t border-line px-4 py-3.5">
      <h4 className="flex items-center gap-2 font-semibold">
        <span className={`h-2 w-2 rounded-full transition-colors ${over ? "bg-white/25" : "bg-green"}`} aria-hidden="true" />
        {name}
        {over && <span className="text-sm font-normal text-mid">di atas budget</span>}
      </h4>
      <p className={`mt-1 font-semibold tabular-nums transition-colors ${over ? "text-mid" : ""}`}>{price}</p>
      <p className="mt-0.5 text-sm text-mid">{hint}</p>
    </div>
  );
};

const ServiceCard: React.FC<{ service: Service; budget: number }> = ({ service, budget }) => {
  const image = renderFor(service.title);
  const over = starts(service.fullRange) > budget;
  return (
    <section id={service.id} aria-labelledby={`${service.id}-judul`} className="panel flex flex-col p-5 lg:p-6">
      {image && <img src={image} alt="" width={1100} height={900} loading="lazy" className="mx-auto w-full max-w-[19rem]" />}
      <h3 id={`${service.id}-judul`} className={`h3 ${image ? "mt-3" : ""}`}>
        {service.title}
      </h3>
      <div className="inset mt-4 overflow-hidden">
        <div className="px-4 py-3.5">
          <p className="text-sm text-mid">{image ? "Harga paket lengkap" : "Harga"}</p>
          <p className={`mt-0.5 font-display text-[1.08rem] font-semibold tabular-nums tracking-tight transition-colors ${over ? "text-mid" : ""}`}>
            {service.fullRange}
          </p>
        </div>
        {service.freeAssetTier && <Tier name="Free asset" hint="Memakai aset gratis yang tersedia." price={service.freeAssetTier} budget={budget} />}
        {service.premiumAssetTier && (
          <Tier name="Premium custom" hint="Aset dibuat khusus untuk map kamu." price={service.premiumAssetTier} budget={budget} />
        )}
      </div>
      <ul className="mt-5 space-y-2.5">
        {service.features.map((f) => (
          <li key={f} className="flex gap-2.5 leading-snug">
            <Check className="mt-0.5 h-4 w-4 shrink-0 text-green" aria-hidden="true" />
            {f}
          </li>
        ))}
      </ul>
      <p className="mb-6 mt-5 border-t border-line pt-4 text-[0.95rem] leading-relaxed text-mid">{service.note}</p>
      <button type="button" className="btn btn-main mt-auto w-full" onClick={() => goToOrder(service.id)}>
        Order {service.title}
      </button>
    </section>
  );
};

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

      <div className="wrap sticky top-[5.25rem] z-30 lg:top-3">
        <div className="glass grid items-center gap-x-8 px-5 py-2.5 md:grid-cols-[auto_1fr_15rem] md:py-3">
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

      <div className="wrap pb-16 pt-14 lg:pb-24">
        <SectionHead title="Bikin map baru" />
        <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
          {services.filter((s) => s.kind === "build").map((s) => (
            <ServiceCard key={s.id} service={s} budget={budget} />
          ))}
        </div>
        <div className="mt-20">
          <SectionHead title="Layanan tambahan">
            <p className="max-w-[44ch] text-mid">Untuk map yang sudah jadi dan perlu dipoles atau diringankan.</p>
          </SectionHead>
          <div className="grid gap-5 md:grid-cols-2">
            {services.filter((s) => s.kind === "polish").map((s) => (
              <ServiceCard key={s.id} service={s} budget={budget} />
            ))}
          </div>
        </div>
      </div>

      <section className="section border-t border-line">
        <div className="wrap grid items-center gap-x-12 gap-y-10 md:grid-cols-[1.3fr_1fr]">
          <div className="rise">
            <h2 className="h2">Bayar lewat QRIS</h2>
            <p className="mt-4 max-w-[52ch] leading-relaxed text-mid">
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
          <img src={qris} alt="Kode QRIS Joverse Studio" width={450} height={450} loading="lazy" className="w-full max-w-[21rem] justify-self-center rounded-[14px] bg-white p-5" />
        </div>
      </section>
    </>
  );
};
