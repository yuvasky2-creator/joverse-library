import React from "react";

interface TabLoader3DProps {
  visible: boolean;
  targetLabel: string;
}

/**
 * TabLoader3D
 * Overlay loading screen 3D ringan (hanya transform & opacity GPU)
 * saat pengguna berpindah tab navigasi utama.
 */
export const TabLoader3D: React.FC<TabLoader3DProps> = ({
  visible,
  targetLabel,
}) => {
  if (!visible) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      aria-label={`Memuat halaman ${targetLabel}`}
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#050507]/80 backdrop-blur-md pointer-events-auto select-none animate-tabLoaderFade"
    >
      <style>{`
        @keyframes tabLoaderFade {
          0% { opacity: 0; }
          18% { opacity: 1; }
          85% { opacity: 1; }
          100% { opacity: 0.96; }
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
          0% { transform: scaleX(0.08); }
          60% { transform: scaleX(0.82); }
          100% { transform: scaleX(1); }
        }
        .animate-tabLoaderFade {
          animation: tabLoaderFade 420ms cubic-bezier(0.22, 1, 0.36, 1) forwards;
        }
        .loader3d-scene {
          perspective: 720px;
          transform-style: preserve-3d;
        }
        .loader3d-cube {
          position: relative;
          width: 48px;
          height: 48px;
          transform-style: preserve-3d;
          animation: joverseCubeSpin 1.15s linear infinite;
          will-change: transform;
        }
        .loader3d-face {
          position: absolute;
          inset: 0;
          border-radius: 10px;
          border: 1.5px solid rgba(255, 255, 255, 0.45);
          background: linear-gradient(135deg, rgba(255, 255, 255, 0.16), rgba(255, 255, 255, 0.03));
          box-shadow: inset 0 0 18px rgba(255, 255, 255, 0.08);
          backface-visibility: visible;
        }
        .loader3d-ring-a {
          animation: joverseRingSpinA 1.6s linear infinite;
          transform-style: preserve-3d;
          will-change: transform;
        }
        .loader3d-ring-b {
          animation: joverseRingSpinB 2s linear infinite;
          transform-style: preserve-3d;
          will-change: transform;
        }
        .loader3d-bar {
          animation: joverseProgressSlide 420ms cubic-bezier(0.22, 1, 0.36, 1) forwards;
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

      <div className="flex flex-col items-center gap-5 px-8 py-7 rounded-3xl bg-zinc-950/90 border border-white/15 shadow-[0_30px_90px_rgba(0,0,0,0.85)]">
        {/* 3D Isometric Cube + Dual Orbital Rings */}
        <div className="relative w-28 h-28 flex items-center justify-center loader3d-scene">
          <div className="absolute inset-1 rounded-full border border-emerald-400/40 loader3d-ring-a" />
          <div className="absolute inset-3 rounded-full border border-sky-400/35 loader3d-ring-b" />

          <div className="loader3d-cube">
            <div className="loader3d-face" style={{ transform: "translateZ(24px)" }} />
            <div className="loader3d-face" style={{ transform: "rotateY(180deg) translateZ(24px)" }} />
            <div className="loader3d-face" style={{ transform: "rotateY(90deg) translateZ(24px)" }} />
            <div className="loader3d-face" style={{ transform: "rotateY(-90deg) translateZ(24px)" }} />
            <div className="loader3d-face" style={{ transform: "rotateX(90deg) translateZ(24px)" }} />
            <div className="loader3d-face" style={{ transform: "rotateX(-90deg) translateZ(24px)" }} />
          </div>
        </div>

        {/* Brand & Target Label */}
        <div className="text-center space-y-1.5">
          <div className="text-[10px] font-mono font-bold uppercase tracking-[0.26em] text-zinc-400">
            JOVERSE STUDIO
          </div>
          <div className="text-sm font-extrabold text-white font-['Sora'] tracking-tight">
            Membuka {targetLabel}
          </div>
        </div>

        {/* Smooth ScaleX Loading Bar */}
        <div className="w-44 h-1 rounded-full bg-white/10 overflow-hidden">
          <div className="h-full w-full rounded-full bg-gradient-to-r from-emerald-400 via-white to-sky-400 loader3d-bar" />
        </div>
      </div>
    </div>
  );
};
