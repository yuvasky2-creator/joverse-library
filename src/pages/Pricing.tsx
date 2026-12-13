import React, { Suspense, lazy, useState, useEffect, useRef } from "react";
import {
  Tag,
  Sparkles,
  QrCode,
  Download,
  Maximize2,
  X,
  MessageSquare,
  AlertCircle,
  ArrowRight,
  Compass,
  ShieldCheck,
  Ticket,
} from "lucide-react";
import { getSiteConfig, MapServiceItem } from "@/config/siteConfig";
import { Tilt3DCard, Reveal3D } from "@/components/ui/MotionPrimitives";
import qrisImg from "@/assets/qris-joverse.jpg";

const Pricing3DStage = lazy(() => import("@/components/pricing/Pricing3DStage"));

interface PricingProps {
  onNotify?: (msg: string, type?: "success" | "error" | "info") => void;
}

export const Pricing: React.FC<PricingProps> = ({ onNotify }) => {
  const config = getSiteConfig();
  const services = config.mapServices;
  const discordUrl = config.branding.discordInvite || "https://discord.gg/BrRNSzxTEW";

  const [isQrModalOpen, setIsQrModalOpen] = useState(false);
  const [qrLoadError, setQrLoadError] = useState(false);
  const [shouldLoad3D, setShouldLoad3D] = useState(false);

  const heroSentinelRef = useRef<HTMLDivElement | null>(null);
  const modalRef = useRef<HTMLDivElement | null>(null);
  const closeBtnRef = useRef<HTMLButtonElement | null>(null);
  const lastFocusedRef = useRef<HTMLElement | null>(null);

  const QRIS_MERCHANT = "JOVERSE STUDIO";

  useEffect(() => {
    const el = heroSentinelRef.current;
    if (!el || !("IntersectionObserver" in window)) {
      setShouldLoad3D(true);
      return;
    }
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setShouldLoad3D(true);
          observer.disconnect();
        }
      },
      { rootMargin: "100px" }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const openQrModal = () => {
    lastFocusedRef.current = document.activeElement as HTMLElement | null;
    setIsQrModalOpen(true);
  };

  const closeQrModal = () => {
    setIsQrModalOpen(false);
    setTimeout(() => {
      lastFocusedRef.current?.focus();
    }, 0);
  };

  // Accessible Lightbox keyboard & focus trap
  useEffect(() => {
    if (!isQrModalOpen) return;

    closeBtnRef.current?.focus();

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        closeQrModal();
        return;
      }

      if (e.key === "Tab" && modalRef.current) {
        const focusables = modalRef.current.querySelectorAll<HTMLElement>(
          'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
        );
        if (focusables.length === 0) return;
        const first = focusables[0];
        const last = focusables[focusables.length - 1];

        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [isQrModalOpen]);

  const handleDownloadQr = async () => {
    try {
      const response = await fetch(qrisImg);
      const blob = await response.blob();
      const blobUrl = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = blobUrl;
      link.download = "qris-joverse-studio.jpg";
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      setTimeout(() => URL.revokeObjectURL(blobUrl), 2000);
      onNotify?.("File QRIS berhasil diunduh!", "success");
    } catch {
      const link = document.createElement("a");
      link.href = qrisImg;
      link.download = "qris-joverse-studio.jpg";
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    }
  };

  const handleOpenDiscordOrder = async (srv?: MapServiceItem) => {
    const template = srv
      ? `[ORDER MAP - ${QRIS_MERCHANT}]\nLayanan: ${srv.title} (${srv.category})\nEstimasi Paket: ${srv.fullRange}\nDetail Konsep / Referensi Map: `
      : `[KONFIRMASI PEMBAYARAN QRIS - ${QRIS_MERCHANT}]\nNama Layanan Map:\nNominal Transfer:\nBukti Screenshot Terlampir di Ticket.`;

    try {
      await navigator.clipboard.writeText(template);
      onNotify?.(
        "Server Discord dibuka & format pesan Ticket disalin! Silakan buka Ticket di Discord.",
        "success"
      );
    } catch {
      onNotify?.("Membuka Discord Server JOVERSE STUDIO untuk Open Ticket.", "info");
    }

    window.open(discordUrl, "_blank", "noopener,noreferrer");
  };

  const scrollToCard = (id: string) => {
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "center" });
    }
  };

  const orderingSteps = [
    { step: "01", title: "Open Ticket", desc: "Buka tiket di server Discord resmi Joverse Studio." },
    { step: "02", title: "Brief & Quote", desc: "Diskusi ukuran map, aset Free/Custom & harga." },
    { step: "03", title: "Build", desc: "Pengerjaan dan update progres langsung di Studio." },
    { step: "04", title: "Delivery", desc: "Review final, optimasi FPS & serah terima map." },
  ];

  const Static3DFallback = (
    <div className="w-full max-w-[440px] h-[270px] sm:h-[300px] mx-auto flex items-center justify-center">
      <div className="px-6 py-5 rounded-2xl bg-zinc-900/90 border border-white/15 text-center">
        <div className="font-['Sora'] font-black text-xl text-white">CUSTOM MAP</div>
        <div className="text-[10px] font-mono text-zinc-400 mt-1">JOVERSE STUDIO</div>
      </div>
    </div>
  );

  return (
    <div className="wrap py-10 sm:py-14 max-w-7xl space-y-14 text-left">
      {/* ── 3D HERO PRICING HEADER ── */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center pb-8 border-b border-white/[0.08]">
        <div className="lg:col-span-7 space-y-4 text-center lg:text-left">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/[0.06] border border-white/10 text-xs font-semibold text-zinc-300 font-mono">
            <Tag className="w-3.5 h-3.5" />
            <span>JOVERSE STUDIO COMMISSION</span>
          </div>

          <h1
            className="font-black text-white tracking-tight font-['Sora'] leading-tight"
            style={{ fontSize: "clamp(1.75rem, 4vw, 3rem)" }}
          >
            Roblox Map Creation — Price List
          </h1>

          <p className="text-sm sm:text-base text-zinc-400 leading-relaxed max-w-2xl mx-auto lg:mx-0">
            Tarif resmi seluruh 8 layanan pembuatan, detailing, dan optimasi map Roblox oleh <strong className="text-white">JOVERSE STUDIO</strong>. Seluruh pemesanan dan konfirmasi wajib melalui <strong className="text-white">Open Ticket di Discord Resmi</strong>.
          </p>

          <div className="flex flex-wrap items-center justify-center lg:justify-start gap-3 pt-2">
            <button
              type="button"
              onClick={() => handleOpenDiscordOrder()}
              className="nav-click-fx px-5 py-3 rounded-xl bg-white text-zinc-950 hover:bg-zinc-200 font-bold text-xs flex items-center gap-2 shadow-lg cursor-pointer transition-colors"
            >
              <Ticket className="w-4 h-4" />
              <span>Open Ticket di Discord</span>
            </button>
          </div>
        </div>

        {/* Lazy 3D Interactive Stage for Pricing */}
        <div ref={heroSentinelRef} className="lg:col-span-5">
          {shouldLoad3D ? (
            <Suspense fallback={Static3DFallback}>
              <Pricing3DStage onSelectCategory={scrollToCard} />
            </Suspense>
          ) : (
            Static3DFallback
          )}
        </div>
      </section>

      {/* ── HOW ORDERING WORKS STRIP (3D REVEAL) ── */}
      <Reveal3D>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          {orderingSteps.map((s, idx) => (
            <Tilt3DCard key={s.step} intensity={6}>
              <div className="h-full p-4 rounded-2xl bg-zinc-900/70 border border-white/10 hover:border-white/25 transition-colors flex flex-col justify-between gap-1.5 relative">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-mono font-bold text-zinc-500">
                    STEP {s.step}
                  </span>
                  {idx < orderingSteps.length - 1 && (
                    <ArrowRight className="w-3.5 h-3.5 text-zinc-600 hidden lg:block" />
                  )}
                </div>
                <div className="text-sm font-bold text-white font-['Sora']">{s.title}</div>
                <p className="text-[11px] text-zinc-400 leading-snug">{s.desc}</p>
              </div>
            </Tilt3DCard>
          ))}
        </div>
      </Reveal3D>

      {/* ── SECTION 1: 3 EQUAL-HEIGHT 3D SERVICE CARDS ── */}
      <section aria-labelledby="map-pricelist-heading" className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-4 border-b border-white/[0.08]">
          <div>
            <span className="text-[10px] font-mono font-bold uppercase tracking-widest text-zinc-500">
              DAFTAR PAKET PEMBUATAN MAP
            </span>
            <h2
              id="map-pricelist-heading"
              className="text-xl sm:text-2xl font-extrabold text-white mt-1 font-['Sora']"
            >
              Pilih Kategori Map Sesuai Kebutuhan Project
            </h2>
          </div>

          <a
            href={discordUrl}
            target="_blank"
            rel="noreferrer"
            className="nav-click-fx px-4 py-2 rounded-xl text-xs font-bold text-white bg-white/[0.07] hover:bg-white/[0.14] border border-white/15 flex items-center gap-2 transition-colors self-start sm:self-auto"
          >
            <MessageSquare className="w-3.5 h-3.5" />
            <span>Discord Server Resmi</span>
          </a>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 items-stretch">
          {services.map((srv, idx) => (
            <Reveal3D key={srv.id} delayMs={idx * 55} className="h-full">
              <Tilt3DCard intensity={9} className="h-full">
                <article
                  id={srv.id}
                  className="h-full p-5 sm:p-6 rounded-2xl bg-gradient-to-b from-zinc-900/90 to-zinc-950/90 border border-white/10 hover:border-white/30 transition-colors duration-200 flex flex-col shadow-xl"
                >
                  {/* 1. Service Tag */}
                  <div className="flex items-center justify-between gap-2 mb-3">
                    <span className="text-[11px] font-mono font-bold uppercase tracking-wider text-zinc-400">
                      {srv.category}
                    </span>
                    <span className="px-2.5 py-0.5 rounded-full text-[10px] font-mono bg-white/[0.06] text-zinc-200 border border-white/10">
                      Custom Build
                    </span>
                  </div>

                  {/* 2. Title */}
                  <h3 className="text-xl font-extrabold text-white font-['Sora'] mb-4">
                    {srv.title}
                  </h3>

                  {/* 3. Main Price Range + Tier Breakdown */}
                  <div className="p-4 rounded-xl bg-black/50 border border-white/10 space-y-3 mb-4">
                    <div className="space-y-1">
                      <span className="text-[10px] font-mono uppercase tracking-wider text-zinc-400 block">
                        Full package
                      </span>
                      <div
                        className="font-black font-mono text-white whitespace-nowrap tabular-nums tracking-tight"
                        style={{ fontSize: "clamp(0.95rem, 2.2vw, 1.2rem)" }}
                      >
                        {srv.fullRange}
                      </div>
                    </div>

                    {(srv.freeAssetTier || srv.premiumAssetTier) && (
                      <div className="pt-3 border-t border-white/10 space-y-2">
                        {srv.freeAssetTier && (
                          <div className="flex items-center justify-between gap-2 text-xs">
                            <span className="text-zinc-400 shrink-0">Free Asset</span>
                            <span className="font-mono font-semibold text-zinc-200 whitespace-nowrap tabular-nums text-[11px] sm:text-xs">
                              {srv.freeAssetTier}
                            </span>
                          </div>
                        )}
                        {srv.premiumAssetTier && (
                          <div className="flex items-center justify-between gap-2 text-xs">
                            <span className="text-zinc-400 shrink-0">Premium Costume</span>
                            <span className="font-mono font-semibold text-white whitespace-nowrap tabular-nums text-[11px] sm:text-xs">
                              {srv.premiumAssetTier}
                            </span>
                          </div>
                        )}
                      </div>
                    )}
                  </div>

                  {/* 4. Pricing Note */}
                  <p className="text-xs text-zinc-400 leading-relaxed mb-4 min-h-[2.5rem]">
                    {srv.note}
                  </p>

                  {/* 5. Full Feature List */}
                  <ul className="space-y-2.5 pt-4 border-t border-white/10 text-xs text-zinc-300 flex-1 mb-6">
                    {srv.features.map((feat, fIdx) => (
                      <li key={fIdx} className="flex items-start gap-2">
                        <Sparkles className="w-3.5 h-3.5 text-zinc-400 shrink-0 mt-0.5" />
                        <span className="leading-snug">{feat}</span>
                      </li>
                    ))}
                  </ul>

                  {/* 6. Discord Ticket CTA */}
                  <button
                    type="button"
                    onClick={() => handleOpenDiscordOrder(srv)}
                    className="nav-click-fx w-full py-3 px-4 rounded-xl text-xs font-bold text-zinc-950 bg-white hover:bg-zinc-200 transition-colors flex items-center justify-center gap-2 shadow-md cursor-pointer"
                  >
                    <Ticket className="w-3.5 h-3.5" />
                    <span>Order via Discord Ticket</span>
                  </button>
                </article>
              </Tilt3DCard>
            </Reveal3D>
          ))}
        </div>

        {/* Scope Variation Note */}
        <div className="flex items-center gap-2.5 px-4 py-3 rounded-xl bg-zinc-900/50 border border-white/[0.08] text-xs text-zinc-400">
          <Compass className="w-4 h-4 text-zinc-300 shrink-0" />
          <span>
            <strong className="text-zinc-200">Catatan Tarif:</strong> Harga bervariasi menyesuaikan scope pekerjaan, area map, jumlah checkpoint, serta kebutuhan sistem dan kustomisasi aset.
          </span>
        </div>
      </section>

      {/* ── SECTION 2: OFFICIAL GOPAY MERCHANT QRIS (CLEAN QR + 3D CARD, NO NMID/TERMINAL BOX) ── */}
      <Reveal3D>
        <section
          aria-labelledby="qris-payment-heading"
          className="p-5 sm:p-8 rounded-3xl bg-gradient-to-b from-zinc-900/90 to-zinc-950/95 border border-white/15 shadow-2xl relative overflow-hidden"
        >
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center relative z-10">
            {/* Left Column: Clean Merchant Identity & Discord Ticket Flow */}
            <div className="lg:col-span-7 space-y-5">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 border border-white/20 text-[11px] font-mono font-bold text-white">
                <QrCode className="w-3.5 h-3.5 text-white" />
                <span>OFFICIAL GOPAY MERCHANT QRIS</span>
              </div>

              <div>
                <h2
                  id="qris-payment-heading"
                  className="text-2xl sm:text-3xl font-extrabold text-white font-['Sora'] tracking-tight"
                >
                  {QRIS_MERCHANT}
                </h2>
                <p className="text-xs sm:text-sm text-zinc-400 mt-1.5 leading-relaxed">
                  Scan kode QR di samping untuk melakukan pembayaran via Bank atau E-Wallet Indonesia, lalu wajib kirim bukti transfer dengan <strong className="text-white">Open Ticket di Server Discord Resmi</strong> kami.
                </p>
              </div>

              {/* Payment Method Chips */}
              <div className="space-y-2">
                <span className="text-xs font-semibold text-zinc-300 block">
                  Metode Pembayaran yang Didukung:
                </span>
                <div className="flex flex-wrap gap-2 text-xs font-mono font-medium text-zinc-200">
                  <span className="px-2.5 py-1 rounded-lg bg-white/5 border border-white/10">GoPay</span>
                  <span className="px-2.5 py-1 rounded-lg bg-white/5 border border-white/10">BCA Mobile</span>
                  <span className="px-2.5 py-1 rounded-lg bg-white/5 border border-white/10">Livin&apos; Mandiri</span>
                  <span className="px-2.5 py-1 rounded-lg bg-white/5 border border-white/10">BNI Mobile</span>
                  <span className="px-2.5 py-1 rounded-lg bg-white/5 border border-white/10">BRImo</span>
                  <span className="px-2.5 py-1 rounded-lg bg-white/5 border border-white/10">DANA / OVO / ShopeePay</span>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex flex-wrap items-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={openQrModal}
                  className="nav-click-fx px-4 py-2.5 rounded-xl bg-white text-zinc-950 font-bold text-xs hover:bg-zinc-200 transition-colors flex items-center gap-2 cursor-pointer shadow-md"
                >
                  <Maximize2 className="w-4 h-4" />
                  <span>Lihat QR Fullscreen</span>
                </button>

                <button
                  type="button"
                  onClick={handleDownloadQr}
                  className="nav-click-fx px-4 py-2.5 rounded-xl bg-zinc-900 hover:bg-zinc-800 text-zinc-200 hover:text-white border border-white/15 font-semibold text-xs transition-colors flex items-center gap-2 cursor-pointer"
                >
                  <Download className="w-4 h-4" />
                  <span>Download QR Code</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleOpenDiscordOrder()}
                  className="nav-click-fx px-4 py-2.5 rounded-xl bg-indigo-500/20 hover:bg-indigo-500/30 text-indigo-200 border border-indigo-400/35 font-semibold text-xs transition-colors flex items-center gap-2 cursor-pointer"
                >
                  <Ticket className="w-4 h-4" />
                  <span>Konfirmasi via Discord Ticket</span>
                </button>
              </div>
            </div>

            {/* Right Column: Clean Square QR Card with 3D Interactive Tilt */}
            <div className="lg:col-span-5 flex flex-col items-center">
              {qrLoadError ? (
                <div className="w-full max-w-[260px] aspect-square rounded-2xl bg-zinc-900 border border-rose-500/30 p-6 flex flex-col items-center justify-center text-center space-y-4">
                  <AlertCircle className="w-10 h-10 text-rose-400" />
                  <div className="space-y-1">
                    <p className="text-xs font-bold text-white">QR failed to load</p>
                    <p className="text-[11px] text-zinc-400">
                      QR gagal dimuat. Silakan buka Ticket di Discord server kami untuk menerima QRIS resmi.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleOpenDiscordOrder()}
                    className="px-4 py-2 rounded-xl bg-white text-zinc-950 font-bold text-xs flex items-center gap-1.5 cursor-pointer"
                  >
                    <Ticket className="w-3.5 h-3.5" />
                    <span>Open Discord Ticket</span>
                  </button>
                </div>
              ) : (
                <Tilt3DCard intensity={10}>
                  <button
                    type="button"
                    onClick={openQrModal}
                    aria-label="Klik gambar untuk preview QRIS resolusi tinggi"
                    className="group relative w-full max-w-[260px] aspect-square bg-white p-2.5 rounded-2xl shadow-[0_14px_45px_rgba(0,0,0,0.85)] border border-white/25 cursor-pointer overflow-hidden focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
                  >
                    <img
                      src={qrisImg}
                      alt="QRIS Resmi JOVERSE STUDIO"
                      width={450}
                      height={450}
                      loading="lazy"
                      onError={() => setQrLoadError(true)}
                      className="w-full h-full object-contain rounded-xl select-none"
                    />
                    <div className="absolute inset-0 bg-black/45 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center rounded-2xl">
                      <span className="px-3 py-1.5 rounded-xl bg-white text-zinc-950 font-bold text-xs flex items-center gap-1.5 shadow-xl">
                        <Maximize2 className="w-3.5 h-3.5" />
                        <span>Preview Resolusi Tinggi</span>
                      </span>
                    </div>
                  </button>
                </Tilt3DCard>
              )}

              <div className="flex items-center gap-1.5 text-[11px] text-zinc-400 font-mono mt-3">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
                <span>Klik QR untuk preview resolusi tinggi</span>
              </div>
            </div>
          </div>
        </section>
      </Reveal3D>

      {/* ── ACCESSIBLE LIGHTBOX MODAL FULLSCREEN QRIS ── */}
      {isQrModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 backdrop-blur-md p-3 sm:p-6 overflow-y-auto"
          role="dialog"
          aria-modal="true"
          aria-labelledby="qr-modal-title"
          onClick={closeQrModal}
        >
          <div
            ref={modalRef}
            className="relative w-full max-w-md bg-zinc-950 border border-white/20 rounded-3xl p-4 sm:p-6 shadow-2xl flex flex-col items-center space-y-4 my-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="w-full flex items-center justify-between border-b border-white/10 pb-3">
              <div className="flex items-center gap-2">
                <QrCode className="w-4 h-4 text-white" />
                <span id="qr-modal-title" className="text-xs font-bold font-mono text-white">
                  {QRIS_MERCHANT} &middot; QRIS
                </span>
              </div>
              <button
                ref={closeBtnRef}
                type="button"
                onClick={closeQrModal}
                aria-label="Tutup tampilan QRIS"
                className="p-1.5 rounded-lg text-zinc-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Clean Square QR Display */}
            <div className="w-full bg-white p-3 rounded-2xl flex items-center justify-center overflow-auto touch-pinch-zoom">
              {qrLoadError ? (
                <div className="py-12 px-4 text-center space-y-2">
                  <p className="text-sm font-bold text-zinc-900">QR failed to load</p>
                  <p className="text-xs text-zinc-600">Silakan Open Ticket di Discord JOVERSE STUDIO.</p>
                </div>
              ) : (
                <img
                  src={qrisImg}
                  alt="QRIS JOVERSE STUDIO High Resolution"
                  width={450}
                  height={450}
                  onError={() => setQrLoadError(true)}
                  className="w-full max-w-[340px] aspect-square object-contain rounded-xl"
                />
              )}
            </div>

            {/* Action buttons */}
            <div className="w-full flex flex-col sm:flex-row gap-2.5 pt-1">
              <button
                type="button"
                onClick={handleDownloadQr}
                className="nav-click-fx flex-1 py-2.5 px-4 rounded-xl bg-white text-zinc-950 font-bold text-xs hover:bg-zinc-200 transition-colors flex items-center justify-center gap-2 cursor-pointer"
              >
                <Download className="w-4 h-4" />
                <span>Download QR Code</span>
              </button>
              <button
                type="button"
                onClick={() => handleOpenDiscordOrder()}
                className="nav-click-fx flex-1 py-2.5 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs transition-colors flex items-center justify-center gap-2 cursor-pointer"
              >
                <Ticket className="w-4 h-4" />
                <span>Open Ticket Discord</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
