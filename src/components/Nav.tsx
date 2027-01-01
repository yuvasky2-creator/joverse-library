import React, { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { ArrowUpRight, Menu, SlidersHorizontal, X } from "lucide-react";
import { Settings } from "./Settings";
import { Slider } from "./Slider";
import { useSite } from "@/lib/data";
import { reducedMotion } from "@/lib/motion";
import { Link, usePath } from "@/lib/router";

const LINKS: [string, string][] = [
  ["/", "Beranda"],
  ["/portofolio", "Portofolio"],
  ["/galeri", "Galeri"],
  ["/layanan", "Layanan"],
  ["/tentang", "Tentang"],
  ["/kontak", "Kontak"],
];

const isActive = (href: string, path: string) => (href === "/" ? path === "/" : path.startsWith(href));

const Brand: React.FC<{ onClick?: () => void }> = ({ onClick }) => (
  <Link href="/" onClick={onClick} className="flex min-h-[2.75rem] items-center gap-3">
    <img src="/logo-mark.webp" alt="" width={96} height={96} className="h-9 w-9 rounded-full" />
    <span className="whitespace-nowrap text-base font-bold leading-none tracking-tight max-[359px]:sr-only">Joverse Studio</span>
  </Link>
);

/** Menu layar penuh di HP. */
const Sheet: React.FC<{ path: string; onClose: () => void; onTune: () => void }> = ({ path, onClose, onTune }) => {
  const dialog = useRef<HTMLDialogElement>(null);
  // Menu menutup kembali ke tombolnya. Saat pindah halaman, sapuan halaman yang menggantikan.
  const shrink = () => {
    if (reducedMotion() || !dialog.current) return onClose();
    dialog.current.animate({ clipPath: ["circle(150% at 100% 0)", "circle(0% at calc(100% - 2.5rem) 2.5rem)"] }, { duration: 320, easing: "cubic-bezier(0.5, 0, 0.75, 0)", fill: "forwards" }).finished.then(onClose, onClose);
  };
  const discord = useSite().data?.settings.discord;
  useEffect(() => {
    const el = dialog.current;
    el?.showModal();
    return () => el?.close();
  }, []);
  return createPortal(
    <dialog ref={dialog} aria-label="Menu" onCancel={(e) => { e.preventDefault(); shrink(); }} className="sheet m-0 h-[100dvh] max-h-none w-screen max-w-none bg-ink text-text">
      <div className="flex min-h-full flex-col gap-6 p-5">
        <div className="flex items-center justify-between">
          <Brand onClick={onClose} />
          <button type="button" onClick={shrink} aria-label="Tutup menu" className="btn btn-line w-12 !px-0">
            <X aria-hidden="true" />
          </button>
        </div>
        <nav aria-label="Semua halaman" className="grid gap-1.5">
          {LINKS.map(([href, label], i) => (
            <Link
              key={href}
              href={href}
              onClick={onClose}
              aria-current={isActive(href, path) ? "page" : undefined}
              style={{ "--i": i } as React.CSSProperties}
              className="enter flex min-h-[3.5rem] items-center rounded-full px-5 text-xl font-semibold text-mid aria-[current]:bg-accent aria-[current]:text-ink"
            >
              {label}
            </Link>
          ))}
        </nav>
        <div className="mt-auto grid gap-3">
          <button type="button" className="btn btn-line" onClick={() => { onClose(); onTune(); }}>
            <SlidersHorizontal aria-hidden="true" /> Atur tampilan
          </button>
          <Link href="/kontak#order" onClick={onClose} className="btn btn-main">
            Order map
          </Link>
          {discord && (
            <a href={discord} target="_blank" rel="noopener noreferrer" className="btn btn-line">
              Discord <ArrowUpRight aria-hidden="true" />
            </a>
          )}
        </div>
      </div>
    </dialog>,
    document.body
  );
};

/** Bar kaca di atas halaman: logo, halaman, lalu tombol order yang selalu terlihat. */
export const Nav: React.FC = () => {
  const path = usePath();
  const [open, setOpen] = useState(false);
  const [tuning, setTuning] = useState(false);
  return (
    <header className="pointer-events-none fixed inset-x-0 top-3 z-40 lg:top-4">
      <div className="progress" aria-hidden="true" />
      <div className="wrap !px-3 sm:!px-8">
        <div className="glass pointer-events-auto flex items-center justify-between gap-4 rounded-full p-2 pl-3" style={{ viewTransitionName: "nav" } as React.CSSProperties}>
          <Brand />
          <nav aria-label="Utama" className="slide-box hidden items-center gap-1 lg:flex">
            <Slider value={path} />
            {LINKS.map(([href, label]) => {
              const active = isActive(href, path);
              return (
                <Link
                  key={href}
                  href={href}
                  aria-current={active ? "page" : undefined}
                  className="relative flex min-h-[2.75rem] items-center rounded-full px-4 text-[0.95rem] font-semibold text-mid transition-colors hover:text-text aria-[current]:text-ink"
                >
                  {label}
                </Link>
              );
            })}
          </nav>
          <div className="flex gap-2">
            <Link href="/kontak#order" className="btn btn-main btn-sm">
              Order map
            </Link>
            <button type="button" aria-haspopup="dialog" aria-label="Atur tampilan" title="Atur tampilan" onClick={() => setTuning(true)} className="btn btn-line btn-sm w-11 !px-0 max-lg:hidden">
              <SlidersHorizontal aria-hidden="true" />
            </button>
            <button type="button" aria-haspopup="dialog" aria-label="Buka menu" onClick={() => setOpen(true)} className="btn btn-line btn-sm w-11 !px-0 lg:hidden">
              <Menu aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>
      {open && <Sheet path={path} onClose={() => setOpen(false)} onTune={() => setTuning(true)} />}
      {tuning && <Settings onClose={() => setTuning(false)} />}
    </header>
  );
};

export const Footer: React.FC = () => {
  const settings = useSite().data?.settings;
  const outside = settings ? [{ label: "Discord", value: settings.discord }, ...settings.socials] : [];
  return (
    <footer className="border-t border-line py-10 text-[0.95rem]">
      <div className="wrap grid gap-x-16 gap-y-8 md:grid-cols-[1.6fr_1fr_auto]">
        <div>
          <Brand />
          <p className="mt-3 max-w-[38ch] text-mid">{settings?.footerText}</p>
        </div>
        <nav aria-label="Footer" className="grid grid-cols-2 content-start gap-x-6">
          {LINKS.map(([href, label]) => (
            <Link key={href} href={href} className="flex min-h-[2.75rem] items-center text-mid hover:text-text">
              {label}
            </Link>
          ))}
        </nav>
        <ul>
          {outside.map((s) => (
            <li key={s.label + s.value}>
              <a href={s.value} target="_blank" rel="noopener noreferrer" className="flex min-h-[2.75rem] items-center gap-2 text-mid hover:text-text">
                {s.label} <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
              </a>
            </li>
          ))}
        </ul>
        <p className="border-t border-line pt-6 text-[0.9rem] text-mid md:col-span-3">
          © {new Date().getFullYear()} Joverse Studio. Tidak berafiliasi dengan Roblox Corporation.
        </p>
      </div>
    </footer>
  );
};
