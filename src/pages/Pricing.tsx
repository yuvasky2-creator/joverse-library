import React, { useState, useEffect, useRef } from "react";
import {
  Tag,
  Sparkles,
  QrCode,
  Download,
  Copy,
  Maximize2,
  X,
  PhoneCall,
  CheckCheck,
  MessageSquare,
  AlertCircle,
  ArrowRight,
  Compass,
  ShieldCheck,
} from "lucide-react";
import { getSiteConfig, MapServiceItem } from "@/config/siteConfig";
import qrisImg from "@/assets/qris-joverse.jpg";

interface PricingProps {
  onNotify?: (msg: string, type?: "success" | "error" | "info") => void;
}

export const Pricing: React.FC<PricingProps> = ({ onNotify }) => {
  const config = getSiteConfig();
  const services = config.mapServices;
  const waNumber = config.branding.whatsappNumber || "6285888252277";

  const [isQrModalOpen, setIsQrModalOpen] = useState(false);
  const [copiedNmid, setCopiedNmid] = useState(false);
  const [qrLoadError, setQrLoadError] = useState(false);

  const modalRef = useRef<HTMLDivElement | null>(null);
  const closeBtnRef = useRef<HTMLButtonElement | null>(null);
  const lastFocusedRef = useRef<HTMLElement | null>(null);

  const QRIS_NMID = "ID1025427438631";
  const QRIS_MERCHANT = "JOVERSE STUDIO DEVELOPMEN";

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

  // Accessible Lightbox keyboard & focus trap handler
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

  const handleCopyNmid = async () => {
    try {
      await navigator.clipboard.writeText(QRIS_NMID);
      setCopiedNmid(true);
      onNotify?.("NMID disalin: ID1025427438631", "success");
      setTimeout(() => setCopiedNmid(false), 2500);
    } catch {
      onNotify?.("Gagal menyalin otomatis. Salin manual: " + QRIS_NMID, "error");
    }
  };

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

  const getOrderWhatsappUrl = (srv: MapServiceItem) => {
    const text = encodeURIComponent(
      `Halo Joverse Studio! Saya ingin memesan layanan "${srv.title}" (${srv.category} · Paket ${srv.fullRange}). Mohon info jadwal dan diskusi brief map saya.`
    );
    return `https://wa.me/${waNumber}?text=${text}`;
  };

  const handleWhatsappConfirm = () => {
    const text = encodeURIComponent(
      `Halo Joverse Studio! Saya telah melakukan transfer pembayaran melalui QRIS (${QRIS_MERCHANT} · NMID: ${QRIS_NMID}). Mohon verifikasi pembayaran saya. Terima kasih!`
    );
    window.open(`https://wa.me/${waNumber}?text=${text}`, "_blank", "noopener,noreferrer");
  };

  const orderingSteps = [
    { step: "01", title: "Brief", desc: "Kirim konsep, referensi & target ukuran map." },
    { step: "02", title: "Quote", desc: "Penentuan estimasi biaya Free Asset / Custom." },
    { step: "03", title: "Build", desc: "Pengerjaan & update progres berkala di Studio." },
    { step: "04", title: "Delivery", desc: "Review final, optimasi performa & serah terima." },
  ];

  return (
    <div className="wrap py-10 sm:py-14 max-w-7xl space-y-14 text-left">
      {/* ── HEADER ── */}
      <div className="text-center max-w-3xl mx-auto space-y-3.5">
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
        <p className="text-sm sm:text-base text-zinc-400 leading-relaxed">
          Tarif transparan jasa pembuatan map Roblox profesional dengan pilihan paket Free Asset maupun Premium Costume, teroptimasi untuk PC &amp; Mobile.
        </p>
      </div>

      {/* ── HOW ORDERING WORKS STRIP ── */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {orderingSteps.map((s, idx) => (
          <div
            key={s.step}
            className="p-4 rounded-2xl bg-zinc-900/60 border border-white/10 flex flex-col justify-between gap-1.5 relative"
          >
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
        ))}
      </div>

      {/* ── SECTION 1: 3 EQUAL-HEIGHT SERVICE CARDS ── */}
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
            href={config.branding.discordInvite}
            target="_blank"
            rel="noreferrer"
            className="px-4 py-2 rounded-xl text-xs font-bold text-white bg-white/[0.07] hover:bg-white/[0.14] border border-white/15 flex items-center gap-2 transition-colors self-start sm:self-auto"
          >
            <MessageSquare className="w-3.5 h-3.5" />
            <span>Konsultasi Discord</span>
          </a>
        </div>

        {/* Grid: 1 col mobile, 2 col tablet, 3 col desktop — strict equal-height cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 items-stretch">
          {services.map((srv) => (
            <article
              key={srv.id}
              className="h-full p-5 sm:p-6 rounded-2xl bg-zinc-900/85 border border-white/10 hover:border-white/25 transition-all duration-200 flex flex-col shadow-xl"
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

              {/* 3. Main Price Range + Tier Breakdown (Cleanly Aligned) */}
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

                <div className="pt-3 border-t border-white/10 space-y-2">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="text-zinc-400 shrink-0">Free Asset</span>
                    <span className="font-mono font-semibold text-zinc-200 whitespace-nowrap tabular-nums text-[11px] sm:text-xs">
                      {srv.freeAssetTier}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="text-zinc-400 shrink-0">Premium Costume</span>
                    <span className="font-mono font-semibold text-white whitespace-nowrap tabular-nums text-[11px] sm:text-xs">
                      {srv.premiumAssetTier}
                    </span>
                  </div>
                </div>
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

              {/* 6. CTA Button */}
              <a
                href={getOrderWhatsappUrl(srv)}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full py-3 px-4 rounded-xl text-xs font-bold text-zinc-950 bg-white hover:bg-zinc-200 transition-colors flex items-center justify-center gap-2 shadow-md active:scale-[0.98]"
              >
                <PhoneCall className="w-3.5 h-3.5" />
                <span>Order via WhatsApp</span>
              </a>
            </article>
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

      {/* ── SECTION 2: OFFICIAL GOPAY MERCHANT QRIS PAYMENT BLOCK ── */}
      <section
        aria-labelledby="qris-payment-heading"
        className="p-5 sm:p-8 rounded-3xl bg-gradient-to-b from-zinc-900/90 to-zinc-950/95 border border-white/15 shadow-2xl relative overflow-hidden"
      >
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center relative z-10">
          {/* Left Column: Merchant Info & Controls */}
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
              <p className="text-xs sm:text-sm text-zinc-400 mt-1.5">
                Standar Pembayaran Nasional (QRIS) &middot; Mendukung transfer instan dari seluruh Bank &amp; E-Wallet di Indonesia.
              </p>
            </div>

            {/* Merchant Identifiers Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="p-3.5 rounded-xl bg-zinc-900/90 border border-white/10 space-y-1">
                <span className="text-[10px] font-mono text-zinc-500 uppercase tracking-wider block">
                  NMID (National Merchant ID)
                </span>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-bold font-mono text-white tracking-wide tabular-nums">
                    {QRIS_NMID}
                  </span>
                  <button
                    type="button"
                    onClick={handleCopyNmid}
                    aria-label="Salin NMID"
                    className="px-2.5 py-1 rounded-lg text-[11px] font-mono font-semibold text-zinc-300 hover:text-white bg-white/5 hover:bg-white/15 border border-white/10 transition-colors flex items-center gap-1.5 cursor-pointer shrink-0"
                  >
                    {copiedNmid ? (
                      <>
                        <CheckCheck className="w-3.5 h-3.5 text-emerald-400" />
                        <span className="text-emerald-400">Copied</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" />
                        <span>Copy</span>
                      </>
                    )}
                  </button>
                </div>
              </div>

              <div className="p-3.5 rounded-xl bg-zinc-900/90 border border-white/10 space-y-1">
                <span className="text-[10px] font-mono text-zinc-500 uppercase tracking-wider block">
                  Terminal &amp; Registrasi Merchant
                </span>
                <span className="text-sm font-bold font-mono text-white tracking-wide tabular-nums block">
                  Terminal A01 &middot; Dicetak oleh: 93600914
                </span>
              </div>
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
                className="px-4 py-2.5 rounded-xl bg-white text-zinc-950 font-bold text-xs hover:bg-zinc-200 transition-colors flex items-center gap-2 cursor-pointer shadow-md"
              >
                <Maximize2 className="w-4 h-4" />
                <span>Lihat QR Fullscreen</span>
              </button>

              <button
                type="button"
                onClick={handleDownloadQr}
                className="px-4 py-2.5 rounded-xl bg-zinc-900 hover:bg-zinc-800 text-zinc-200 hover:text-white border border-white/15 font-semibold text-xs transition-colors flex items-center gap-2 cursor-pointer"
              >
                <Download className="w-4 h-4" />
                <span>Download QR Code</span>
              </button>

              <button
                type="button"
                onClick={handleWhatsappConfirm}
                className="px-4 py-2.5 rounded-xl bg-emerald-600/20 hover:bg-emerald-600/30 text-emerald-300 border border-emerald-500/30 font-semibold text-xs transition-colors flex items-center gap-2 cursor-pointer"
              >
                <PhoneCall className="w-4 h-4" />
                <span>Konfirmasi via WhatsApp</span>
              </button>
            </div>
          </div>

          {/* Right Column: QR Card with Reserved Aspect Ratio (Zero Layout Shift) */}
          <div className="lg:col-span-5 flex flex-col items-center">
            {qrLoadError ? (
              <div className="w-full max-w-[270px] aspect-square rounded-2xl bg-zinc-900 border border-rose-500/30 p-6 flex flex-col items-center justify-center text-center space-y-4">
                <AlertCircle className="w-10 h-10 text-rose-400" />
                <div className="space-y-1">
                  <p className="text-xs font-bold text-white">QR failed to load</p>
                  <p className="text-[11px] text-zinc-400">
                    QR gagal dimuat. Silakan hubungi kami langsung melalui WhatsApp untuk menerima QRIS resmi.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleWhatsappConfirm}
                  className="px-4 py-2 rounded-xl bg-emerald-500 text-zinc-950 font-bold text-xs flex items-center gap-1.5 cursor-pointer"
                >
                  <PhoneCall className="w-3.5 h-3.5" />
                  <span>Contact via WhatsApp</span>
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={openQrModal}
                aria-label="Klik gambar untuk preview QRIS resolusi tinggi"
                className="group relative w-full max-w-[260px] aspect-square bg-white p-2 rounded-2xl shadow-[0_12px_40px_rgba(0,0,0,0.8)] border border-white/25 cursor-pointer overflow-hidden transition-transform duration-200 hover:scale-[1.02] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
              >
                <img
                  src={qrisImg}
                  alt="QRIS Gopay Merchant JOVERSE STUDIO DEVELOPMEN NMID ID1025427438631"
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
            )}

            <div className="flex items-center gap-1.5 text-[11px] text-zinc-400 font-mono mt-3">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
              <span>Klik gambar untuk preview resolusi tinggi</span>
            </div>
          </div>
        </div>
      </section>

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
            className="relative w-full max-w-lg bg-zinc-950 border border-white/20 rounded-3xl p-4 sm:p-6 shadow-2xl flex flex-col items-center space-y-4 my-auto"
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

            {/* Pinch-zoomable high resolution QR frame */}
            <div className="w-full bg-white p-2.5 sm:p-3 rounded-2xl flex items-center justify-center overflow-auto touch-pinch-zoom max-h-[68vh]">
              {qrLoadError ? (
                <div className="py-12 px-4 text-center space-y-2">
                  <p className="text-sm font-bold text-zinc-900">QR failed to load</p>
                  <p className="text-xs text-zinc-600">Contact us via WhatsApp for direct QRIS.</p>
                </div>
              ) : (
                <img
                  src={qrisImg}
                  alt="QRIS JOVERSE STUDIO DEVELOPMEN High Resolution"
                  width={450}
                  height={450}
                  onError={() => setQrLoadError(true)}
                  className="w-full max-w-[340px] aspect-square object-contain rounded-xl"
                />
              )}
            </div>

            {/* NMID Strip */}
            <div className="w-full flex items-center justify-between text-xs font-mono p-3 rounded-xl bg-zinc-900 border border-white/10 gap-2">
              <div className="min-w-0">
                <span className="text-zinc-500 text-[10px] block">NMID RESMI:</span>
                <span className="text-white font-bold truncate block">{QRIS_NMID}</span>
              </div>
              <button
                type="button"
                onClick={handleCopyNmid}
                className="px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white text-xs font-bold transition-colors cursor-pointer flex items-center gap-1.5 shrink-0"
              >
                {copiedNmid ? <CheckCheck className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copiedNmid ? "Copied" : "Copy NMID"}</span>
              </button>
            </div>

            {/* Action buttons */}
            <div className="w-full flex flex-col sm:flex-row gap-2.5 pt-1">
              <button
                type="button"
                onClick={handleDownloadQr}
                className="flex-1 py-2.5 px-4 rounded-xl bg-white text-zinc-950 font-bold text-xs hover:bg-zinc-200 transition-colors flex items-center justify-center gap-2 cursor-pointer"
              >
                <Download className="w-4 h-4" />
                <span>Download QR Code</span>
              </button>
              <button
                type="button"
                onClick={handleWhatsappConfirm}
                className="flex-1 py-2.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs transition-colors flex items-center justify-center gap-2 cursor-pointer"
              >
                <PhoneCall className="w-4 h-4" />
                <span>Konfirmasi via WhatsApp</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
