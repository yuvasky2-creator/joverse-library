import React, { useState } from "react";
import { ChevronDown } from "lucide-react";
import type { Service } from "../../shared/content";
import { lowestPrice, priceRange, rupiah } from "@/lib/format";
import { OrderLink } from "./OrderLink";

const STEP = 50_000;

const Tier: React.FC<{ name: string; hint: string; price: string; swatch: string }> = (t) => (
  <div>
    <dt className="flex items-center gap-2 text-sm font-semibold">
      <span className={`h-2.5 w-2.5 rounded-full ${t.swatch}`} aria-hidden="true" />
      {t.name}
    </dt>
    <dd className="mt-1 font-display text-[1.05rem] font-semibold tabular-nums">{t.price}</dd>
    <dd className="mt-1 text-sm text-mid">{t.hint}</dd>
  </div>
);

/** Semua layanan pada satu skala rupiah, dengan slider budget untuk melihat mana yang masuk. */
export const PriceTable: React.FC<{ services: Service[] }> = ({ services }) => {
  const ranges = services.map((s) => priceRange(s.fullRange));
  const max = Math.max(1_000_000, ...ranges.map((r) => r?.[1] ?? 0));
  const lowest = lowestPrice(services);
  const min = Number.isFinite(lowest) ? Math.floor(lowest / STEP) * STEP : 0;
  const [chosen, setChosen] = useState<number | null>(null);
  const [open, setOpen] = useState<string | null>(null);

  const budget = Math.min(chosen ?? max, max);
  const at = (n: number) => `${((n - min) / (max - min)) * 100}%`;
  const fits = (i: number) => !ranges[i] || ranges[i]![0] <= budget;
  const count = services.filter((_, i) => fits(i)).length;

  return (
    <div>
      <div className="rounded-2xl border border-line bg-surface p-5 md:p-7">
        <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
          <label htmlFor="budget" className="font-semibold">
            Berapa budget kamu?
          </label>
          <output htmlFor="budget" className="font-display text-2xl font-semibold tabular-nums tracking-tight">
            {rupiah(budget)}
          </output>
        </div>
        <input
          id="budget"
          type="range"
          className="budget mt-2"
          min={min}
          max={max}
          step={STEP}
          value={budget}
          aria-valuetext={rupiah(budget)}
          style={{ "--at": at(budget) } as React.CSSProperties}
          onChange={(e) => setChosen(Number(e.target.value))}
        />
        <p className="mt-1 text-[0.95rem] text-mid" aria-live="polite">
          {chosen === null
            ? "Geser untuk melihat layanan yang masuk budget."
            : `${count} dari ${services.length} layanan bisa dimulai dengan budget ini.`}
        </p>
      </div>

      <ul className="mt-6 border-t border-line">
        {services.map((s, i) => {
          const free = priceRange(s.freeAssetTier);
          const premium = priceRange(s.premiumAssetTier);
          const full = ranges[i];
          const isOpen = open === s.id;
          return (
            <li key={s.id} id={s.id} className="border-b border-line">
              <button
                type="button"
                aria-expanded={isOpen}
                aria-controls={`${s.id}-detail`}
                onClick={() => setOpen(isOpen ? null : s.id)}
                className={`grid w-full grid-cols-[1fr_auto] items-center gap-x-5 gap-y-3 py-5 text-left transition-opacity duration-300 md:grid-cols-[13rem_1fr_17rem_auto] ${
                  fits(i) || isOpen ? "" : "opacity-45"
                }`}
              >
                <span className="font-display text-lg font-semibold tracking-tight">{s.title}</span>
                <span
                  aria-hidden="true"
                  className="relative order-last col-span-2 h-1.5 rounded-full bg-white/[0.08] md:order-none md:col-span-1"
                >
                  {(free && premium
                    ? [
                        { range: free, color: "bg-mid" },
                        { range: premium, color: "bg-text" },
                      ]
                    : full
                    ? [{ range: full, color: "bg-text" }]
                    : []
                  ).map(({ range, color }) => (
                    <span
                      key={color}
                      className={`absolute inset-y-0 rounded-full ${color}`}
                      style={{ left: at(range[0]), width: `calc(${at(range[1])} - ${at(range[0])})` }}
                    />
                  ))}
                  {chosen !== null && (
                    <span className="absolute -inset-y-2 w-0.5 -translate-x-1/2 bg-green" style={{ left: at(budget) }} />
                  )}
                </span>
                <span className="col-start-1 row-start-2 whitespace-nowrap text-[0.95rem] font-semibold tabular-nums md:col-start-auto md:row-start-auto md:text-right">
                  {s.fullRange}
                </span>
                <ChevronDown
                  aria-hidden="true"
                  className={`row-span-2 h-5 w-5 text-mid transition-transform md:row-span-1 ${isOpen ? "rotate-180" : ""}`}
                />
              </button>
              {isOpen && (
                <div id={`${s.id}-detail`} className="grid gap-8 pb-8 pt-2 md:grid-cols-2 md:gap-12">
                  <div>
                    <ul className="space-y-2.5">
                      {s.features.map((f) => (
                        <li key={f} className="flex gap-3">
                          <span className="mt-[0.65em] h-1.5 w-1.5 shrink-0 rounded-full bg-green" aria-hidden="true" />
                          {f}
                        </li>
                      ))}
                    </ul>
                    <p className="mt-5 text-[0.95rem] text-mid">{s.note}</p>
                  </div>
                  <div className="flex flex-col items-start gap-6">
                    {(s.freeAssetTier || s.premiumAssetTier) && (
                      <dl className="grid w-full gap-5 sm:grid-cols-2">
                        {s.freeAssetTier && (
                          <Tier name="Free asset" hint="Memakai aset gratis yang tersedia." price={s.freeAssetTier} swatch="bg-mid" />
                        )}
                        {s.premiumAssetTier && (
                          <Tier name="Premium custom" hint="Aset dibuat khusus untuk map kamu." price={s.premiumAssetTier} swatch="bg-text" />
                        )}
                      </dl>
                    )}
                    <OrderLink service={s}>Order {s.title}</OrderLink>
                  </div>
                </div>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
};
