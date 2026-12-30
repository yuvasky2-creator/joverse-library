import React, { useEffect, useRef, useState } from "react";
import { ArrowRight, Pause, Play } from "lucide-react";
import { MAP_CATEGORIES } from "../../shared/content";
import type { MapCategory, Service } from "../../shared/content";
import { priceRange, rupiah } from "@/lib/format";
import { reducedMotion } from "@/lib/motion";
import { RENDERS } from "@/lib/renders";
import { Link } from "@/lib/router";
import type { Diorama } from "@/three/diorama";
import { SplitText } from "./SplitText";

const TOUR_MS = 6500;

/** 3D hanya dimuat bila perangkat dan pengaturan pengunjung mendukung. */
function wants3d(): boolean {
  const nav = navigator as Navigator & { deviceMemory?: number; connection?: { saveData?: boolean } };
  if (reducedMotion() || nav.connection?.saveData || (nav.deviceMemory ?? 8) < 3) return false;
  return Boolean(document.createElement("canvas").getContext("webgl2"));
}

/** Posisi maket: kanan layar di desktop, bagian atas di HP. */
function framing() {
  const aspect = innerWidth / innerHeight;
  return innerWidth >= 1024
    ? { x: 0.71, y: 0.465, zoom: Math.min(0.98, aspect * 0.55) }
    : { x: 0.5, y: innerWidth >= 640 ? 0.33 : 0.29, zoom: Math.min(0.72, aspect * 0.96) };
}

export const Hero: React.FC<{ services: Service[] }> = ({ services }) => {
  const section = useRef<HTMLElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const diorama = useRef<Diorama>();
  const tabs = useRef<HTMLDivElement>(null);
  const [index, setIndex] = useState(0);
  const [touring, setTouring] = useState(() => !reducedMotion());
  const [visible, setVisible] = useState(true);
  const [live, setLive] = useState(false);
  const shown = useRef<MapCategory>(MAP_CATEGORIES[0]);

  const category = MAP_CATEGORIES[index];
  const service = services.find((s) => s.title === category);
  const from = priceRange(service?.fullRange)?.[0];

  useEffect(() => {
    if (!wants3d()) return;
    let cancelled = false;
    let cleanup = () => {};
    const start = async () => {
      const { createDiorama } = await import("@/three/diorama");
      if (cancelled || !canvas.current || !section.current) return;
      let scene: Diorama;
      try {
        scene = createDiorama(canvas.current, {
          category: shown.current,
          center: framing,
          maxPixelRatio: innerWidth < 1024 ? 1.5 : 1.75,
          onReady: () => setLive(true),
          onTooSlow: () => setLive(false),
        });
      } catch {
        return; // WebGL gagal dibuat: gambar statis tetap tampil.
      }
      diorama.current = scene;
      const onScroll = () => scene.setScroll(Math.min(1, scrollY / innerHeight));
      const resizer = new ResizeObserver(scene.resize);
      const watcher = new IntersectionObserver(([entry]) => {
        scene.setRunning(entry.isIntersecting && !document.hidden);
      });
      const onVisibility = () => scene.setRunning(!document.hidden && scrollY < innerHeight);
      resizer.observe(canvas.current);
      watcher.observe(section.current);
      addEventListener("scroll", onScroll, { passive: true });
      document.addEventListener("visibilitychange", onVisibility);
      cleanup = () => {
        resizer.disconnect();
        watcher.disconnect();
        removeEventListener("scroll", onScroll);
        document.removeEventListener("visibilitychange", onVisibility);
        diorama.current = undefined;
        scene.dispose();
      };
    };
    // Teks dan gambar utama tampil dulu, baru 3D dimuat.
    const idle = window.requestIdleCallback ?? ((fn: () => void) => window.setTimeout(fn, 400));
    idle(() => void start().catch(() => {}));
    return () => {
      cancelled = true;
      cleanup();
    };
  }, []);

  useEffect(() => {
    const watcher = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting), { threshold: 0.35 });
    if (section.current) watcher.observe(section.current);
    return () => watcher.disconnect();
  }, []);

  useEffect(() => {
    if (shown.current !== category) diorama.current?.show(category);
    shown.current = category;
    // Geser deretan tab saja, tanpa menggerakkan halaman.
    const strip = tabs.current;
    const tab = strip?.children[index] as HTMLElement | undefined;
    if (strip && tab) strip.scrollTo({ left: tab.offsetLeft - 20, behavior: reducedMotion() ? "instant" : "smooth" });
  }, [category, index]);

  const next = () => setIndex((i) => (i + 1) % MAP_CATEGORIES.length);

  return (
    <section
      ref={section}
      data-live={live}
      className="stage relative isolate -mt-[4.5rem] flex min-h-[max(41rem,100svh)] flex-col justify-end overflow-hidden [--sx:50%] [--sy:30%] lg:[--sx:70%] lg:[--sy:52%]"
    >
      <img
        src={RENDERS[category]}
        alt=""
        width={1100}
        height={900}
        fetchPriority="high"
        className="still absolute left-1/2 top-[4.5rem] -z-10 w-[min(118vw,40rem)] max-w-none -translate-x-1/2 lg:left-[71%] lg:top-[49%] lg:w-[min(58vw,64rem)] lg:-translate-y-1/2"
      />
      <canvas ref={canvas} aria-hidden="true" className="absolute inset-0 h-full w-full" />
      <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-0 h-[55%] bg-gradient-to-t from-bg via-bg/80 to-transparent lg:h-[22%] lg:via-bg/30" />

      <div className="wrap pointer-events-none relative pb-8 lg:pb-14">
        <h1 className="h1 max-w-[9.5em] lg:max-w-[7.4em]">
          <SplitText>Map Roblox, dibangun blok demi blok.</SplitText>
        </h1>
        <p className="enter mt-5 max-w-[42ch] text-[1.05rem] leading-relaxed text-text/85 lg:mt-7 lg:text-xl lg:leading-relaxed">
          Joverse Studio merancang map ekspedisi, hangout, horor, sampai club, dari terrain sampai sistemnya.
        </p>
        <div className="enter pointer-events-auto mt-7 flex flex-wrap gap-3 lg:mt-9" style={{ "--i": 1 } as React.CSSProperties}>
          <Link href="/portofolio" data-magnetic className="btn btn-main">
            Lihat portofolio
          </Link>
          <Link href="/pricelist" data-magnetic className="btn btn-line">
            Lihat layanan
          </Link>
        </div>
      </div>

      <div
        className="enter relative border-t border-line bg-bg/60 backdrop-blur-sm"
        style={{ "--i": 2, "--tour": `${TOUR_MS}ms` } as React.CSSProperties}
        data-paused={!visible}
      >
        <div className="wrap flex items-center gap-4">
          <div ref={tabs} role="group" aria-label="Jenis map pada maket 3D" className="rail relative flex flex-1 gap-6 lg:gap-9">
            {MAP_CATEGORIES.map((name, i) => (
              <button
                key={name}
                type="button"
                aria-pressed={i === index}
                onClick={() => {
                  setTouring(false);
                  setIndex(i);
                }}
                className="relative min-h-[4rem] shrink-0 whitespace-nowrap font-display text-[0.95rem] font-semibold text-mid transition-colors hover:text-text aria-pressed:text-text"
              >
                {name.replace("Map ", "")}
                {i === index && (
                  <span
                    key={String(touring)}
                    onAnimationEnd={touring ? next : undefined}
                    className={`absolute inset-x-0 top-0 h-[3px] origin-left bg-green ${touring ? "tab-fill" : ""}`}
                  />
                )}
              </button>
            ))}
          </div>
          <button
            type="button"
            className="grid h-11 w-11 shrink-0 place-items-center text-mid hover:text-text motion-reduce:hidden"
            aria-label={touring ? "Hentikan pergantian otomatis" : "Putar pergantian otomatis"}
            onClick={() => setTouring(!touring)}
          >
            {touring ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
          </button>
          {service && from && (
            <Link href={`/pricelist#${service.id}`} className="link hidden shrink-0 md:inline-flex">
              {category} dari {rupiah(from)} <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          )}
        </div>
      </div>
    </section>
  );
};
