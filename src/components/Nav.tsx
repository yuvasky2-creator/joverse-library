import React, { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { ArrowUpRight, Images, LayoutGrid, Menu, Tags, X } from "lucide-react";
import { useSite } from "@/lib/data";
import { Link, usePath } from "@/lib/router";

const LINKS: [string, string][] = [
  ["/", "Beranda"],
  ["/galeri", "Galeri"],
  ["/portofolio", "Portofolio"],
  ["/layanan", "Layanan"],
  ["/tentang", "Tentang"],
  ["/kontak", "Kontak"],
];
const PHONE = [
  ["/portofolio", "Portofolio", LayoutGrid],
  ["/galeri", "Galeri", Images],
  ["/layanan", "Layanan", Tags],
] as const;

const isActive = (href: string, path: string) => (href === "/" ? path === "/" : path.startsWith(href));

const Pill = () => (
  <span aria-hidden="true" className="absolute inset-0 -z-10 rounded bg-white/[0.14]" style={{ viewTransitionName: "nav-pill" } as React.CSSProperties} />
);

/** Menu layar penuh di HP. */
const Sheet: React.FC<{ path: string; onClose: () => void }> = ({ path, onClose }) => {
  const dialog = useRef<HTMLDialogElement>(null);
  const discord = useSite().data?.settings.discord;
  useEffect(() => {
    const el = dialog.current;
    el?.showModal();
    return () => el?.close();
  }, []);
  return createPortal(
    <dialog ref={dialog} aria-label="Menu" onCancel={onClose} className="m-0 h-[100dvh] max-h-none w-screen max-w-none bg-ink text-text">
      <div className="flex min-h-full flex-col justify-between gap-8 p-5">
        <div className="flex justify-end">
          <button type="button" onClick={onClose} aria-label="Tutup menu" className="grid h-12 w-12 place-items-center rounded border border-line">
            <X />
          </button>
        </div>
        <nav aria-label="Semua halaman">
          {LINKS.map(([href, label], i) => (
            <Link
              key={href}
              href={href}
              onClick={onClose}
              aria-current={isActive(href, path) ? "page" : undefined}
              style={{ "--i": i - 5 } as React.CSSProperties}
              className="big enter flex min-h-[4rem] items-center text-[2.35rem] text-mid aria-[current]:text-text"
            >
              {label}
            </Link>
          ))}
        </nav>
        <div className="flex flex-wrap gap-3">
          <Link href="/kontak" onClick={onClose} className="btn btn-main flex-1">
            Order map
          </Link>
          {discord && (
            <a href={discord} target="_blank" rel="noopener noreferrer" className="btn btn-line flex-1">
              Discord
            </a>
          )}
        </div>
      </div>
    </dialog>,
    document.body
  );
};

/** Navigasi berbentuk hotbar di tepi bawah layar, seperti slot inventaris di dalam game. */
export const Nav: React.FC = () => {
  const path = usePath();
  const [open, setOpen] = useState(false);
  return (
    <>
      <header className="absolute inset-x-0 top-0 z-30">
        <div className="wrap flex items-center justify-between pt-5 lg:pt-7">
          <Link href="/" className="flex min-h-[2.75rem] items-center gap-3">
            <img src="/logo-mark.webp" alt="" width={96} height={96} className="h-11 w-11" />
            <span className="text-lg font-bold leading-none tracking-tight [font-stretch:125%]">Joverse Studio</span>
          </Link>
        </div>
      </header>

      <div className="pointer-events-none fixed inset-x-0 bottom-3 z-40 flex justify-center px-3 lg:bottom-6" style={{ viewTransitionName: "nav" } as React.CSSProperties}>
        <nav aria-label="Utama" className="glass pointer-events-auto hidden items-center gap-1 rounded-lg p-1.5 text-text lg:flex">
          {LINKS.map(([href, label]) => {
            const active = isActive(href, path);
            return (
              <Link
                key={href}
                href={href}
                aria-current={active ? "page" : undefined}
                className="relative isolate flex min-h-[3rem] items-center rounded px-5 font-semibold text-mid transition-colors hover:text-text aria-[current]:text-text"
              >
                {active && <Pill />}
                {label}
              </Link>
            );
          })}
          <Link href="/kontak#order" data-magnetic className="btn btn-main ml-1.5 !min-h-[3rem]">
            Order map <ArrowUpRight className="h-5 w-5" aria-hidden="true" />
          </Link>
        </nav>

        <nav aria-label="Utama" className="glass pointer-events-auto grid w-full max-w-md grid-cols-4 rounded-lg p-1 text-text lg:hidden">
          {PHONE.map(([href, label, Icon]) => {
            const active = isActive(href, path);
            return (
              <Link
                key={href}
                href={href}
                aria-current={active ? "page" : undefined}
                className="relative isolate flex min-h-[3.4rem] flex-col items-center justify-center gap-1 rounded text-[0.8rem] font-semibold leading-none text-mid aria-[current]:text-text"
              >
                {active && <Pill />}
                <Icon className="h-5 w-5" aria-hidden="true" />
                {label}
              </Link>
            );
          })}
          <button
            type="button"
            aria-haspopup="dialog"
            onClick={() => setOpen(true)}
            className="flex min-h-[3.4rem] flex-col items-center justify-center gap-1 rounded text-[0.8rem] font-semibold leading-none text-mid"
          >
            <Menu className="h-5 w-5" aria-hidden="true" />
            Menu
          </button>
        </nav>
      </div>
      {open && <Sheet path={path} onClose={() => setOpen(false)} />}
    </>
  );
};

export const Footer: React.FC = () => {
  const settings = useSite().data?.settings;
  return (
    <footer className="border-t border-line pb-32 pt-14">
      <div className="wrap grid gap-10 md:grid-cols-[1.5fr_1fr_1fr]">
        <div>
          <p className="big text-2xl">Joverse Studio</p>
          <p className="mt-3 max-w-[38ch] text-mid">{settings?.footerText}</p>
        </div>
        <nav aria-label="Footer" className="grid grid-cols-2 content-start gap-x-6">
          {LINKS.map(([href, label]) => (
            <Link key={href} href={href} className="flex min-h-[2.75rem] items-center font-semibold text-mid hover:text-text">
              {label}
            </Link>
          ))}
        </nav>
        <ul>
          {settings &&
            [{ label: "Discord", value: settings.discord }, ...settings.socials].map((s) => (
              <li key={s.label + s.value}>
                <a href={s.value} target="_blank" rel="noopener noreferrer" className="flex min-h-[2.75rem] items-center gap-2 font-semibold text-mid hover:text-text">
                  {s.label} <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                </a>
              </li>
            ))}
        </ul>
        <p className="text-[0.95rem] text-mid md:col-span-3">
          © {new Date().getFullYear()} Joverse Studio. Tidak berafiliasi dengan Roblox Corporation.
        </p>
      </div>
    </footer>
  );
};
