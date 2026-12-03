import React, { useEffect, useRef, useState } from "react";
import { Zap, Sliders, Images, LayoutGrid } from "lucide-react";
import { prefersLowMotion } from "@/components/ui/MotionPrimitives";

interface Hero3DStageProps {
  logoUrl: string;
  onNavigate: (route: string) => void;
}

export const Hero3DStage: React.FC<Hero3DStageProps> = ({
  logoUrl,
  onNavigate,
}) => {
  const stageRef = useRef<HTMLDivElement | null>(null);
  const sceneRef = useRef<HTMLDivElement | null>(null);
  const [lowPower] = useState(() => prefersLowMotion());
  const isVisibleRef = useRef<boolean>(true);
  const targetTiltRef = useRef({ rx: 8, ry: -10 });
  const currentTiltRef = useRef({ rx: 8, ry: -10 });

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

    if (el && observer) observer.observe(el);

    const tick = () => {
      if (document.hidden || !isVisibleRef.current) {
        isRunning = false;
        return;
      }

      angle += 0.016;
      const idleRx = 7 + Math.sin(angle) * 3.0;
      const idleRy = -8 + Math.cos(angle * 0.85) * 4.2;

      const tx = targetTiltRef.current.rx || idleRx;
      const ty = targetTiltRef.current.ry || idleRy;

      currentTiltRef.current.rx += (tx - currentTiltRef.current.rx) * 0.07;
      currentTiltRef.current.ry += (ty - currentTiltRef.current.ry) * 0.07;

      if (sceneRef.current) {
        sceneRef.current.style.transform = `perspective(1050px) rotateX(${currentTiltRef.current.rx.toFixed(2)}deg) rotateY(${currentTiltRef.current.ry.toFixed(2)}deg)`;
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
        rx: -ny * 18,
        ry: nx * 22,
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
      className="relative w-full max-w-[440px] h-[290px] sm:h-[330px] mx-auto select-none flex items-center justify-center"
      aria-label="JOVERSE Studio Interactive 3D Emblem"
    >
      {/* Tilted Isometric 3D Floor Plane */}
      <div
        aria-hidden="true"
        className="absolute inset-4 rounded-3xl border border-white/[0.1]"
        style={{
          backgroundImage:
            "radial-gradient(circle at 50% 45%, rgba(0,212,255,0.12) 0%, transparent 65%), linear-gradient(rgba(255,255,255,0.05) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.05) 1px, transparent 1px)",
          backgroundSize: "100% 100%, 28px 28px, 28px 28px",
          transform: "perspective(800px) rotateX(22deg) scale(0.95)",
        }}
      />

      {/* Spinning 3D Orbital Wireframe Rings */}
      <div
        aria-hidden="true"
        className="absolute inset-0 flex items-center justify-center pointer-events-none"
        style={{ perspective: "900px", transformStyle: "preserve-3d" }}
      >
        <div
          className={`w-64 h-64 sm:w-72 sm:h-72 rounded-full border border-cyan-400/20 ${
            lowPower ? "" : "orbit-ring-1"
          }`}
        />
        <div
          className={`absolute w-52 h-52 sm:w-60 sm:h-60 rounded-full border border-dashed border-white/15 ${
            lowPower ? "" : "orbit-ring-2"
          }`}
        />
      </div>

      {/* 3D Layered Interactive Scene */}
      <div
        ref={sceneRef}
        className="relative w-full h-full flex items-center justify-center will-change-transform"
        style={{
          transformStyle: "preserve-3d",
          transform: "perspective(1050px) rotateX(8deg) rotateY(-10deg)",
        }}
      >
        {/* Deep Extrusion Plate */}
        <div
          aria-hidden="true"
          className="absolute w-56 h-36 rounded-3xl bg-black/80 border border-white/15"
          style={{ transform: "translateZ(-30px) translateY(18px)" }}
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
          className="nav-click-fx relative px-7 py-6 rounded-2xl bg-gradient-to-b from-zinc-900/95 to-black/95 border border-white/30 cursor-pointer flex flex-col items-center gap-3 shadow-2xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
          style={{
            transformStyle: "preserve-3d",
            transform: "translateZ(26px)",
          }}
        >
          {/* Floating Emblem Logo */}
          <div
            className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl bg-black/85 p-1.5 border border-white/30 flex items-center justify-center"
            style={{ transform: "translateZ(30px)" }}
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
            style={{ transformStyle: "preserve-3d", transform: "translateZ(22px)" }}
          >
            <div
              aria-hidden="true"
              className="font-['Sora'] font-black text-2xl sm:text-3xl tracking-widest text-zinc-700 select-none"
              style={{ transform: "translateZ(-10px) translateY(3px)" }}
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

          {/* Live Equalizer Bars */}
          <div
            aria-hidden="true"
            className="flex items-end justify-center gap-1.5 h-5 pt-1"
            style={{ transform: "translateZ(18px)" }}
          >
            {[0.45, 0.85, 0.6, 1.0, 0.7, 0.9, 0.5].map((h, i) => (
              <span
                key={i}
                className={`w-1.5 h-full rounded-full bg-white/85 origin-bottom ${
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

        {/* Floating Satellite Chips with Z-bobbing */}
        <button
          type="button"
          onClick={() => onNavigate("bypass")}
          className={`nav-click-fx hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-zinc-900/95 border border-white/25 text-[11px] font-mono font-bold text-white cursor-pointer hover:border-emerald-400/60 transition-colors ${
            lowPower ? "" : "chip-float-3d"
          }`}
          style={{
            position: "absolute",
            top: "14%",
            left: "2%",
          }}
        >
          <Zap className="w-3.5 h-3.5 text-emerald-400" />
          <span>Bypass 2.3x</span>
        </button>

        <button
          type="button"
          onClick={() => onNavigate("editor")}
          className={`nav-click-fx hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-zinc-900/95 border border-white/25 text-[11px] font-mono font-bold text-white cursor-pointer hover:border-cyan-400/60 transition-colors ${
            lowPower ? "" : "chip-float-3d"
          }`}
          style={{
            position: "absolute",
            top: "14%",
            right: "2%",
            animationDelay: "600ms",
          }}
        >
          <Sliders className="w-3.5 h-3.5 text-cyan-400" />
          <span>9-Band EQ</span>
        </button>

        <button
          type="button"
          onClick={() => onNavigate("gallery")}
          className={`nav-click-fx hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-zinc-900/95 border border-white/25 text-[11px] font-mono font-bold text-white cursor-pointer hover:border-white/60 transition-colors ${
            lowPower ? "" : "chip-float-3d"
          }`}
          style={{
            position: "absolute",
            bottom: "12%",
            left: "4%",
            animationDelay: "1200ms",
          }}
        >
          <Images className="w-3.5 h-3.5 text-zinc-200" />
          <span>Gallery</span>
        </button>

        <button
          type="button"
          onClick={() => onNavigate("portfolio")}
          className={`nav-click-fx hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-zinc-900/95 border border-white/25 text-[11px] font-mono font-bold text-white cursor-pointer hover:border-white/60 transition-colors ${
            lowPower ? "" : "chip-float-3d"
          }`}
          style={{
            position: "absolute",
            bottom: "12%",
            right: "4%",
            animationDelay: "1800ms",
          }}
        >
          <LayoutGrid className="w-3.5 h-3.5 text-zinc-200" />
          <span>Portofolio</span>
        </button>
      </div>
    </div>
  );
};

export default Hero3DStage;
