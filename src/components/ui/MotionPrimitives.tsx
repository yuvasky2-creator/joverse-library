import React, { useEffect, useRef, useState } from "react";

export function prefersLowMotion(): boolean {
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

interface Tilt3DCardProps {
  children: React.ReactNode;
  className?: string;
  intensity?: number;
}

export const Tilt3DCard: React.FC<Tilt3DCardProps> = ({
  children,
  className = "",
  intensity = 10,
}) => {
  const cardRef = useRef<HTMLDivElement | null>(null);
  const glareRef = useRef<HTMLDivElement | null>(null);
  const rafRef = useRef<number>(0);
  const targetRef = useRef({ rx: 0, ry: 0, z: 0, gx: 50, gy: 50, go: 0 });
  const currentRef = useRef({ rx: 0, ry: 0, z: 0, gx: 50, gy: 50, go: 0 });
  const hoveringRef = useRef(false);
  const [lowPower] = useState(() => prefersLowMotion());

  useEffect(() => {
    if (lowPower) return;
    const el = cardRef.current;
    if (!el) return;

    let running = false;

    const tick = () => {
      if (document.hidden) {
        running = false;
        return;
      }

      const cur = currentRef.current;
      const tgt = targetRef.current;
      cur.rx += (tgt.rx - cur.rx) * 0.14;
      cur.ry += (tgt.ry - cur.ry) * 0.14;
      cur.z += (tgt.z - cur.z) * 0.14;
      cur.gx += (tgt.gx - cur.gx) * 0.18;
      cur.gy += (tgt.gy - cur.gy) * 0.18;
      cur.go += (tgt.go - cur.go) * 0.16;

      el.style.transform = `perspective(1000px) rotateX(${cur.rx.toFixed(2)}deg) rotateY(${cur.ry.toFixed(2)}deg) translate3d(0, 0, ${cur.z.toFixed(1)}px)`;

      if (glareRef.current) {
        glareRef.current.style.opacity = cur.go.toFixed(3);
        glareRef.current.style.transform = `translate3d(${(cur.gx - 50).toFixed(1)}%, ${(cur.gy - 50).toFixed(1)}%, 0)`;
      }

      const settled =
        !hoveringRef.current &&
        Math.abs(cur.rx) < 0.05 &&
        Math.abs(cur.ry) < 0.05 &&
        Math.abs(cur.z) < 0.1 &&
        cur.go < 0.01;

      if (settled) {
        el.style.transform = "";
        if (glareRef.current) glareRef.current.style.opacity = "0";
        running = false;
        return;
      }
      rafRef.current = requestAnimationFrame(tick);
    };

    const start = () => {
      if (!running && !document.hidden) {
        running = true;
        rafRef.current = requestAnimationFrame(tick);
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      if (e.pointerType === "touch") return;
      const rect = el.getBoundingClientRect();
      const nx = (e.clientX - rect.left) / rect.width;
      const ny = (e.clientY - rect.top) / rect.height;
      hoveringRef.current = true;
      targetRef.current = {
        rx: -(ny - 0.5) * intensity,
        ry: (nx - 0.5) * intensity,
        z: 14,
        gx: nx * 100,
        gy: ny * 100,
        go: 0.18,
      };
      start();
    };

    const onPointerLeave = () => {
      hoveringRef.current = false;
      targetRef.current = { rx: 0, ry: 0, z: 0, gx: 50, gy: 50, go: 0 };
      start();
    };

    el.addEventListener("pointermove", onPointerMove, { passive: true });
    el.addEventListener("pointerleave", onPointerLeave, { passive: true });

    return () => {
      cancelAnimationFrame(rafRef.current);
      el.removeEventListener("pointermove", onPointerMove);
      el.removeEventListener("pointerleave", onPointerLeave);
    };
  }, [intensity, lowPower]);

  return (
    <div
      ref={cardRef}
      className={`relative will-change-transform ${className}`}
      style={{ transformStyle: "preserve-3d" }}
    >
      {/* Dynamic Specular Rim Glare (GPU transform + opacity only) */}
      {!lowPower && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 overflow-hidden rounded-2xl z-20"
        >
          <div
            ref={glareRef}
            className="w-[140%] h-[140%] -top-[20%] -left-[20%] relative rounded-full will-change-transform"
            style={{
              opacity: 0,
              background:
                "radial-gradient(circle at center, rgba(255,255,255,0.65) 0%, rgba(0,212,255,0.18) 30%, transparent 62%)",
            }}
          />
        </div>
      )}
      {children}
    </div>
  );
};

interface Reveal3DProps {
  children: React.ReactNode;
  className?: string;
  delayMs?: number;
}

export const Reveal3D: React.FC<Reveal3DProps> = ({
  children,
  className = "",
  delayMs = 0,
}) => {
  const ref = useRef<HTMLDivElement | null>(null);
  const [visible, setVisible] = useState(() => prefersLowMotion());

  useEffect(() => {
    if (visible) return;
    const el = ref.current;
    if (!el || !("IntersectionObserver" in window)) {
      setVisible(true);
      return;
    }
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { threshold: 0.08, rootMargin: "40px" }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [visible]);

  return (
    <div
      ref={ref}
      className={`reveal-3d ${visible ? "is-visible" : ""} ${className}`}
      style={{ transitionDelay: visible ? `${delayMs}ms` : "0ms" }}
    >
      {children}
    </div>
  );
};
