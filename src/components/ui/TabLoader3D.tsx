import React from "react";

interface TabLoader3DProps {
  visible: boolean;
  targetLabel: string;
  mode?: "tab" | "entrance";
  customMessage?: string;
}

/**
 * TabLoader3D
 * Overlay loading screen 3D ultra-smooth (hanya GPU transform & opacity)
 * saat verifikasi Discord, selesai autentikasi, maupun perpindahan tab.
 */
export const TabLoader3D: React.FC<TabLoader3DProps> = ({
  visible,
  targetLabel,
  mode = "tab",
  customMessage,
}) => {
  if (!visible) return null;

  const isEntrance = mode === "entrance";
  const animMs = isEntrance ? 820 : 420;
  const headingText =
    customMessage ||
    (isEntrance
      ? "Verifikasi Berhasil! Menyiapkan Workspace..."
      : `Membuka ${targetLabel}`);

  return (
    <div
      role="status"
      aria-live="polite"
      aria-label={isEntrance ? "Memasuki Joverse Library" : `Memuat halaman ${targetLabel}`}
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#050507]/85 backdrop-blur-lg pointer-events-auto select-none animate-tabLoaderFade"
    >
      <style>{`
        @keyframes tabLoaderFade {
          0% { opacity: 0; transform: scale(1.02); }
          18% { opacity: 1; transform: scale(1); }
          88% { opacity: 1; transform: scale(1); }
          100% { opacity: 0.98; transform: scale(1); }
        }
        @keyframes loaderCardPop {
          0% { opacity: 0; transform: translate3d(0, 14px, 0) scale(0.94); }
          100% { opacity: 1; transform: translate3d(0, 0, 0) scale(1); }
        }
        @keyframes joverseCubeSpin {
          0% { transform: rotateX(-24deg) rotateY(0deg); }
          100% { transform: rotateX(-24deg) rotateY(360deg); }
        }
        @keyframes joverseRingSpinA {
          0% { transform: rotateX(70deg) rotateZ(0deg); }
          100% { transform: rotateX(70deg) rotateZ(360deg); }
        }
        @keyframes joverseRingSpinB {
          0% { transform: rotateY(65deg) rotateZ(360deg); }
          100% { transform: rotateY(65deg) rotateZ(0deg); }
        }
        @keyframes joverseProgressSlide {
          0% { transform: scaleX(0.06); }
          65% { transform: scaleX(0.86); }
          100% { transform: scaleX(1); }
        }
        .animate-tabLoaderFade {
          animation: tabLoaderFade ${animMs}ms cubic-bezier(0.22, 1, 0.36, 1) forwards;
        }
        .loader3d-card {
          animation: loaderCardPop 320ms cubic-bezier(0.22, 1, 0.36, 1) forwards;
          will-change: transform, opacity;
        }
        .loader3d-scene {
          perspective: 760px;
          transform-style: preserve-3d;
        }
        .loader3d-cube {
          position: relative;
          width: 52px;
          height: 52px;
          transform-style: preserve-3d;
          animation: joverseCubeSpin 1.35s linear infinite;
          will-change: transform;
        }
        .loader3d-face {
          position: absolute;
          inset: 0;
          border-radius: 11px;
          border: 1.5px solid rgba(255, 255, 255, 0.5);
          background: linear-gradient(135deg, rgba(255, 255, 255, 0.2), rgba(56, 189, 248, 0.06));
          box-shadow: inset 0 0 18px rgba(255, 255, 255, 0.1);
          backface-visibility: visible;
        }
        .loader3d-ring-a {
          animation: joverseRingSpinA 1.65s linear infinite;
          transform-style: preserve-3d;
          will-change: transform;
        }
        .loader3d-ring-b {
          animation: joverseRingSpinB 2.05s linear infinite;
          transform-style: preserve-3d;
          will-change: transform;
        }
        .loader3d-bar {
          animation: joverseProgressSlide ${animMs}ms cubic-bezier(0.22, 1, 0.36, 1) forwards;
          transform-origin: left center;
          will-change: transform;
        }
        @media (prefers-reduced-motion: reduce) {
          .loader3d-cube,
          .loader3d-ring-a,
          .loader3d-ring-b {
            animation: none !important;
          }
        }
      `}</style>

      <div className="loader3d-card flex flex-col items-center gap-5 px-9 py-8 rounded-3xl bg-zinc-950/90 border border-white/15 shadow-[0_32px_100px_rgba(0,0,0,0.88)]">
        {/* 3D Isometric Cube + Dual Orbital Rings */}
        <div className="relative w-32 h-32 flex items-center justify-center loader3d-scene">
          <div className="absolute inset-1 rounded-full border border-emerald-400/45 loader3d-ring-a" />
          <div className="absolute inset-3.5 rounded-full border border-sky-400/40 loader3d-ring-b" />

          <div className="loader3d-cube">
            <div className="loader3d-face" style={{ transform: "translateZ(26px)" }} />
            <div className="loader3d-face" style={{ transform: "rotateY(180deg) translateZ(26px)" }} />
            <div className="loader3d-face" style={{ transform: "rotateY(90deg) translateZ(26px)" }} />
            <div className="loader3d-face" style={{ transform: "rotateY(-90deg) translateZ(26px)" }} />
            <div className="loader3d-face" style={{ transform: "rotateX(90deg) translateZ(26px)" }} />
            <div className="loader3d-face" style={{ transform: "rotateX(-90deg) translateZ(26px)" }} />
          </div>
        </div>

        {/* Brand & Target Label */}
        <div className="text-center space-y-1.5">
          <div className="text-[10px] font-mono font-bold uppercase tracking-[0.26em] text-zinc-400">
            JOVERSE STUDIO LIBRARY
          </div>
          <div className="text-sm sm:text-base font-extrabold text-white font-['Sora'] tracking-tight">
            {headingText}
          </div>
        </div>

        {/* Smooth ScaleX Loading Bar */}
        <div className="w-48 h-1 rounded-full bg-white/10 overflow-hidden">
          <div className="h-full w-full rounded-full bg-gradient-to-r from-emerald-400 via-white to-sky-400 loader3d-bar" />
        </div>
      </div>
    </div>
  );
};
