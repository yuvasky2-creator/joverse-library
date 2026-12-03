import React, { useEffect, useRef, useState } from "react";
import { Zap, Sliders, Images, LayoutGrid } from "lucide-react";

interface Hero3DStageProps {
  logoUrl: string;
  onNavigate: (route: string) => void;
}

function isLowPowerDevice(): boolean {
  if (typeof window === "undefined") return true;
  if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) {
    return true;
  }
  const nav = navigator as Navigator & {
    deviceMemory?: number;
    connection?: { saveData?: boolean };
  };
  if (nav.connection?.saveData) return true;
  if (typeof nav.hardwareConcurrency === "number" && nav.hardwareConcurrency <= 2) {
    return true;
  }
  if (typeof nav.deviceMemory === "number" && nav.deviceMemory <= 2) {
    return true;
  }
  return false;
}

export const Hero3DStage: React.FC<Hero3DStageProps> = ({
  logoUrl,
  onNavigate,
}) => {
  const stageRef = useRef<HTMLDivElement | null>(null);
  const sceneRef = useRef<HTMLDivElement | null>(null);
  const [lowPower] = useState<boolean>(() => isLowPowerDevice());
  const isVisibleRef = useRef<boolean>(true);
  const targetTiltRef = useRef({ rx: 6, ry: -8 });
  const currentTiltRef = useRef({ rx: 6, ry: -8 });

  useEffect(() => {
    if (lowPower) return;

    let rafId = 0;
    let isRunning = false;
    let angle = 0;

    const el = stageRef.current;
    const observer =
      el && "IntersectionObserver" in window
        ? new IntersectionObserver(
            ([entry]) => {
              isVisibleRef.current = entry.isIntersecting;
              if (entry.isIntersecting && !document.hidden && !isRunning) {
                startLoop();
              }
            },
            { threshold: 0.05 }
          )
        : null;

    if (el && observer) {
      observer.observe(el);
    }

    const tick = () => {
      if (document.hidden || !isVisibleRef.current) {
        isRunning = false;
        return;
      }

      angle += 0.015;
      const idleRx = 5 + Math.sin(angle) * 2.2;
      const idleRy = -6 + Math.cos(angle * 0.8) * 3.0;

      const tx = targetTiltRef.current.rx || idleRx;
      const ty = targetTiltRef.current.ry || idleRy;

      currentTiltRef.current.rx += (tx - currentTiltRef.current.rx) * 0.07;
      currentTiltRef.current.ry += (ty - currentTiltRef.current.ry) * 0.07;

      if (sceneRef.current) {
        sceneRef.current.style.transform = `perspective(1000px) rotateX(${currentTiltRef.current.rx.toFixed(2)}deg) rotateY(${currentTiltRef.current.ry.toFixed(2)}deg)`;
      }

      rafId = requestAnimationFrame(tick);
    };

    const startLoop = () => {
      if (isRunning || lowPower || document.hidden || !isVisibleRef.current) return;
      isRunning = true;
      rafId = requestAnimationFrame(tick);
    };

    const handlePointerMove = (e: PointerEvent) => {
      if (!stageRef.current || e.pointerType === "touch") return;
      const rect = stageRef.current.getBoundingClientRect();
      const nx = (e.clientX - rect.left) / rect.width - 0.5;
      const ny = (e.clientY - rect.top) / rect.height - 0.5;
      targetTiltRef.current = {
        rx: -ny * 14,
        ry: nx * 18,
      };
    };

    const handlePointerLeave = () => {
      targetTiltRef.current = { rx: 0, ry: 0 };
    };

    const handleVisibility = () => {
      if (!document.hidden && isVisibleRef.current) {
        startLoop();
      }
    };

    el?.addEventListener("pointermove", handlePointerMove, { passive: true });
    el?.addEventListener("pointerleave", handlePointerLeave, { passive: true });
    document.addEventListener("visibilitychange", handleVisibility);

    startLoop();

    return () => {
      cancelAnimationFrame(rafId);
      isRunning = false;
      observer?.disconnect();
      el?.removeEventListener("pointermove", handlePointerMove);
      el?.removeEventListener("pointerleave", handlePointerLeave);
      document.removeEventListener("visibilitychange", handleVisibility);
    };
  }, [lowPower]);

  return (
    <div
      ref={stageRef}
      className="relative w-full max-w-[440px] h-[280px] sm:h-[320px] mx-auto select-none flex items-center justify-center"
      aria-label="JOVERSE Studio Interactive 3D Emblem"
    >
      {/* Subtle 3D Grid Plane Backdrop (Static transform only) */}
      <div
        aria-hidden="true"
        className="absolute inset-4 rounded-3xl border border-white/[0.08] bg-gradient-to-br from-white/[0.04] via-transparent to-white/[0.02]"
        style={{
          backgroundImage:
            "radial-gradient(circle at 50% 45%, rgba(255,255,255,0.08) 0%, transparent 65%), linear-gradient(rgba(255,255,255,0.04) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.04) 1px, transparent 1px)",
          backgroundSize: "100% 100%, 28px 28px, 28px 28px",
          transform: "perspective(800px) rotateX(18deg) scale(0.95)",
        }}
      />

      {/* 3D Layered Scene */}
      <div
        ref={sceneRef}
        className="relative w-full h-full flex items-center justify-center will-change-transform"
        style={{
          transformStyle: "preserve-3d",
          transform: "perspective(1000px) rotateX(6deg) rotateY(-8deg)",
        }}
      >
        {/* Depth Shadow Plate */}
        <div
          aria-hidden="true"
          className="absolute w-56 h-32 rounded-3xl bg-black/70 border border-white/10"
          style={{ transform: "translateZ(-24px) translateY(16px)" }}
        />

        {/* Central 3D Card Plate */}
        <div
          onClick={() => onNavigate("bypass")}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              onNavigate("bypass");
            }
          }}
          className="relative px-7 py-6 rounded-2xl bg-gradient-to-b from-zinc-900/95 to-black/95 border border-white/25 cursor-pointer flex flex-col items-center gap-3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
          style={{
            transformStyle: "preserve-3d",
            transform: "translateZ(24px)",
          }}
        >
          {/* Floating Emblem Logo */}
          <div
            className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl bg-black/80 p-1.5 border border-white/25 flex items-center justify-center"
            style={{ transform: "translateZ(26px)" }}
          >
            <img
              src={logoUrl}
              alt="JOVERSE LIBRARY"
              width={80}
              height={80}
              className="w-full h-full object-contain"
            />
          </div>

          {/* 3D Extruded Wordmark */}
          <div
            className="relative text-center"
            style={{ transformStyle: "preserve-3d", transform: "translateZ(18px)" }}
          >
            <div
              aria-hidden="true"
              className="font-['Sora'] font-black text-2xl sm:text-3xl tracking-widest text-zinc-700 select-none"
              style={{ transform: "translateZ(-8px) translateY(2px)" }}
            >
              JOVERSE
            </div>
            <div className="font-['Sora'] font-black text-2xl sm:text-3xl tracking-widest bg-gradient-to-b from-white via-zinc-100 to-zinc-400 bg-clip-text text-transparent -mt-8 sm:-mt-9">
              JOVERSE
            </div>
            <div className="text-[10px] font-mono tracking-[0.28em] text-zinc-400 uppercase mt-1">
              STUDIO LIBRARY
            </div>
          </div>

          {/* Live Equalizer Bars (GPU scaleY transform only) */}
          <div
            aria-hidden="true"
            className="flex items-end justify-center gap-1.5 h-5 pt-1"
            style={{ transform: "translateZ(16px)" }}
          >
            {[0.45, 0.85, 0.6, 1.0, 0.7, 0.9, 0.5].map((h, i) => (
              <span
                key={i}
                className={`w-1.5 h-full rounded-full bg-white/80 origin-bottom ${
                  lowPower ? "" : "hero-eq-bar"
                }`}
                style={{
                  transform: `scaleY(${h})`,
                  animationDelay: `${i * 110}ms`,
                }}
              />
            ))}
          </div>
        </div>

        {/* Floating Satellite Chips (Z-depth layered, visible on >= 360px) */}
        <button
          type="button"
          onClick={() => onNavigate("bypass")}
          className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-zinc-900/95 border border-white/20 text-[11px] font-mono font-bold text-white cursor-pointer hover:border-white/50 transition-colors"
          style={{
            position: "absolute",
            top: "18%",
            left: "2%",
            transform: "translateZ(48px) rotateY(8deg)",
          }}
        >
          <Zap className="w-3.5 h-3.5 text-emerald-400" />
          <span>Bypass 2.3x</span>
        </button>

        <button
          type="button"
          onClick={() => onNavigate("editor")}
          className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-zinc-900/95 border border-white/20 text-[11px] font-mono font-bold text-white cursor-pointer hover:border-white/50 transition-colors"
          style={{
            position: "absolute",
            top: "16%",
            right: "2%",
            transform: "translateZ(42px) rotateY(-8deg)",
          }}
        >
          <Sliders className="w-3.5 h-3.5 text-cyan-400" />
          <span>9-Band EQ</span>
        </button>

        <button
          type="button"
          onClick={() => onNavigate("gallery")}
          className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-zinc-900/95 border border-white/20 text-[11px] font-mono font-bold text-white cursor-pointer hover:border-white/50 transition-colors"
          style={{
            position: "absolute",
            bottom: "14%",
            left: "4%",
            transform: "translateZ(36px) rotateY(6deg)",
          }}
        >
          <Images className="w-3.5 h-3.5 text-zinc-200" />
          <span>Gallery</span>
        </button>

        <button
          type="button"
          onClick={() => onNavigate("portfolio")}
          className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-zinc-900/95 border border-white/20 text-[11px] font-mono font-bold text-white cursor-pointer hover:border-white/50 transition-colors"
          style={{
            position: "absolute",
            bottom: "12%",
            right: "4%",
            transform: "translateZ(46px) rotateY(-6deg)",
          }}
        >
          <LayoutGrid className="w-3.5 h-3.5 text-zinc-200" />
          <span>Map Portfolio</span>
        </button>
      </div>
    </div>
  );
};

export default Hero3DStage;
