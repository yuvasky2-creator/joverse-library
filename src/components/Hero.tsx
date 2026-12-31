import React, { useEffect, useRef, useState } from "react";
import { ArrowRight } from "lucide-react";
import poster from "@/assets/world/hero.webp";
import posterTall from "@/assets/world/hero-tall.webp";
import { useProjects, useSite } from "@/lib/data";
import { compact } from "@/lib/format";
import { reducedMotion } from "@/lib/motion";
import { Link } from "@/lib/router";
import type { World } from "@/three/world";
import { SplitText } from "./Text";

/** Perangkat hemat data atau sangat lemah cukup memakai gambar diam. */
function canRun3D(): boolean {
  const device = navigator as Navigator & { deviceMemory?: number; connection?: { saveData?: boolean } };
  if (reducedMotion() || device.connection?.saveData || (device.deviceMemory ?? 8) < 3) return false;
  const probe = document.createElement("canvas").getContext("webgl2");
  probe?.getExtension("WEBGL_lose_context")?.loseContext();
  return Boolean(probe);
}

const WorldCanvas: React.FC<{ section: React.RefObject<HTMLElement> }> = ({ section }) => {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [state, setState] = useState<"wait" | "on" | "off">(() => (canRun3D() ? "wait" : "off"));

  useEffect(() => {
    const el = canvas.current;
    if (!el) return;
    let world: World | undefined;
    let stopped = false;
    const cleanups: (() => void)[] = [];

    const start = async () => {
      const { createWorld } = await import("@/three/world");
      if (stopped) return;
      world = createWorld(el, {
        onReady: () => setState("on"),
        onTooSlow: () => {
          world?.setRunning(false);
          setState("off");
        },
      });
      const phone = matchMedia("(max-width: 767px)").matches;
      const resize = new ResizeObserver(() =>
        world?.resize(el.clientWidth, el.clientHeight, Math.min(devicePixelRatio, phone ? 1.4 : 1.6))
      );
      resize.observe(el);

      const onScroll = () => {
        const box = section.current!;
        world?.setScroll(Math.min(1, Math.max(0, scrollY / Math.max(1, box.offsetHeight - innerHeight))));
      };
      const onPointer = (e: PointerEvent) => {
        if (e.pointerType === "mouse") world?.setPointer((e.clientX / innerWidth) * 2 - 1, 1 - (e.clientY / innerHeight) * 2);
      };
      addEventListener("scroll", onScroll, { passive: true });
      addEventListener("pointermove", onPointer, { passive: true });
      onScroll();

      // Berhenti menggambar saat hero tidak terlihat atau tab tidak aktif.
      let visible = true;
      const update = () => world?.setRunning(visible && !document.hidden);
      const watch = new IntersectionObserver(([entry]) => {
        visible = entry.isIntersecting;
        update();
      });
      watch.observe(el);
      document.addEventListener("visibilitychange", update);
      cleanups.push(() => {
        resize.disconnect();
        watch.disconnect();
        removeEventListener("scroll", onScroll);
        removeEventListener("pointermove", onPointer);
        document.removeEventListener("visibilitychange", update);
      });
    };
    // Teks dan gambar diam tampil dulu, baru 3D dimuat.
    const idle = window.requestIdleCallback ?? ((fn: () => void) => window.setTimeout(fn, 200));
    idle(() => {
      if (!stopped) start().catch(() => setState("off"));
    });
    return () => {
      stopped = true;
      cleanups.forEach((fn) => fn());
      world?.dispose();
    };
  }, [section]);

  if (state === "off") {
    return (
      <picture>
        <source media="(max-aspect-ratio: 4/5)" srcSet={posterTall} />
        <img src={poster} alt="" width={1600} height={900} />
      </picture>
    );
  }
  return <canvas ref={canvas} aria-hidden="true" className={state === "on" ? "on" : ""} />;
};

export const Hero: React.FC = () => {
  const section = useRef<HTMLElement>(null);
  const { data, error } = useSite();
  const projects = useProjects().data?.projects ?? [];
  const settings = data?.settings;
  const title = settings?.heroTitle ?? (error ? "Joverse Studio" : "");
  const released = projects.filter((p) => p.released);
  const visits = released.reduce((sum, p) => sum + (p.live?.visits ?? 0), 0);

  useEffect(() => {
    if (reducedMotion()) return;
    const el = section.current!;
    const update = () => {
      const p = Math.min(1, Math.max(0, scrollY / Math.max(1, el.offsetHeight - innerHeight)));
      el.style.setProperty("--p", p.toFixed(4));
      el.dataset.end = String(p > 0.55);
    };
    addEventListener("scroll", update, { passive: true });
    update();
    return () => removeEventListener("scroll", update);
  }, []);

  return (
    <div className={reducedMotion() ? "no-motion" : ""}>
      <section ref={section} className="hero group/hero" aria-label="Joverse Studio">
        <div className="hero-stage">
          <WorldCanvas section={section} />
          <div className="hero-shade" />
          <div className="relative flex h-full min-h-[inherit] flex-col justify-end">
            <div className="hero-text wrap pb-28 pt-28 group-data-[end=true]/hero:invisible lg:pb-36">
              <h1 className="h-hero min-h-[2.9em] max-w-[11.5em] content-end sm:min-h-[1.96em]">{title && <SplitText>{title}</SplitText>}</h1>
              <div className="mt-6 flex min-h-[9.5rem] flex-col justify-start gap-x-12 gap-y-6 sm:min-h-[8.5rem] lg:min-h-[4rem] lg:flex-row lg:items-center">
                {title && (
                  <>
                    <p className="lead enter max-w-[40ch] text-text/85">{settings?.heroText}</p>
                    <div className="enter flex gap-3" style={{ "--i": 1 } as React.CSSProperties}>
                      <Link href="/portofolio" data-magnetic className="btn btn-main flex-1 whitespace-nowrap !px-5 sm:flex-none">
                        Lihat portofolio
                      </Link>
                      <Link href="/layanan" data-magnetic className="btn btn-line flex-1 whitespace-nowrap bg-ink/40 !px-5 sm:flex-none">
                        Layanan kami
                      </Link>
                    </div>
                  </>
                )}
              </div>
            </div>
          </div>
          {!reducedMotion() && released.length > 0 && (
            <div className="hero-end wrap invisible absolute inset-x-0 bottom-28 group-data-[end=true]/hero:visible lg:bottom-36">
              <p className="h2 max-w-[13em] font-bold leading-[1.04] tracking-tight [font-stretch:125%]">
                {released.length} map sudah rilis{visits > 0 && `, dikunjungi ${compact(visits)} kali`} di Roblox.
              </p>
              <Link href="/portofolio" className="link mt-4">
                Jelajahi map-nya <ArrowRight className="h-5 w-5" aria-hidden="true" />
              </Link>
            </div>
          )}
        </div>
      </section>
    </div>
  );
};
