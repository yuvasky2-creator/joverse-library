import React, { useEffect, useLayoutEffect, useState } from "react";
import { ArrowUpRight, Home, Images, LayoutGrid, Lock, Menu, MessageCircle, PanelLeftClose, PanelLeftOpen, Tag, Users, X } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { SITE } from "../../shared/content";
import { compact } from "@/lib/format";
import { goToOrder } from "@/lib/order";
import { useMaps } from "@/lib/photos";
import { Link, usePath } from "@/lib/router";
import { useServices } from "@/lib/services";
import { SplitText } from "./SplitText";

interface NavItem {
  href: string;
  label: string;
  icon: LucideIcon;
}

const GROUPS: { label: string; items: NavItem[] }[] = [
  {
    label: "Studio",
    items: [
      { href: "/", label: "Beranda", icon: Home },
      { href: "/#tentang", label: "Tentang", icon: Users },
    ],
  },
  {
    label: "Karya",
    items: [
      { href: "/portofolio", label: "Portofolio", icon: LayoutGrid },
      { href: "/galeri", label: "Galeri", icon: Images },
    ],
  },
  { label: "Layanan", items: [{ href: "/pricelist", label: "Pricelist", icon: Tag }] },
];
const STAFF: NavItem = { href: "/admin", label: "Portal staf", icon: Lock };

const isCurrent = (path: string, href: string) => (href === "/" ? path === "/" : path.startsWith(href));

const NavLinks: React.FC<{ collapsed?: boolean; onNavigate?: () => void }> = ({ collapsed, onNavigate }) => {
  const path = usePath();
  const row = "nav-row";
  const link = ({ href, label, icon: Icon }: NavItem) => (
    <li key={href}>
      <Link
        href={href}
        className={row}
        aria-current={isCurrent(path, href) ? "page" : undefined}
        aria-label={collapsed ? label : undefined}
        title={collapsed ? label : undefined}
        onClick={onNavigate}
      >
        <Icon className="h-[1.15rem] w-[1.15rem] shrink-0" aria-hidden="true" />
        {!collapsed && label}
      </Link>
    </li>
  );
  const group = (label: string, children: React.ReactNode) => (
    <div key={label} role="group" aria-label={label}>
      <p aria-hidden="true" className="flex items-center gap-3 px-3 pb-1 pt-3 text-[0.8rem] font-semibold text-mid after:h-px after:flex-1 after:bg-line">
        {!collapsed && label}
      </p>
      <ul>{children}</ul>
    </div>
  );
  return (
    <>
      {GROUPS.map((g) => group(g.label, g.items.map(link)))}
      {group(
        "Lainnya",
        <>
          <li>
            <a
              href={SITE.discord}
              target="_blank"
              rel="noopener noreferrer"
              className={row}
              aria-label={collapsed ? "Discord" : undefined}
              title={collapsed ? "Discord" : undefined}
            >
              <MessageCircle className="h-[1.15rem] w-[1.15rem] shrink-0" aria-hidden="true" />
              {!collapsed && "Discord"}
            </a>
          </li>
          {link(STAFF)}
        </>
      )}
    </>
  );
};

/** Ringkasan studio. Angkanya dari Roblox dan pricelist, bukan ditulis tangan. */
const StudioStatus: React.FC = () => {
  const { data } = useMaps();
  const services = useServices();
  const live = data?.maps.filter((m) => m.status === "published") ?? [];
  const visits = live.reduce((sum, m) => sum + (m.visits ?? 0), 0);
  const stats = [
    [String(services.length), "layanan"],
    [live.length ? String(live.length) : "–", "map rilis"],
    [visits ? compact(visits) : "–", "kunjungan"],
  ];
  return (
    <div className="inset hidden p-3.5 [@media(min-height:760px)]:block">
      <p className="flex items-center gap-2 text-sm font-semibold">
        <span className={`h-2 w-2 rounded-full ${data ? "bg-green" : "bg-white/30"}`} aria-hidden="true" />
        {data ? "Data langsung dari Roblox" : "Memuat data Roblox"}
      </p>
      <dl className="mt-3 flex justify-between gap-2">
        {stats.map(([value, label]) => (
          <div key={label} className="flex flex-col-reverse">
            <dt className="text-xs text-mid">{label}</dt>
            <dd className="whitespace-nowrap font-display text-lg font-semibold tabular-nums tracking-tight">{value}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
};

const Brand: React.FC<{ compact?: boolean }> = ({ compact: small }) => (
  <Link href="/" className="flex min-h-[2.75rem] min-w-0 items-center gap-3" aria-label={small ? `${SITE.name}, beranda` : undefined}>
    <img src="/logo-mark.webp" alt="" width={42} height={42} className="shrink-0 rounded-xl border border-white/15" />
    {!small && (
      <span className="min-w-0 leading-tight">
        <span className="block truncate font-display text-[1.02rem] font-bold tracking-tight">{SITE.name}</span>
        <span className="block truncate text-xs text-mid">Jasa map Roblox</span>
      </span>
    )}
  </Link>
);

const SkipLink = () => (
  <a href="#konten" className="fixed left-5 top-2 z-50 -translate-y-20 rounded-lg bg-text px-5 py-3 font-bold text-bg focus:translate-y-0">
    Lewati ke konten
  </a>
);

/** Sidebar melayang di desktop; bilah melayang dengan menu di HP dan tablet. */
export const Header: React.FC = () => {
  const path = usePath();
  const canOrder = path !== "/admin";
  const [open, setOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(() => {
    try {
      const saved = localStorage.getItem("sidebar");
      if (saved) return saved === "kecil";
    } catch {
      /* Penyimpanan diblokir: pakai ukuran layar. */
    }
    return innerWidth < 1280;
  });

  useLayoutEffect(() => {
    document.documentElement.dataset.sidebar = collapsed ? "kecil" : "lebar";
  }, [collapsed]);
  useEffect(() => setOpen(false), [path]);
  useEffect(() => {
    if (!open) return;
    const close = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    addEventListener("keydown", close);
    return () => removeEventListener("keydown", close);
  }, [open]);

  const toggle = () => {
    setCollapsed(!collapsed);
    try {
      localStorage.setItem("sidebar", collapsed ? "lebar" : "kecil");
    } catch {
      /* Pilihan tetap berlaku selama halaman terbuka. */
    }
  };
  const ToggleIcon = collapsed ? PanelLeftOpen : PanelLeftClose;

  return (
    <>
      <SkipLink />
      <header className="glass site-nav fixed bottom-3 left-3 top-3 z-40 hidden w-[calc(var(--side)-1.5rem)] flex-col p-3 lg:flex">
        <div className={`flex items-center gap-2 border-b border-line pb-3 ${collapsed ? "flex-col" : "justify-between"}`}>
          <Brand compact={collapsed} />
          <button
            type="button"
            onClick={toggle}
            aria-expanded={!collapsed}
            aria-label={collapsed ? "Lebarkan sidebar" : "Kecilkan sidebar"}
            className="grid h-11 w-11 shrink-0 place-items-center rounded-lg text-mid transition-colors hover:bg-white/10 hover:text-text"
          >
            <ToggleIcon className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>
        <nav aria-label="Utama" className="rail -mx-1 min-h-0 flex-1 overflow-y-auto px-1 pb-3">
          <NavLinks collapsed={collapsed} />
        </nav>
        {!collapsed && <StudioStatus />}
        {canOrder && (
          <button
            type="button"
            className="btn btn-main mt-3 w-full !px-0"
            aria-label={collapsed ? "Order map" : undefined}
            title={collapsed ? "Order map" : undefined}
            onClick={() => goToOrder()}
          >
            {!collapsed && "Order map"} <ArrowUpRight className="h-5 w-5 shrink-0" aria-hidden="true" />
          </button>
        )}
      </header>

      <header className="glass site-nav fixed inset-x-3 top-3 z-40 lg:hidden">
        <div className="flex h-[3.75rem] items-center justify-between pl-2.5 pr-1.5">
          <Brand />
          <button
            type="button"
            className="grid h-12 w-12 place-items-center rounded-lg"
            aria-expanded={open}
            aria-controls="menu-hp"
            aria-label={open ? "Tutup menu" : "Buka menu"}
            onClick={() => setOpen(!open)}
          >
            {open ? <X /> : <Menu />}
          </button>
        </div>
        {open && (
          <nav id="menu-hp" aria-label="Utama" className="menu-hp max-h-[calc(100dvh-6rem)] overflow-y-auto border-t border-line p-3">
            <NavLinks onNavigate={() => setOpen(false)} />
            {canOrder && (
              <button
                type="button"
                className="btn btn-main mt-4 w-full"
                onClick={() => {
                  setOpen(false);
                  goToOrder();
                }}
              >
                Order map <ArrowUpRight className="h-5 w-5" aria-hidden="true" />
              </button>
            )}
          </nav>
        )}
      </header>
    </>
  );
};

export const Footer: React.FC = () => (
  <footer className="border-t border-line">
    <p className="wrap py-8 text-sm leading-relaxed text-mid">
      © {new Date().getFullYear()} {SITE.name}. Tidak berafiliasi dengan Roblox Corporation.
    </p>
  </footer>
);

export const PageHead: React.FC<{ title: string; children: React.ReactNode; aside?: React.ReactNode }> = ({ title, children, aside }) => (
  <div className="wrap pb-10 pt-28 lg:pt-16">
    <div className="grid gap-x-12 gap-y-8 border-b border-line pb-10 xl:grid-cols-[1fr_auto] xl:items-end">
      <div>
        <h1 className="h1">
          <SplitText>{title}</SplitText>
        </h1>
        <p className="enter mt-5 max-w-[56ch] text-lg leading-relaxed text-text/80" style={{ "--i": -3 } as React.CSSProperties}>
          {children}
        </p>
      </div>
      {aside}
    </div>
  </div>
);

/** Deretan angka ringkas di dalam satu panel. */
export const StatStrip: React.FC<{ stats: [string, string][]; className?: string }> = ({ stats, className = "" }) => (
  <dl className={`panel grid grid-cols-2 gap-px overflow-hidden bg-line md:grid-cols-4 ${className}`}>
    {stats.map(([label, value]) => (
      <div key={label} className="flex flex-col-reverse justify-end bg-surface/95 p-4 lg:p-5">
        <dt className="mt-1 text-[0.9rem] text-mid">{label}</dt>
        <dd className="whitespace-nowrap font-display text-xl font-semibold tabular-nums tracking-tight sm:text-2xl lg:text-3xl">{value}</dd>
      </div>
    ))}
  </dl>
);

export const SectionHead: React.FC<{ title: string; children?: React.ReactNode }> = ({ title, children }) => (
  <div className="mb-8 flex flex-wrap items-end justify-between gap-x-8 gap-y-2 lg:mb-10">
    <h2 className="h2">{title}</h2>
    {children}
  </div>
);

export const LoadError: React.FC<{ message: string; onRetry: () => void }> = ({ message, onRetry }) => (
  <div className="panel p-7">
    <p className="font-semibold">{message}</p>
    <button type="button" className="btn btn-line mt-5" onClick={onRetry}>
      Coba lagi
    </button>
  </div>
);
