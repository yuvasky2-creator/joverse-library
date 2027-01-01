import React, { useLayoutEffect, useRef } from "react";

/** Pil putih yang meluncur ke pilihan aktif. Diletakkan di dalam wadah .slide-box, sebelum pilihannya. */
export const Slider: React.FC<{ value: string }> = ({ value }) => {
  const ref = useRef<HTMLSpanElement>(null);
  useLayoutEffect(() => {
    const pill = ref.current;
    const box = pill?.parentElement;
    if (!pill || !box) return;
    const place = () => {
      const active = box.querySelector<HTMLElement>('[aria-current="page"], [aria-pressed="true"]');
      pill.style.opacity = active ? "1" : "0";
      if (!active) return;
      pill.style.width = `${active.offsetWidth}px`;
      pill.style.height = `${active.offsetHeight}px`;
      pill.style.transform = `translate(${active.offsetLeft}px, ${active.offsetTop}px)`;
    };
    place();
    // Posisi pertama langsung di tempat, perpindahan berikutnya baru meluncur.
    const frame = requestAnimationFrame(() => (pill.dataset.ready = ""));
    const resize = new ResizeObserver(place);
    resize.observe(box);
    document.fonts?.ready.then(place);
    return () => {
      cancelAnimationFrame(frame);
      resize.disconnect();
    };
  }, [value]);
  return <span ref={ref} aria-hidden="true" className="slide-pill" />;
};
