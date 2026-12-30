import React, { useEffect, useState } from "react";
import { Menu, X } from "lucide-react";
import { SITE } from "../../shared/content";
import { goToOrder } from "@/lib/order";
import { Link, usePath } from "@/lib/router";
import { SplitText } from "./SplitText";

const NAV = [
  { href: "/portofolio", label: "Portofolio" },
  { href: "/galeri", label: "Galeri" },
  { href: "/pricelist", label: "Pricelist" },
  { href: "/#tentang", label: "Tentang" },
];

const Brand = () => (
  <Link href="/" className="flex min-h-[2.75rem] items-center gap-3">
    <img src="/logo-mark.webp" alt="" width={40} height={40} className="rounded-[3px]" />
    <span className="font-display text-[1.08rem] font-semibold tracking-tight">{SITE.name}</span>
  </Link>
);

export const Header: React.FC = () => {
  const path = usePath();
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const isAdmin = path === "/admin";

  useEffect(() => setOpen(false), [path]);
  useEffect(() => {
    const onScroll = () => setScrolled(scrollY > 40);
    onScroll();
    addEventListener("scroll", onScroll, { passive: true });
    return () => removeEventListener("scroll", onScroll);
  }, []);
  useEffect(() => {
    if (!open) return;
    const close = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    addEventListener("keydown", close);
    return () => removeEventListener("keydown", close);
  }, [open]);

  const links = (className: string) =>
    NAV.map((item) => (
      <Link
        key={item.href}
        href={item.href}
        aria-current={path.startsWith(item.href) ? "page" : undefined}
        className={className}
        onClick={() => setOpen(false)}
      >
        {item.label}
      </Link>
    ));
  const order = (className: string) =>
    isAdmin ? null : (
      <button
        type="button"
        className={className}
        onClick={() => {
          setOpen(false);
          goToOrder();
        }}
      >
        Order map
      </button>
    );

  return (
    <header
      className={`sticky top-0 z-40 border-b transition-colors duration-300 ${
        scrolled || open ? "border-line bg-bg/90 backdrop-blur-xl" : "border-transparent"
      }`}
    >
      <a
        href="#konten"
        className="absolute left-5 top-2 z-10 -translate-y-20 bg-text px-5 py-3 font-bold text-bg focus:translate-y-0"
      >
        Lewati ke konten
      </a>
      <div className="wrap flex h-[4.5rem] items-center justify-between gap-6">
        <Brand />
        <nav aria-label="Utama" className="hidden items-center gap-8 md:flex">
          {links(
            "relative flex min-h-[2.75rem] items-center font-semibold text-text/75 transition-colors hover:text-text aria-[current=page]:text-text after:absolute after:inset-x-0 after:bottom-1.5 after:h-0.5 after:origin-left after:scale-x-0 after:bg-green after:transition-transform after:duration-300 aria-[current=page]:after:scale-x-100"
          )}
          {order("btn btn-main !min-h-[2.75rem] !px-5")}
        </nav>
        <button
          type="button"
          className="-mr-3 grid h-12 w-12 place-items-center md:hidden"
          aria-expanded={open}
          aria-controls="menu-hp"
          aria-label={open ? "Tutup menu" : "Buka menu"}
          onClick={() => setOpen(!open)}
        >
          {open ? <X /> : <Menu />}
        </button>
      </div>
      {open && (
        <nav id="menu-hp" aria-label="Utama" className="wrap flex h-[calc(100dvh-4.5rem)] flex-col pb-8 pt-4 md:hidden">
          {links(
            "flex min-h-[4.5rem] items-center border-b border-line font-display text-[2rem] font-semibold tracking-tight text-text/80 aria-[current=page]:text-text"
          )}
          {order("btn btn-main mt-auto w-full")}
        </nav>
      )}
    </header>
  );
};

export const Footer: React.FC = () => (
  <footer className="border-t border-line pb-10 pt-14">
    <div className="wrap flex flex-col gap-10 md:flex-row md:items-start md:justify-between">
      <div>
        <Brand />
        <p className="mt-4 max-w-xs text-mid">Studio pembuatan, detailing, dan optimasi map Roblox.</p>
      </div>
      <nav aria-label="Footer" className="grid grid-cols-2 gap-x-12 font-semibold sm:grid-cols-3">
        {[...NAV, { href: "/admin", label: "Portal staf" }].map((item) => (
          <Link key={item.href} href={item.href} className="flex min-h-[2.75rem] items-center text-mid hover:text-text">
            {item.label}
          </Link>
        ))}
        <a href={SITE.discord} target="_blank" rel="noopener noreferrer" className="flex min-h-[2.75rem] items-center text-mid hover:text-text">
          Discord
        </a>
      </nav>
    </div>
    <p className="wrap mt-12 text-sm text-mid">
      © {new Date().getFullYear()} {SITE.name}. Tidak berafiliasi dengan Roblox Corporation.
    </p>
  </footer>
);

export const PageHead: React.FC<{ title: string; children: React.ReactNode }> = ({ title, children }) => (
  <div className="wrap grid gap-x-16 gap-y-6 pb-14 pt-16 md:pb-20 md:pt-28 lg:grid-cols-[1.45fr_1fr] lg:items-end">
    <h1 className="h1">
      <SplitText>{title}</SplitText>
    </h1>
    <p className="enter max-w-[50ch] text-lg leading-relaxed text-mid" style={{ "--i": -3 } as React.CSSProperties}>
      {children}
    </p>
  </div>
);

export const LoadError: React.FC<{ message: string; onRetry: () => void }> = ({ message, onRetry }) => (
  <div className="border-l-2 border-red bg-surface p-7">
    <p className="font-semibold">{message}</p>
    <button type="button" className="btn btn-line mt-5" onClick={onRetry}>
      Coba lagi
    </button>
  </div>
);
