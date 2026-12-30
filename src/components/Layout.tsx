import React, { useEffect, useState } from "react";
import { Menu, X } from "lucide-react";
import { SITE } from "../../shared/content";
import { Link, usePath } from "@/lib/router";
import { OrderLink } from "./OrderLink";

const NAV = [
  { href: "/portofolio", label: "Portofolio" },
  { href: "/galeri", label: "Galeri" },
  { href: "/pricelist", label: "Pricelist" },
];

const Brand = () => (
  <Link href="/" className="flex min-h-[2.75rem] items-center gap-3">
    <img src="/logo-mark.webp" alt="" width={40} height={40} className="rounded-xl" />
    <span className="font-display text-[1.05rem] font-semibold tracking-tight">{SITE.name}</span>
  </Link>
);

export const Header: React.FC = () => {
  const path = usePath();
  const [open, setOpen] = useState(false);

  useEffect(() => setOpen(false), [path]);
  useEffect(() => {
    if (!open) return;
    const close = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", close);
    return () => window.removeEventListener("keydown", close);
  }, [open]);

  const links = (className: string) =>
    NAV.map((item) => (
      <Link
        key={item.href}
        href={item.href}
        aria-current={path === item.href ? "page" : undefined}
        className={className}
        onClick={() => setOpen(false)}
      >
        {item.label}
      </Link>
    ));

  return (
    <header className="sticky top-0 z-40 border-b border-line bg-bg/90 backdrop-blur-lg">
      <a
        href="#konten"
        className="absolute left-5 top-2 z-10 -translate-y-20 rounded-full bg-text px-5 py-3 font-bold text-bg focus:translate-y-0"
      >
        Lewati ke konten
      </a>
      <div className="wrap flex h-[4.5rem] items-center justify-between gap-6">
        <Brand />
        <nav aria-label="Utama" className="hidden items-center gap-1 md:flex">
          {links(
            "flex min-h-[2.75rem] items-center rounded-full px-4 text-[0.95rem] font-semibold text-mid transition-colors hover:text-text aria-[current=page]:bg-white/10 aria-[current=page]:text-text"
          )}
          <OrderLink className="btn btn-main ml-3 !min-h-[2.75rem] !px-5">Order di Discord</OrderLink>
        </nav>
        <button
          type="button"
          className="-mr-2 grid h-12 w-12 place-items-center md:hidden"
          aria-expanded={open}
          aria-controls="menu-hp"
          aria-label={open ? "Tutup menu" : "Buka menu"}
          onClick={() => setOpen(!open)}
        >
          {open ? <X /> : <Menu />}
        </button>
      </div>
      {open && (
        <nav id="menu-hp" aria-label="Utama" className="wrap flex flex-col pb-6 md:hidden">
          {links(
            "flex min-h-[3.5rem] items-center border-b border-line font-display text-xl font-semibold text-mid aria-[current=page]:text-text"
          )}
          <OrderLink className="btn btn-main mt-6">Order di Discord</OrderLink>
        </nav>
      )}
    </header>
  );
};

export const Footer: React.FC = () => (
  <footer className="border-t border-line py-12">
    <div className="wrap flex flex-col gap-8 md:flex-row md:items-start md:justify-between">
      <div>
        <Brand />
        <p className="mt-3 max-w-xs text-sm text-mid">
          Studio pembuatan, detailing, dan optimasi map Roblox.
        </p>
      </div>
      <nav aria-label="Footer" className="flex flex-wrap gap-x-7 gap-y-1 text-[0.95rem] font-semibold">
        {NAV.map((item) => (
          <Link key={item.href} href={item.href} className="flex min-h-[2.75rem] items-center text-mid hover:text-text">
            {item.label}
          </Link>
        ))}
        <a
          href={SITE.discord}
          target="_blank"
          rel="noopener noreferrer"
          className="flex min-h-[2.75rem] items-center text-mid hover:text-text"
        >
          Discord
        </a>
        <Link href="/admin" className="flex min-h-[2.75rem] items-center text-mid hover:text-text">
          Portal staf
        </Link>
      </nav>
    </div>
    <p className="wrap mt-10 text-sm text-mid">
      © {new Date().getFullYear()} {SITE.name}. Tidak berafiliasi dengan Roblox Corporation.
    </p>
  </footer>
);

export const PageHead: React.FC<{ title: string; children: React.ReactNode }> = ({ title, children }) => (
  <div className="wrap pb-10 pt-14 md:pb-14 md:pt-20">
    <h1 className="h1">{title}</h1>
    <p className="mt-5 max-w-[60ch] text-lg text-mid">{children}</p>
  </div>
);

export const LoadError: React.FC<{ message: string; onRetry: () => void }> = ({ message, onRetry }) => (
  <div className="rounded-2xl border border-line bg-surface p-8">
    <p className="font-semibold">{message}</p>
    <button type="button" className="btn btn-line mt-5" onClick={onRetry}>
      Coba lagi
    </button>
  </div>
);
