import React, { useEffect, useRef, useState } from "react";
import { Sparkles, Mountain, Flag, Layers, Ticket, Ghost } from "lucide-react";
import { prefersLowMotion } from "@/components/ui/MotionPrimitives";

interface Pricing3DStageProps {
  onSelectCategory?: (id: string) => void;
}

export const Pricing3DStage: React.FC<Pricing3DStageProps> = ({
  onSelectCategory,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const sceneRef = useRef<HTMLDivElement | null>(null);
  const [lowPower] = useState(() => prefersLowMotion());
  const isVisibleRef = useRef(true);
  const targetRef = useRef({ rx: 8, ry: -11 });
  const currentRef = useRef({ rx: 8, ry: -11 });

  useEffect(() => {
    if (lowPower) return;
    const el = containerRef.current;
    if (!el) return;

    let rafId = 0;
    let running = false;
    let t = 0;

    const observer =
      "IntersectionObserver" in window
        ? new IntersectionObserver(
            ([entry]) => {
              isVisibleRef.current = entry.isIntersecting;
              if (entry.isIntersecting && !document.hidden && !running) {
                startLoop();
              }
            },
            { threshold: 0.05 }
          )
        : null;
    observer?.observe(el);

    const tick = () => {
      if (document.hidden || !isVisibleRef.current) {
        running = false;
        return;
      }
      t += 0.015;
      const idleRx = 7 + Math.sin(t) * 3.0;
      const idleRy = -9 + Math.cos(t * 0.85) * 4.2;

      const tx = targetRef.current.rx || idleRx;
      const ty = targetRef.current.ry || idleRy;

      currentRef.current.rx += (tx - currentRef.current.rx) * 0.07;
      currentRef.current.ry += (ty - currentRef.current.ry) * 0.07;

      if (sceneRef.current) {
        sceneRef.current.style.transform = `perspective(1050px) rotateX(${currentRef.current.rx.toFixed(2)}deg) rotateY(${currentRef.current.ry.toFixed(2)}deg)`;
      }
      rafId = requestAnimationFrame(tick);
    };

    const startLoop = () => {
      if (running || lowPower || document.hidden || !isVisibleRef.current) return;
      running = true;
      rafId = requestAnimationFrame(tick);
    };

    const onPointerMove = (e: PointerEvent) => {
      if (e.pointerType === "touch") return;
      const rect = el.getBoundingClientRect();
      const nx = (e.clientX - rect.left) / rect.width - 0.5;
      const ny = (e.clientY - rect.top) / rect.height - 0.5;
      targetRef.current = { rx: -ny * 18, ry: nx * 22 };
    };

    const onPointerLeave = () => {
      targetRef.current = { rx: 0, ry: 0 };
    };

    const onVis = () => {
      if (!document.hidden && isVisibleRef.current) startLoop();
    };

    el.addEventListener("pointermove", onPointerMove, { passive: true });
    el.addEventListener("pointerleave", onPointerLeave, { passive: true });
    document.addEventListener("visibilitychange", onVis);
    startLoop();

    return () => {
      cancelAnimationFrame(rafId);
      running = false;
      observer?.disconnect();
      el.removeEventListener("pointermove", onPointerMove);
      el.removeEventListener("pointerleave", onPointerLeave);
      document.removeEventListener("visibilitychange", onVis);
    };
  }, [lowPower]);

  return (
    <div
      ref={containerRef}
      className="relative w-full max-w-[440px] h-[280px] sm:h-[310px] mx-auto select-none flex items-center justify-center"
      aria-label="JOVERSE STUDIO 3D Commission Stage"
    >
      {/* Isometric Grid Backdrop */}
      <div
        aria-hidden="true"
        className="absolute inset-4 rounded-3xl border border-white/[0.1]"
        style={{
          backgroundImage:
            "radial-gradient(circle at 50% 45%, rgba(74,222,128,0.11) 0%, transparent 65%), linear-gradient(rgba(255,255,255,0.05) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.05) 1px, transparent 1px)",
          backgroundSize: "100% 100%, 26px 26px, 26px 26px",
          transform: "perspective(800px) rotateX(22deg) scale(0.95)",
        }}
      />

      {/* Spinning 3D Orbital Rings */}
      <div
        aria-hidden="true"
        className="absolute inset-0 flex items-center justify-center pointer-events-none"
        style={{ perspective: "900px", transformStyle: "preserve-3d" }}
      >
        <div
          className={`w-64 h-64 sm:w-72 sm:h-72 rounded-full border border-emerald-400/20 ${
            lowPower ? "" : "orbit-ring-1"
          }`}
        />
        <div
          className={`absolute w-52 h-52 sm:w-60 sm:h-60 rounded-full border border-dashed border-white/15 ${
            lowPower ? "" : "orbit-ring-2"
          }`}
        />
      </div>

      <div
        ref={sceneRef}
        className="relative w-full h-full flex items-center justify-center will-change-transform"
        style={{
          transformStyle: "preserve-3d",
          transform: "perspective(1050px) rotateX(8deg) rotateY(-11deg)",
        }}
      >
        {/* Back Depth Plate */}
        <div
          aria-hidden="true"
          className="absolute w-64 h-36 rounded-3xl bg-black/80 border border-white/15"
          style={{ transform: "translateZ(-30px) translateY(18px)" }}
        />

        {/* Center 3D Commission Showcase Plate */}
        <div
          className="relative px-7 py-6 rounded-2xl bg-gradient-to-b from-zinc-900/95 to-black/95 border border-white/30 flex flex-col items-center text-center gap-2.5 shadow-2xl"
          style={{
            transformStyle: "preserve-3d",
            transform: "translateZ(26px)",
          }}
        >
          <div
            className="w-11 h-11 rounded-xl bg-white/10 border border-white/30 flex items-center justify-center text-white"
            style={{ transform: "translateZ(24px)" }}
          >
            <Layers className="w-5 h-5" />
          </div>

          <div
            className="relative"
            style={{ transformStyle: "preserve-3d", transform: "translateZ(20px)" }}
          >
            <div
              aria-hidden="true"
              className="font-['Sora'] font-black text-xl sm:text-2xl tracking-widest text-zinc-700 select-none"
              style={{ transform: "translateZ(-8px) translateY(2px)" }}
            >
              8 LAYANAN
            </div>
            <div className="font-['Sora'] font-black text-xl sm:text-2xl tracking-widest bg-gradient-to-b from-white via-zinc-100 to-zinc-400 bg-clip-text text-transparent -mt-7 sm:-mt-8">
              8 LAYANAN
            </div>
            <div className="text-[10px] font-mono tracking-[0.24em] text-zinc-400 uppercase mt-0.5">
              JOVERSE STUDIO
            </div>
          </div>

          <div
            className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 border border-white/15 text-[10px] font-mono text-zinc-200 mt-1"
            style={{ transform: "translateZ(24px)" }}
          >
            <Ticket className="w-3 h-3 text-emerald-400" />
            <span>OPEN DISCORD TICKET</span>
          </div>
        </div>

        {/* Floating Satellite 3D Service Chips */}
        <button
          type="button"
          onClick={() => onSelectCategory?.("srv-hangout")}
          className={`nav-click-fx hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-zinc-900/95 border border-white/25 text-[11px] font-mono font-bold text-white cursor-pointer hover:border-cyan-400/60 transition-colors ${
            lowPower ? "" : "chip-float-3d"
          }`}
          style={{ position: "absolute", top: "12%", left: "2%" }}
        >
          <Sparkles className="w-3.5 h-3.5 text-cyan-400" />
          <span>Hangout</span>
        </button>

        <button
          type="button"
          onClick={() => onSelectCategory?.("srv-ekspedisi")}
          className={`nav-click-fx hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-zinc-900/95 border border-white/25 text-[11px] font-mono font-bold text-white cursor-pointer hover:border-emerald-400/60 transition-colors ${
            lowPower ? "" : "chip-float-3d"
          }`}
          style={{ position: "absolute", top: "12%", right: "2%", animationDelay: "500ms" }}
        >
          <Mountain className="w-3.5 h-3.5 text-emerald-400" />
          <span>Ekspedisi</span>
        </button>

        <button
          type="button"
          onClick={() => onSelectCategory?.("srv-horor")}
          className={`nav-click-fx hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-zinc-900/95 border border-white/25 text-[11px] font-mono font-bold text-white cursor-pointer hover:border-rose-400/60 transition-colors ${
            lowPower ? "" : "chip-float-3d"
          }`}
          style={{ position: "absolute", bottom: "12%", left: "3%", animationDelay: "1000ms" }}
        >
          <Ghost className="w-3.5 h-3.5 text-rose-400" />
          <span>Horor &amp; Club</span>
        </button>

        <button
          type="button"
          onClick={() => onSelectCategory?.("srv-obstacle")}
          className={`nav-click-fx hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-zinc-900/95 border border-white/25 text-[11px] font-mono font-bold text-white cursor-pointer hover:border-amber-300/60 transition-colors ${
            lowPower ? "" : "chip-float-3d"
          }`}
          style={{ position: "absolute", bottom: "12%", right: "3%", animationDelay: "1500ms" }}
        >
          <Flag className="w-3.5 h-3.5 text-amber-300" />
          <span>Obstacle &amp; Obby</span>
        </button>
      </div>
    </div>
  );
};

export default Pricing3DStage;
