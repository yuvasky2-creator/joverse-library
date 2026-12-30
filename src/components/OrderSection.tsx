import React, { useState } from "react";
import { ArrowUpRight, Copy } from "lucide-react";
import { SITE } from "../../shared/content";
import { setOrderService, useOrderService } from "@/lib/order";
import { useServices } from "@/lib/services";
import { useToast } from "./Toast";

/** Menyusun pesan order. Tidak ada data yang dikirim ke server; pesan hanya disalin. */
export const OrderSection: React.FC = () => {
  const notify = useToast();
  const services = useServices();
  const serviceId = useOrderService();
  const [form, setForm] = useState({ tier: "", budget: "", deadline: "", concept: "" });
  const service = services.find((s) => s.id === serviceId);
  const hasTiers = Boolean(service?.freeAssetTier || service?.premiumAssetTier);
  const set = (key: keyof typeof form) => (e: { target: { value: string } }) => setForm({ ...form, [key]: e.target.value });

  const lines = [
    "[ORDER MAP - JOVERSE STUDIO]",
    `Layanan: ${service ? `${service.title} (${service.fullRange})` : "-"}`,
    ...(hasTiers ? [`Paket aset: ${form.tier || "belum tahu"}`] : []),
    `Budget: ${form.budget || "-"}`,
    `Deadline: ${form.deadline || "-"}`,
    `Konsep / referensi: ${form.concept || "-"}`,
  ];
  const copy = () =>
    navigator.clipboard.writeText(lines.join("\n")).then(
      () => notify("Pesan sudah disalin. Tempel di ticket Discord."),
      () => notify("Pesan tidak bisa disalin otomatis. Blok teksnya lalu salin manual.", true)
    );

  return (
    <section id="order" className="section border-t border-line">
      <div className="wrap">
        <div className="panel p-5 sm:p-8 lg:p-10">
        <div className="grid gap-x-12 gap-y-4 xl:grid-cols-[1.35fr_1fr] xl:items-end">
          <h2 className="h2 max-w-[11em]">Ceritakan map yang mau kamu bangun.</h2>
          <p className="max-w-[46ch] text-lg leading-relaxed text-mid">
            Isi seperlunya. Kami susun jadi satu pesan yang tinggal ditempel di ticket Discord.
          </p>
        </div>

        <div className="mt-8 grid gap-x-12 gap-y-8 lg:grid-cols-[1.35fr_1fr]">
          <form className="grid content-start gap-5 sm:grid-cols-2" onSubmit={(e) => e.preventDefault()}>
            <label className={hasTiers ? "" : "sm:col-span-2"}>
              <span className="label">Layanan</span>
              <select className="field" value={serviceId} onChange={(e) => setOrderService(e.target.value)}>
                <option value="">Belum yakin</option>
                {services.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.title}
                  </option>
                ))}
              </select>
            </label>
            {hasTiers && (
              <label>
                <span className="label">Paket aset</span>
                <select className="field" value={form.tier} onChange={set("tier")}>
                  <option value="">Belum tahu</option>
                  {service?.freeAssetTier && <option value={`Free asset (${service.freeAssetTier})`}>Free asset</option>}
                  {service?.premiumAssetTier && (
                    <option value={`Premium custom (${service.premiumAssetTier})`}>Premium custom</option>
                  )}
                </select>
              </label>
            )}
            <label>
              <span className="label">Budget</span>
              <input className="field" maxLength={60} placeholder="Contoh: Rp2.000.000" value={form.budget} onChange={set("budget")} />
            </label>
            <label>
              <span className="label">Deadline</span>
              <input className="field" maxLength={60} placeholder="Contoh: akhir bulan depan" value={form.deadline} onChange={set("deadline")} />
            </label>
            <label className="sm:col-span-2">
              <span className="label">Konsep atau link referensi</span>
              <textarea className="field" rows={5} maxLength={800} value={form.concept} onChange={set("concept")} />
            </label>
          </form>

          <div className="flex flex-col">
            <p className="label">Pesan kamu</p>
            <pre className="flex-1 whitespace-pre-wrap break-words inset p-5 font-sans text-[0.95rem] leading-relaxed">
              {lines.join("\n")}
            </pre>
            <div className="mt-6 flex flex-wrap gap-3">
              <a href={SITE.discord} target="_blank" rel="noopener noreferrer" data-magnetic className="btn btn-main flex-1" onClick={copy}>
                Salin dan buka Discord <ArrowUpRight className="h-5 w-5" aria-hidden="true" />
              </a>
              <button type="button" className="btn btn-line !px-5" onClick={copy}>
                <Copy className="h-5 w-5" aria-hidden="true" /> Salin saja
              </button>
            </div>
          </div>
        </div>
        </div>
      </div>
    </section>
  );
};
