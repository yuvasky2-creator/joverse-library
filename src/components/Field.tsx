import React, { useEffect, useRef } from "react";
import { reducedMotion } from "@/lib/motion";

interface Pulse {
  x: number;
  y: number;
  dx: number;
  dy: number;
  life: number;
}
interface Mote {
  x: number;
  y: number;
  /** 0 jauh, 1 dekat. Yang dekat lebih besar dan lebih cepat bergeser saat halaman digulir. */
  z: number;
}

const TAIL = 150;

/**
 * Latar hidup: denyut cahaya berjalan di garis kisi, debu bintang bergeser mengikuti gulungan,
 * dan titik kisi menyala di sekitar kursor. Jaraknya sama dengan kisi di .aura::before.
 */
export const Field: React.FC = () => {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx || reducedMotion()) return;
    let width = 0, height = 0, cell = 56, frame = 0, last = 0;
    let motes: Mote[] = [];
    const pulses: Pulse[] = [];
    const pointer = { x: -999, y: -999, power: 0, seen: false };

    const resize = () => {
      width = canvas.width = innerWidth;
      height = canvas.height = innerHeight;
      cell = parseFloat(getComputedStyle(document.documentElement).fontSize) * 3.5;
      motes = Array.from({ length: Math.min(90, Math.round((width * height) / 22000)) }, () => ({
        x: Math.random() * width,
        y: Math.random() * height,
        z: Math.random(),
      }));
    };
    const spawn = () => {
      const across = Math.random() < 0.55;
      const forward = Math.random() < 0.5 ? 1 : -1;
      const line = (size: number) => Math.floor((Math.random() * size) / cell) * cell + 0.5;
      pulses.push(
        across
          ? { x: forward > 0 ? -TAIL : width + TAIL, y: line(height), dx: forward, dy: 0, life: 0 }
          : { x: line(width), y: forward > 0 ? -TAIL : height + TAIL, dx: 0, dy: forward, life: 0 }
      );
    };

    const draw = (now: number) => {
      frame = requestAnimationFrame(draw);
      // 30 gambar per detik sudah cukup halus untuk latar dan jauh lebih ringan.
      if (now - last < 32) return;
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      ctx.clearRect(0, 0, width, height);

      ctx.fillStyle = "#fff";
      for (const m of motes) {
        m.y -= dt * (4 + m.z * 9);
        if (m.y < -4) m.y += height + 8;
        const y = (((m.y - scrollY * (0.04 + m.z * 0.12)) % height) + height) % height;
        ctx.globalAlpha = 0.1 + m.z * 0.3;
        const size = 0.8 + m.z * 1.3;
        ctx.fillRect(m.x, y, size, size);
      }

      if (pulses.length < (width > 900 ? 5 : 2) && Math.random() < dt * 1.3) spawn();
      for (let i = pulses.length - 1; i >= 0; i--) {
        const p = pulses[i];
        p.x += p.dx * dt * 420;
        p.y += p.dy * dt * 420;
        p.life += dt;
        if (p.x < -TAIL * 2 || p.x > width + TAIL * 2 || p.y < -TAIL * 2 || p.y > height + TAIL * 2) {
          pulses.splice(i, 1);
          continue;
        }
        const trail = ctx.createLinearGradient(p.x - p.dx * TAIL, p.y - p.dy * TAIL, p.x, p.y);
        trail.addColorStop(0, "rgba(255,255,255,0)");
        trail.addColorStop(1, "rgba(255,255,255,0.55)");
        ctx.globalAlpha = 0.6;
        ctx.strokeStyle = trail;
        ctx.beginPath();
        ctx.moveTo(p.x - p.dx * TAIL, p.y - p.dy * TAIL);
        ctx.lineTo(p.x, p.y);
        ctx.stroke();
        ctx.globalAlpha = 0.9;
        ctx.fillRect(p.x - 1, p.y - 1, 2, 2);
      }

      pointer.power += ((pointer.seen ? 1 : 0) - pointer.power) * Math.min(1, dt * 5);
      if (pointer.power > 0.02) {
        const reach = cell * 4;
        const startX = Math.floor((pointer.x - reach) / cell) * cell;
        const startY = Math.floor((pointer.y - reach) / cell) * cell;
        for (let x = startX; x < pointer.x + reach; x += cell) {
          for (let y = startY; y < pointer.y + reach; y += cell) {
            const near = 1 - Math.hypot(x - pointer.x, y - pointer.y) / reach;
            if (near <= 0) continue;
            const arm = 2 + near * 4;
            ctx.globalAlpha = near * 0.6 * pointer.power;
            ctx.fillRect(x - arm, y, arm * 2 + 1, 1);
            ctx.fillRect(x, y - arm, 1, arm * 2 + 1);
          }
        }
      }
    };
    const onPointer = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      pointer.x = e.clientX;
      pointer.y = e.clientY;
      pointer.seen = true;
    };
    const onLeave = () => (pointer.seen = false);
    const onVisible = () => {
      cancelAnimationFrame(frame);
      if (!document.hidden) frame = requestAnimationFrame(draw);
    };

    resize();
    onVisible();
    addEventListener("resize", resize);
    addEventListener("pointermove", onPointer, { passive: true });
    document.documentElement.addEventListener("pointerleave", onLeave);
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      cancelAnimationFrame(frame);
      removeEventListener("resize", resize);
      removeEventListener("pointermove", onPointer);
      document.documentElement.removeEventListener("pointerleave", onLeave);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, []);
  return <canvas ref={ref} className="field-canvas" />;
};
