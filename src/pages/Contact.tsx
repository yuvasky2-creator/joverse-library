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
    <section id="order" className="silver section !scroll-mt-0">
      <div className="wrap">
        <h2 className="h2 max-w-[12em]">Ceritakan map yang mau kamu bangun</h2>
        <p className="lead mt-4 max-w-[48ch] text-mid">Isi seperlunya. Kami susun jadi satu pesan yang tinggal ditempel di ticket Discord.</p>
        <div className="mt-12 grid gap-x-16 gap-y-10 lg:grid-cols-[1.3fr_1fr]">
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
            <pre className="flex-1 whitespace-pre-wrap break-words rounded bg-ink p-6 font-sans leading-relaxed text-white">{message}</pre>
            <div className="mt-5 flex flex-wrap gap-3">
              {data && (
                <a href={data.settings.discord} target="_blank" rel="noopener noreferrer" data-magnetic className="btn btn-main flex-1" onClick={copy}>
                  Salin dan buka Discord <ArrowUpRight className="h-5 w-5" aria-hidden="true" />
                </a>
              )}
              <button type="button" className="btn btn-line !px-5" onClick={copy}>
                <Copy className="h-5 w-5" aria-hidden="true" /> Salin saja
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
      <div className="wrap pb-24">
        {error && !data && <LoadError message={error} onRetry={reload} />}
        <ul className="min-h-[7rem] border-t border-line">
          {contacts.map(([label, text, href]) => (
            <li key={href} className="border-b border-line">
              <a href={href} target="_blank" rel="noopener noreferrer" className="group grid items-center gap-x-8 py-6 sm:grid-cols-[1fr_1.4fr_auto]">
                <span className="big text-[clamp(1.6rem,3vw,2.6rem)]">{label}</span>
                <span className="break-all text-mid">{text}</span>
                <ArrowUpRight className="hidden h-7 w-7 transition-transform duration-500 group-hover:-translate-y-1 group-hover:translate-x-1 sm:block" aria-hidden="true" />
              </a>
            </li>
          ))}
        </ul>
      </div>
      <Order />
      <section id="bayar" className="section">
        <div className="wrap grid items-center gap-x-16 gap-y-12 md:grid-cols-[1.3fr_1fr]">
          <div>
            <h2 className="h2">Bayar lewat QRIS</h2>
            <p className="mt-5 max-w-[52ch] text-mid">
              Transfer setelah harga disepakati di ticket. Pastikan nama penerima yang muncul adalah{" "}
              <strong className="text-text">Joverse Studio Developmen</strong>, lalu kirim bukti transfer di ticket yang sama.
            </p>
            <p className="mt-4 max-w-[52ch] text-mid">Bisa dari GoPay, DANA, OVO, ShopeePay, BCA, Mandiri, BNI, BRI, dan aplikasi lain yang mendukung QRIS.</p>
            <div className="mt-8 flex flex-wrap gap-3">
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
                <Download className="h-5 w-5" aria-hidden="true" /> Simpan QRIS
              </a>
            </div>
          </div>
          <img src={qris} alt="Kode QRIS Joverse Studio" width={450} height={450} loading="lazy" className="w-full max-w-[24rem] justify-self-center rounded bg-white p-5" />
        </div>
      </section>
      <section className="section border-t border-line">
        <div className="wrap grid gap-10 lg:grid-cols-[1fr_1.6fr]">
          <h2 className="h2">Pertanyaan umum</h2>
          <div>
            {FAQ.map(([q, a]) => (
              <details key={q} className="group border-t border-line first:border-t-0">
                <summary className="h3 flex min-h-[5rem] cursor-pointer list-none items-center justify-between gap-5 py-5 font-bold [font-stretch:115%]">
                  {q}
                  <Plus className="h-6 w-6 shrink-0 text-mid transition-transform duration-300 group-open:rotate-45" aria-hidden="true" />
                </summary>
                <p className="max-w-[60ch] pb-8 text-mid">{a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>
    </>
  );
};
