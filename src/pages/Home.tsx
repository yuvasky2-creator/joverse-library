import React, { Suspense, lazy, useEffect, useRef, useState } from "react";
import {
  Zap,
  Sliders,
  TrendingUp,
  Tag,
  LayoutGrid,
  ArrowRight,
  Shield,
  Sparkles,
  Lock,
  Images,
} from "lucide-react";
import { FeedbackAndLikeSection } from "@/components/home/FeedbackAndLikeSection";
import { Tilt3DCard, Reveal3D } from "@/components/ui/MotionPrimitives";
import { getSiteConfig } from "@/config/siteConfig";

const Hero3DStage = lazy(() => import("@/components/home/Hero3DStage"));

interface HomeProps {
  onRouteChange: (route: string) => void;
}

export const Home: React.FC<HomeProps> = ({ onRouteChange }) => {
  const config = getSiteConfig();
  const logoUrl = config.branding.logoUrl || "/joverse-library-logo.png";

  const heroSentinelRef = useRef<HTMLDivElement | null>(null);
  const [shouldLoad3D, setShouldLoad3D] = useState(false);

  // Lazy-load Hero3DStage ONLY when hero enters viewport (never blocking first paint)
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

  // 6 Fitur Resmi sesuai 6 Tab Navigasi
  const CORE_TOOLS = [
    {
      id: "bypass",
      label: "Bypass Audio",
      desc: "Transcoder audio pitch & semitone untuk meminimalkan risiko moderasi acrCloud Roblox.",
      icon: <Zap className="w-5 h-5 text-zinc-200" />,
      badge: "AUDIO",
    },
    {
      id: "editor",
      label: "Manual Editor",
      desc: "Equalizer 9-Band interaktif, modulasi tempo, cut/trim presisi, dan DJ FX filter.",
      icon: <Sliders className="w-5 h-5 text-zinc-200" />,
      badge: "DSP STUDIO",
    },
    {
      id: "gallery",
      label: "Showcase Gallery",
      desc: "Galeri foto hasil build map Roblox resolusi tinggi (1-20 foto per album) tanpa terpotong.",
      icon: <Images className="w-5 h-5 text-zinc-200" />,
      badge: "GALLERY",
    },
    {
      id: "stats",
      label: "Stats & Analytics",
      desc: "Statistik penggunaan real-time: kunjungan unik, sesi aktif live, dan eksekusi tools aktual.",
      icon: <TrendingUp className="w-5 h-5 text-zinc-200" />,
      badge: "MONITOR",
    },
    {
      id: "pricing",
      label: "Pricing Layanan Map",
      desc: "Price list jasa pembuatan Map Hangout, Ekspedisi & Obstacle dengan pembayaran QRIS resmi.",
      icon: <Tag className="w-5 h-5 text-zinc-200" />,
      badge: "COMMISSION",
    },
    {
      id: "portfolio",
      label: "Portofolio Map",
      desc: "Showcase karya map Roblox dengan deteksi data, status, dan player aktif real-time dari Roblox API.",
      icon: <LayoutGrid className="w-5 h-5 text-zinc-200" />,
      badge: "SHOWCASE",
    },
  ];

  const FAQ_ITEMS = [
    {
      q: "Apakah audio saya diunggah ke server eksternal?",
      a: "Tidak. Seluruh pemrosesan audio (pitch shift, EQ, dan transcoding WAV/OGG/MP3) dilakukan 100% secara lokal di browser Anda menggunakan Web Audio API.",
    },
    {
      q: "Apa saja format audio yang didukung?",
      a: "Website mendukung file input MP3, WAV, OGG, FLAC, dan M4A dengan batas ukuran hingga 100 MB. Hasil ekspor tersedia dalam format OGG, WAV, dan MP3.",
    },
    {
      q: "Bagaimana cara memesan jasa pembuatan Map Roblox?",
      a: "Buka tab Pricing untuk melihat paket Map Hangout, Map Ekspedisi, dan Map Obstacle, lalu klik 'Order via Discord Ticket' untuk open ticket di server Discord resmi Joverse Studio.",
    },
    {
      q: "Bagaimana cara melihat karya map Roblox Joverse Studio?",
      a: "Kunjungi tab Portofolio untuk melihat status live dan statistik map langsung dari Roblox API, serta tab Gallery untuk dokumentasi screenshot resolusi tinggi.",
    },
  ];

  const StaticHeroFallback = (
    <div className="w-full max-w-[440px] h-[280px] sm:h-[320px] mx-auto flex items-center justify-center">
      <div className="w-24 h-24 sm:w-28 sm:h-28 rounded-2xl bg-black/75 p-2 border border-white/20 flex items-center justify-center">
        <img
          src={logoUrl}
          alt="JOVERSE LIBRARY"
          width={112}
          height={112}
          className="w-full h-full object-contain"
        />
      </div>
    </div>
  );

  return (
    <div className="relative min-h-screen">
      {/* ── HERO SECTION DENGAN 3D VISUAL STAGE ── */}
      <section className="relative px-4 pt-12 pb-20 sm:pt-16 sm:pb-24 overflow-hidden border-b border-white/[0.08]">
        {/* Background Image */}
        <div className="absolute inset-0 z-0">
          <img
            src={config.branding.heroBgUrl || "/hero-bg.jpg"}
            alt="Joverse Studio Background"
            className="w-full h-full object-cover object-center opacity-25 select-none pointer-events-none"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#09090b] via-[#09090b]/82 to-[#09090b]/60" />
        </div>

        {/* Hero 2-Column Layout on Desktop, Stacked on Mobile (Zero Overflow on 320px) */}
        <div className="relative z-10 max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          {/* Left Typography & CTAs */}
          <div className="lg:col-span-7 flex flex-col items-center lg:items-start text-center lg:text-left">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-[11px] font-bold uppercase tracking-widest mb-6 bg-white/[0.06] border border-white/15 text-zinc-300 font-mono">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
              <span>{config.branding.siteTagline}</span>
            </div>

            <h1
              className="font-black tracking-tight leading-[1.08] mb-5 font-['Sora'] text-white"
              style={{ fontSize: "clamp(1.85rem, 4.5vw, 3.6rem)" }}
            >
              Semua Tool{" "}
              <span className="bg-gradient-to-b from-white via-zinc-200 to-zinc-400 bg-clip-text text-transparent">
                Roblox Developer
              </span>{" "}
              dalam Satu Tempat.
            </h1>

            <p className="text-zinc-400 text-sm sm:text-base max-w-xl leading-relaxed mb-8">
              {config.branding.subheadline}
            </p>

            {/* Primary CTAs */}
            <div className="flex flex-wrap items-center justify-center lg:justify-start gap-3 mb-9">
              <button
                type="button"
                onClick={() => onRouteChange("bypass")}
                className="btn-white px-5 py-3 rounded-xl text-xs font-bold text-zinc-950 flex items-center gap-2 shadow-xl active:scale-95 transition-transform cursor-pointer font-['Manrope']"
              >
                <Zap className="w-4 h-4 fill-current" />
                <span>Mulai Bypass Audio</span>
              </button>

              <button
                type="button"
                onClick={() => onRouteChange("pricing")}
                className="btn-secondary px-5 py-3 rounded-xl text-xs font-semibold text-white flex items-center gap-2 active:scale-95 transition-transform cursor-pointer font-['Manrope']"
              >
                <Tag className="w-4 h-4 text-zinc-300" />
                <span>Pricelist Map</span>
              </button>

              <button
                type="button"
                onClick={() => onRouteChange("portfolio")}
                className="px-5 py-3 rounded-xl text-xs font-semibold text-zinc-300 hover:text-white bg-white/[0.04] hover:bg-white/[0.08] border border-white/10 transition-colors cursor-pointer font-['Manrope'] flex items-center gap-2"
              >
                <LayoutGrid className="w-4 h-4 text-zinc-400" />
                <span>Portofolio</span>
              </button>
            </div>

            {/* Trust Highlights */}
            <div className="flex flex-wrap justify-center lg:justify-start gap-2.5">
              <div className="flex items-center gap-2 px-3 py-1.5 rounded-full text-[11px] text-zinc-400 bg-black/45 border border-white/[0.08]">
                <Shield className="w-3.5 h-3.5 text-zinc-300" />
                <span>Client-Side Audio DSP</span>
              </div>
              <div className="flex items-center gap-2 px-3 py-1.5 rounded-full text-[11px] text-zinc-400 bg-black/45 border border-white/[0.08]">
                <Lock className="w-3.5 h-3.5 text-zinc-300" />
                <span>100% Aman &amp; Privat</span>
              </div>
              <div className="flex items-center gap-2 px-3 py-1.5 rounded-full text-[11px] text-zinc-400 bg-black/45 border border-white/[0.08]">
                <Sparkles className="w-3.5 h-3.5 text-zinc-300" />
                <span>Format Native OGG &amp; WAV</span>
              </div>
            </div>
          </div>

          {/* Right Lazy-Loaded 3D Visual Treatment (Fixed Reserved Container = Zero CLS) */}
          <div ref={heroSentinelRef} className="lg:col-span-5">
            {shouldLoad3D ? (
              <Suspense fallback={StaticHeroFallback}>
                <Hero3DStage logoUrl={logoUrl} onNavigate={onRouteChange} />
              </Suspense>
            ) : (
              StaticHeroFallback
            )}
          </div>
        </div>
      </section>

      {/* ── FITUR & TOOLS SHOWCASE (6 KARTU SESUAI 6 TAB RESMI) ── */}
      <section className="wrap py-14 sm:py-16 max-w-7xl">
        <div className="text-center mb-10 sm:mb-12">
          <span className="text-[10px] font-mono font-bold uppercase tracking-widest px-3 py-1 rounded-full bg-white/[0.06] border border-white/10 text-zinc-400">
            PLATFORMS &amp; SERVICES
          </span>
          <h2 className="text-2xl sm:text-3xl font-extrabold text-white mt-3 font-['Sora']">
            Jelajahi Fitur JOVERSE LIBRARY
          </h2>
          <p className="text-xs sm:text-sm text-zinc-400 mt-1 max-w-md mx-auto">
            Akses utilitas audio Roblox, showcase build, statistik live, hingga komisi map dalam satu ekosistem terpadu.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 items-stretch">
          {CORE_TOOLS.map((t, idx) => (
            <Reveal3D key={t.id} delayMs={idx * 55} className="h-full">
              <Tilt3DCard intensity={6} className="h-full">
                <button
                  type="button"
                  onClick={() => onRouteChange(t.id)}
                  className="nav-click-fx group h-full w-full text-left p-6 rounded-2xl bg-zinc-900/80 hover:bg-zinc-900 border border-white/10 hover:border-white/25 flex flex-col justify-between shadow-xl cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white transition-colors"
                >
                  <div>
                    <div className="flex items-center justify-between mb-4">
                      <div className="w-10 h-10 rounded-xl bg-white/[0.06] border border-white/15 flex items-center justify-center">
                        {t.icon}
                      </div>
                      <span className="text-[10px] font-mono font-bold text-zinc-500 uppercase tracking-wider px-2 py-0.5 rounded bg-black/40 border border-white/5">
                        {t.badge}
                      </span>
                    </div>

                    <h3 className="text-base font-bold text-white group-hover:text-zinc-200 transition-colors font-['Sora']">
                      {t.label}
                    </h3>
                    <p className="text-xs text-zinc-400 mt-2 leading-relaxed">
                      {t.desc}
                    </p>
                  </div>

                  <div className="mt-6 pt-3 border-t border-white/5 flex items-center gap-1.5 text-xs font-semibold text-zinc-300 group-hover:text-white transition-colors">
                    <span>Buka {t.label}</span>
                    <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
                  </div>
                </button>
              </Tilt3DCard>
            </Reveal3D>
          ))}
        </div>
      </section>

      {/* ── SECTION INTERAKTIF PENGGUNA: LIKE, FEEDBACK & RATING ── */}
      <div className="wrap max-w-7xl">
        <FeedbackAndLikeSection />
      </div>

      {/* ── FAQ SECTION ── */}
      <section className="wrap py-14 sm:py-16 max-w-4xl border-t border-white/[0.08]">
        <div className="text-center mb-10">
          <span className="text-[10px] font-mono font-bold uppercase tracking-widest text-zinc-500">
            BANTUAN &amp; INFORMASI
          </span>
          <h2 className="text-2xl sm:text-3xl font-extrabold text-white mt-1 font-['Sora']">
            Pertanyaan yang Sering Diajukan
          </h2>
        </div>

        <div className="space-y-3">
          {FAQ_ITEMS.map((faq, i) => (
            <details
              key={i}
              className="group p-5 rounded-2xl bg-zinc-900/70 border border-white/10 transition-colors cursor-pointer"
            >
              <summary className="flex items-center justify-between text-sm font-bold text-white list-none select-none">
                <span>{faq.q}</span>
              </summary>
              <p className="text-xs text-zinc-400 mt-3 pt-3 border-t border-white/5 leading-relaxed">
                {faq.a}
              </p>
            </details>
          ))}
        </div>
      </section>
    </div>
  );
};
