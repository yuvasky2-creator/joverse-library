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
  intensity = 8,
}) => {
  const cardRef = useRef<HTMLDivElement | null>(null);
  const rafRef = useRef<number>(0);
  const targetRef = useRef({ rx: 0, ry: 0, z: 0 });
  const currentRef = useRef({ rx: 0, ry: 0, z: 0 });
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

      el.style.transform = `perspective(950px) rotateX(${cur.rx.toFixed(2)}deg) rotateY(${cur.ry.toFixed(2)}deg) translate3d(0, 0, ${cur.z.toFixed(1)}px)`;

      const settled =
        !hoveringRef.current &&
        Math.abs(cur.rx) < 0.05 &&
        Math.abs(cur.ry) < 0.05 &&
        Math.abs(cur.z) < 0.1;

      if (settled) {
        el.style.transform = "";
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
      const nx = (e.clientX - rect.left) / rect.width - 0.5;
      const ny = (e.clientY - rect.top) / rect.height - 0.5;
      hoveringRef.current = true;
      targetRef.current = {
        rx: -ny * intensity,
        ry: nx * intensity,
        z: 10,
      };
      start();
    };

    const onPointerLeave = () => {
      hoveringRef.current = false;
      targetRef.current = { rx: 0, ry: 0, z: 0 };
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
    <div ref={cardRef} className={`will-change-transform ${className}`}>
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
