import React, { useEffect, useState } from "react";
import { ArrowUpRight, Copy, Download, Plus } from "lucide-react";
import qris from "@/assets/qris-joverse.jpg";
import { LoadError, PageHead } from "@/components/Text";
import { useToast } from "@/components/Toast";
import { useSite } from "@/lib/data";
import { priceText, span } from "@/lib/format";
import { usePageMeta } from "@/lib/router";

const PAYMENT_TEMPLATE =
  "[KONFIRMASI PEMBAYARAN QRIS - JOVERSE STUDIO]\nLayanan: \nNominal transfer: \nBukti transfer terlampir di ticket ini.";

const FAQ = [
  [
    "Bagaimana cara order map?",
    "Isi formulir order di halaman ini, salin pesannya, lalu tempel di ticket Discord Joverse Studio. Pembahasan harga dan konsep dilanjutkan di ticket.",
  ],
  ["Kenapa harganya berupa rentang?", "Setiap map berbeda ukuran, jumlah checkpoint, sistem, dan asetnya. Harga pasti diberikan setelah brief di ticket."],
  [
    "Apa beda free asset dan premium custom?",
    "Free asset memakai aset gratis yang tersedia sehingga lebih hemat. Premium custom memakai aset yang dibuat khusus untuk map kamu.",
  ],
  ["Bisa bayar lewat apa?", "Lewat QRIS, dari aplikasi bank atau e-wallet apa pun yang mendukung QRIS. Kirim bukti transfernya di ticket Discord."],
];

/** Menyusun pesan order. Tidak ada data yang dikirim ke server; pesan hanya disalin. */
const Order: React.FC = () => {
  const notify = useToast();
  const { data } = useSite();
  const services = data?.services ?? [];
  const [form, setForm] = useState(() => ({
    service: new URLSearchParams(location.search).get("layanan") ?? "",
    pack: "",
    budget: "",
    deadline: "",
    concept: "",
  }));
  const service = services.find((s) => s.id === form.service);
  const pack = service?.packages.find((p) => p.name === form.pack);
  const set = (key: keyof typeof form) => (e: { target: { value: string } }) => setForm({ ...form, [key]: e.target.value });

  const message = [
    "[ORDER MAP - JOVERSE STUDIO]",
    `Layanan: ${service ? `${service.title} (${priceText(service)})` : "-"}`,
    ...(service?.packages.length ? [`Paket: ${pack ? `${pack.name} (${span(pack.min, pack.max)})` : "belum tahu"}`] : []),
    `Budget: ${form.budget || "-"}`,
    `Deadline: ${form.deadline || "-"}`,
    `Konsep / referensi: ${form.concept || "-"}`,
  ].join("\n");
  const copy = () =>
    navigator.clipboard.writeText(message).then(
      () => notify("Pesan sudah disalin. Tempel di ticket Discord."),
      () => notify("Pesan tidak bisa disalin otomatis. Blok teksnya lalu salin manual.", true)
    );

  return (
    <section id="order" className="wrap pb-6 pt-4">
      <div className="panel p-4 sm:p-7 lg:p-8">
        <h2 className="h2">Ceritakan map yang mau kamu bangun</h2>
        <p className="mt-2 max-w-[58ch] text-mid">Isi seperlunya. Kami susun jadi satu pesan yang tinggal ditempel di ticket Discord.</p>
        <div className="mt-6 grid gap-x-10 gap-y-7 lg:grid-cols-[1.25fr_1fr]">
          <form className="grid content-start gap-5 sm:grid-cols-2" onSubmit={(e) => e.preventDefault()}>
            <label className={service?.packages.length ? "" : "sm:col-span-2"}>
              <span className="label">Layanan</span>
              <select className="field" value={service ? form.service : ""} onChange={set("service")}>
                <option value="">Belum yakin</option>
                {services.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.title}
                  </option>
                ))}
              </select>
            </label>
            {Boolean(service?.packages.length) && (
              <label>
                <span className="label">Paket</span>
                <select className="field" value={pack ? form.pack : ""} onChange={set("pack")}>
                  <option value="">Belum tahu</option>
                  {service!.packages.map((p) => (
                    <option key={p.name}>{p.name}</option>
                  ))}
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
            <pre className="flex-1 whitespace-pre-wrap break-words rounded border border-line bg-ink/60 p-5 font-sans leading-relaxed">{message}</pre>
            <div className="mt-5 flex flex-wrap gap-3">
              {data && (
                <a href={data.settings.discord} target="_blank" rel="noopener noreferrer" className="btn btn-main flex-1" onClick={copy}>
                  Salin dan buka Discord <ArrowUpRight aria-hidden="true" />
                </a>
              )}
              <button type="button" className="btn btn-line max-sm:flex-1" onClick={copy}>
                <Copy aria-hidden="true" /> Salin saja
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export const Contact: React.FC = () => {
  usePageMeta("Kontak dan Order | Joverse Studio", "Hubungi Joverse Studio lewat Discord, susun pesan order map Roblox, dan bayar lewat QRIS.");
  const notify = useToast();
  const { data, error, reload } = useSite();
  const s = data?.settings;
  const ready = Boolean(s);
  useEffect(() => {
    if (ready && location.hash) document.getElementById(location.hash.slice(1))?.scrollIntoView({ behavior: "instant" });
  }, [ready]);

  const contacts: [string, string, string][] = s
    ? [
        ["Discord", s.discord.replace("https://", ""), s.discord],
        ...(s.whatsapp ? ([["WhatsApp", `+${s.whatsapp}`, `https://wa.me/${s.whatsapp}`]] as [string, string, string][]) : []),
        ...(s.email ? ([["Email", s.email, `mailto:${s.email}`]] as [string, string, string][]) : []),
        ...s.socials.map((x): [string, string, string] => [x.label, x.value.replace(/^https:\/\/(www\.)?/, ""), x.value]),
      ]
    : [];

  return (
    <>
      <PageHead title="Mulai project">Order, harga, dan progres dibahas di ticket Discord supaya semuanya tercatat di satu tempat.</PageHead>
      {error && !data && (
        <div className="wrap pb-6">
          <LoadError message={error} onRetry={reload} />
        </div>
      )}
      <Order />
      <ul className="wrap grid gap-4 pt-0 sm:grid-cols-2 lg:grid-cols-3">
        {contacts.map(([label, text, href]) => (
          <li key={href} className="sm:only:col-span-2 lg:only:col-span-3">
            <a href={href} target="_blank" rel="noopener noreferrer" className="panel flex items-center justify-between gap-4 p-5">
              <span className="min-w-0">
                <span className="h3 block font-bold">{label}</span>
                <span className="block break-words text-mid">{text}</span>
              </span>
              <ArrowUpRight className="h-5 w-5 shrink-0 text-sky" aria-hidden="true" />
            </a>
          </li>
        ))}
      </ul>
      <section id="bayar" className="section">
        <div className="wrap grid items-center gap-x-16 gap-y-8 md:grid-cols-[1.4fr_1fr]">
          <div>
            <h2 className="h2 scan">Bayar lewat QRIS</h2>
            <p className="mt-3 max-w-[60ch] text-mid">
              Transfer setelah harga disepakati di ticket. Pastikan nama penerima yang muncul adalah{" "}
              <strong className="text-text">Joverse Studio Developmen</strong>, lalu kirim bukti transfer di ticket yang sama.
            </p>
            <p className="mt-3 max-w-[60ch] text-mid">Bisa dari GoPay, DANA, OVO, ShopeePay, BCA, Mandiri, BNI, BRI, dan aplikasi lain yang mendukung QRIS.</p>
            <div className="mt-6 flex flex-wrap gap-3 max-sm:[&>*]:flex-1">
              {s && (
                <a
                  href={s.discord}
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
              )}
              <a href={qris} download="qris-joverse-studio.jpg" className="btn btn-line">
                <Download aria-hidden="true" /> Simpan QRIS
              </a>
            </div>
          </div>
          <img src={qris} alt="Kode QRIS Joverse Studio" width={450} height={450} loading="lazy" className="w-full max-w-[17rem] rise justify-self-center md:justify-self-end rounded-lg bg-white p-4" />
        </div>
      </section>
      <section className="section border-t border-line">
        <div className="wrap grid gap-6 lg:grid-cols-[1fr_2fr]">
          <h2 className="h2 scan">Pertanyaan umum</h2>
          <div>
            {FAQ.map(([q, a]) => (
              <details key={q} className="rise group border-t border-line first:border-t-0">
                <summary className="h3 flex min-h-[3.5rem] cursor-pointer list-none items-center justify-between gap-5 py-3 font-semibold">
                  {q}
                  <Plus className="h-5 w-5 shrink-0 text-mid transition-transform duration-300 group-open:rotate-45" aria-hidden="true" />
                </summary>
                <p className="max-w-[60ch] pb-6 text-mid">{a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>
    </>
  );
};
