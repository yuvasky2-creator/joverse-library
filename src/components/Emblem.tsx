import React, { useEffect, useRef, useState } from "react";
import still from "@/assets/brand/emblem.webp";
import { reducedMotion } from "@/lib/motion";
import { getPrefs } from "@/lib/prefs";
import type { Emblem as Scene } from "@/three/emblem";

/** Perangkat hemat data atau sangat lemah cukup memakai gambar diam. */
function canRun3D(): boolean {
  const device = navigator as Navigator & { deviceMemory?: number; connection?: { saveData?: boolean } };
  if (reducedMotion() || !getPrefs().logo || device.connection?.saveData || (device.deviceMemory ?? 8) < 3) return false;
  const probe = document.createElement("canvas").getContext("webgl2");
  probe?.getExtension("WEBGL_lose_context")?.loseContext();
  return Boolean(probe);
}

/** Logo Joverse 3D. Gambar diamnya tampil lebih dulu, lalu diganti 3D tanpa lompatan. */
export const Emblem: React.FC<{ className?: string }> = ({ className = "" }) => {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [live, setLive] = useState(false);
  const [capable, setCapable] = useState(canRun3D);

  useEffect(() => {
    const el = canvas.current;
    if (!capable || !el) return;
    let scene: Scene | undefined;
    let stopped = false;
    const cleanups: (() => void)[] = [];

    const start = async () => {
      const { createEmblem } = await import("@/three/emblem");
      if (stopped) return;
      scene = createEmblem(el, { onReady: () => setLive(true), onTooSlow: () => setCapable(false) });
      const resize = new ResizeObserver(() => el.clientWidth && scene?.resize(el.clientWidth, Math.min(devicePixelRatio, 2)));
      resize.observe(el);
      const onPointer = (e: PointerEvent) => {
        if (e.pointerType === "mouse") scene?.setPointer((e.clientX / innerWidth) * 2 - 1, 1 - (e.clientY / innerHeight) * 2);
      };
      addEventListener("pointermove", onPointer, { passive: true });

      // Berhenti menggambar saat emblem tidak terlihat atau tab tidak aktif.
      let visible = true;
      const update = () => scene?.setRunning(visible && !document.hidden);
      const watch = new IntersectionObserver(([entry]) => {
        visible = entry.isIntersecting;
        update();
      });
      watch.observe(el);
      document.addEventListener("visibilitychange", update);
      cleanups.push(() => {
        resize.disconnect();
        watch.disconnect();
        removeEventListener("pointermove", onPointer);
        document.removeEventListener("visibilitychange", update);
      });
    };
    const idle = window.requestIdleCallback ?? ((fn: () => void) => window.setTimeout(fn, 200));
    idle(() => {
      if (!stopped) start().catch(() => setCapable(false));
    });
    return () => {
      stopped = true;
      cleanups.forEach((fn) => fn());
      scene?.dispose();
    };
  }, [capable]);

  const moving = capable && live;
  return (
    <div className={`emblem ${className}`} aria-hidden="true">
      <img src={still} alt="" width={1100} height={1100} style={{ opacity: moving ? 0 : 1 }} />
      {capable && <canvas ref={canvas} style={{ opacity: moving ? 1 : 0 }} />}
    </div>
  );
};
