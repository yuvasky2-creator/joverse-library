import React, { useEffect, useRef, useState } from "react";
import { prefersLowMotion } from "@/components/ui/MotionPrimitives";

interface Particle3D {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
}

export const AmbientBackground: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [lowMotion] = useState(() => prefersLowMotion());

  useEffect(() => {
    if (lowMotion) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d", { alpha: true });
    if (!ctx) return;

    let rafId = 0;
    let running = false;
    let width = 0;
    let height = 0;
    let dpr = 1;

    const COUNT = 26; // Low particle count for effortless 60fps
    const particles: Particle3D[] = Array.from({ length: COUNT }, () => ({
      x: (Math.random() - 0.5) * 1.6,
      y: (Math.random() - 0.5) * 1.4,
      z: Math.random() * 1.2 + 0.3,
      vx: (Math.random() - 0.5) * 0.00055,
      vy: (Math.random() - 0.5) * 0.00045,
      vz: (Math.random() - 0.5) * 0.0004,
    }));

    const resize = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const draw = () => {
      if (document.hidden) {
        running = false;
        return;
      }

      ctx.clearRect(0, 0, width, height);

      const projected: { sx: number; sy: number; depth: number }[] = [];
      const focal = Math.min(width, height) * 0.72;

      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        p.x += p.vx;
        p.y += p.vy;
        p.z += p.vz;

        if (p.x > 0.9 || p.x < -0.9) p.vx *= -1;
        if (p.y > 0.8 || p.y < -0.8) p.vy *= -1;
        if (p.z > 1.6 || p.z < 0.25) p.vz *= -1;

        const scale = focal / (p.z * 600 + 280);
        const sx = width * 0.5 + p.x * focal * scale;
        const sy = height * 0.45 + p.y * focal * scale;
        projected.push({ sx, sy, depth: p.z });
      }

      // Draw subtle wireframe constellation links between nearby depth nodes
      ctx.lineWidth = 0.75;
      for (let i = 0; i < projected.length; i++) {
        const a = projected[i];
        for (let j = i + 1; j < projected.length; j++) {
          const b = projected[j];
          const dx = a.sx - b.sx;
          const dy = a.sy - b.sy;
          const distSq = dx * dx + dy * dy;
          if (distSq < 26000) {
            const alpha = (1 - distSq / 26000) * 0.14;
            ctx.strokeStyle = `rgba(220, 235, 255, ${alpha.toFixed(3)})`;
            ctx.beginPath();
            ctx.moveTo(a.sx, a.sy);
            ctx.lineTo(b.sx, b.sy);
            ctx.stroke();
          }
        }
      }

      // Draw crisp nodes scaled by 3D Z depth
      for (let i = 0; i < projected.length; i++) {
        const pt = projected[i];
        const radius = Math.max(0.9, (1.8 - pt.depth) * 1.8);
        const alpha = Math.max(0.12, Math.min(0.55, 1.0 - pt.depth * 0.45));
        ctx.fillStyle =
          i % 4 === 0
            ? `rgba(74, 222, 128, ${(alpha * 0.75).toFixed(3)})`
            : i % 4 === 1
            ? `rgba(0, 212, 255, ${(alpha * 0.75).toFixed(3)})`
            : `rgba(255, 255, 255, ${alpha.toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(pt.sx, pt.sy, radius, 0, Math.PI * 2);
        ctx.fill();
      }

      rafId = requestAnimationFrame(draw);
    };

    const start = () => {
      if (!running && !document.hidden) {
        running = true;
        rafId = requestAnimationFrame(draw);
      }
    };

    const onVisibility = () => {
      if (!document.hidden) start();
    };

    resize();
    start();

    window.addEventListener("resize", resize, { passive: true });
    document.addEventListener("visibilitychange", onVisibility);

    return () => {
      cancelAnimationFrame(rafId);
      running = false;
      window.removeEventListener("resize", resize);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [lowMotion]);

  return (
    <div
      className="fixed inset-0 z-0 pointer-events-none overflow-hidden select-none bg-[#050507]"
      aria-hidden="true"
    >
      {/* Layer 0: Custom Global Artwork Background with balanced vignette for crystal-clear visibility */}
      <img
        src="/images/web-bg.jpg"
        alt=""
        decoding="async"
        className="absolute inset-0 w-full h-full object-cover object-center opacity-55"
      />
      <div
        className="absolute inset-0"
        style={{
          background:
            "radial-gradient(ellipse at 50% 25%, rgba(5,5,7,0.22) 0%, rgba(5,5,7,0.68) 72%, rgba(5,5,7,0.92) 100%)",
        }}
      />

      {/* Layer 1: Drifting Atmospheric Light Orbs (GPU translate3d only) */}
      <div className="ambient-orb ambient-orb-1" />
      <div className="ambient-orb ambient-orb-2" />

      {/* Layer 2: Moving 3D Perspective Studio Floor Grid */}
      <div className="ambient-grid-stage">
        <div className={`ambient-grid-plane ${lowMotion ? "" : "ambient-grid-move"}`} />
      </div>

      {/* Layer 3: Lightweight 3D Projected Particle Constellation */}
      {!lowMotion && (
        <canvas
          ref={canvasRef}
          className="absolute inset-0 w-full h-full opacity-75"
        />
      )}
    </div>
  );
};

export default AmbientBackground;
