import React, { useEffect, useRef, useState } from "react";
import { useAuth } from "@/context/AuthContext";
import {
  Crown,
  Shield,
  LogOut,
  Sliders,
  Zap,
  TrendingUp,
  Tag,
  Lock,
  ExternalLink,
  UserPlus,
  LayoutGrid,
  Images,
  Home as HomeIcon,
} from "lucide-react";
import { getSiteConfig } from "@/config/siteConfig";

interface NavbarProps {
  currentRoute: string;
  onRouteChange: (route: string) => void;
  isProcessing?: boolean;
}

interface NavItem {
  id: string;
  label: string;
  icon: React.ReactNode;
}

export const Navbar: React.FC<NavbarProps> = ({
  currentRoute,
  onRouteChange,
}) => {
  const { user, quota, openAuthModal, openStaffLogin, logout } = useAuth();
  const config = getSiteConfig();
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const progressBarRef = useRef<HTMLDivElement | null>(null);
  const [isScrolled, setIsScrolled] = useState(false);

  // Passive scroll progress & sticky header contrast listener
  useEffect(() => {
    let rafId = 0;
    const updateScroll = () => {
      const y = window.scrollY || 0;
      setIsScrolled(y > 12);
      if (progressBarRef.current) {
        const docHeight =
          document.documentElement.scrollHeight - window.innerHeight;
        const pct = docHeight > 0 ? Math.min(1, Math.max(0, y / docHeight)) : 0;
        progressBarRef.current.style.transform = `scaleX(${pct.toFixed(4)})`;
      }
    };

    const onScroll = () => {
      cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(updateScroll);
    };

    updateScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("scroll", onScroll);
    };
  }, [currentRoute]);

  const homeTab: NavItem = {
    id: "home",
    label: "Tampilan Awal",
    icon: <HomeIcon className="w-3.5 h-3.5" />,
  };

  const toolTabs: NavItem[] = [
    { id: "bypass", label: "Bypass", icon: <Zap className="w-3.5 h-3.5" /> },
    { id: "editor", label: "Editor", icon: <Sliders className="w-3.5 h-3.5" /> },
  ];

  const commissionTabs: NavItem[] = [
    { id: "gallery", label: "Gallery", icon: <Images className="w-3.5 h-3.5" /> },
    { id: "pricing", label: "Pricing", icon: <Tag className="w-3.5 h-3.5" /> },
    { id: "portfolio", label: "Portofolio", icon: <LayoutGrid className="w-3.5 h-3.5" /> },
  ];

  const statsTab: NavItem = {
    id: "stats",
    label: "Stats",
    icon: <TrendingUp className="w-3.5 h-3.5" />,
  };

  const allTabs: NavItem[] = [
    homeTab,
    ...toolTabs,
    ...commissionTabs,
    statsTab,
  ];

  const isRouteActive = (id: string) =>
    currentRoute === id || (id === "stats" && currentRoute === "analytics");

  const handleTabKeyDown = (
    e: React.KeyboardEvent<HTMLButtonElement>,
    idx: number
  ) => {
    let nextIdx: number | null = null;
    if (e.key === "ArrowRight") {
      nextIdx = (idx + 1) % allTabs.length;
    } else if (e.key === "ArrowLeft") {
      nextIdx = (idx - 1 + allTabs.length) % allTabs.length;
    } else if (e.key === "Home") {
      nextIdx = 0;
    } else if (e.key === "End") {
      nextIdx = allTabs.length - 1;
    }

    if (nextIdx !== null) {
      e.preventDefault();
      const targetTab = allTabs[nextIdx];
      tabRefs.current[nextIdx]?.focus();
      onRouteChange(targetTab.id);
    }
  };

  const renderNavBtn = (item: NavItem, flatIdx: number) => {
    const active = isRouteActive(item.id);
    return (
      <button
        key={item.id}
        ref={(el) => {
          tabRefs.current[flatIdx] = el;
        }}
        type="button"
        role="tab"
        aria-selected={active}
        onClick={() => onRouteChange(item.id)}
        onKeyDown={(e) => handleTabKeyDown(e, flatIdx)}
        className={`nav-click-fx flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-lg text-xs whitespace-nowrap transition-all duration-150 cursor-pointer shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/80 ${
          active
            ? "nav-click-active bg-white text-zinc-950 font-bold shadow-[0_2px_14px_rgba(255,255,255,0.2)]"
            : "text-zinc-400 hover:text-white hover:bg-white/[0.08] font-medium"
        }`}
      >
        <span className={active ? "text-zinc-950" : "text-zinc-400"}>
          {item.icon}
        </span>
        <span>{item.label}</span>
      </button>
    );
  };

  return (
    <header
      className={`sticky top-0 left-0 right-0 z-50 transition-colors duration-200 backdrop-blur-xl border-b ${
        isScrolled
          ? "bg-[#09090b]/96 border-white/15 shadow-[0_8px_30px_rgba(0,0,0,0.6)]"
          : "bg-[#09090b]/85 border-white/[0.08]"
      }`}
    >
      {/* Top Row: Brand & Right Account Controls */}
      <div className="max-w-7xl mx-auto px-3 sm:px-6 pt-2.5 pb-2 flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => onRouteChange("home")}
          className="nav-click-fx flex items-center gap-2.5 sm:gap-3 group cursor-pointer select-none text-left min-w-0 rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/70"
        >
          <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-black/60 p-0.5 border border-white/15 group-hover:border-white/40 transition-colors shrink-0 flex items-center justify-center overflow-hidden">
            <img
              src={config.branding.logoUrl || "/joverse-library-logo.png"}
              alt="JOVERSE LIBRARY"
              width={40}
              height={40}
              className="w-full h-full object-contain"
            />
          </div>

          <div className="flex flex-col leading-tight min-w-0">
            <span className="text-sm sm:text-base font-extrabold tracking-tight text-white group-hover:text-zinc-200 transition-colors flex items-center gap-1.5 font-['Sora'] truncate">
              JOVERSE <span className="text-zinc-400 font-light">LIBRARY</span>
            </span>
            <span className="text-[9px] sm:text-[10px] font-mono text-zinc-500 tracking-wider uppercase truncate">
              {config.branding.siteTagline}
            </span>
          </div>
        </button>

        {/* Right Controls (Responsive) */}
        <div className="flex items-center gap-2 shrink-0">
          <a
            href={config.branding.discordInvite}
            target="_blank"
            rel="noreferrer"
            className="nav-click-fx hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold text-zinc-200 bg-white/[0.05] hover:bg-white/[0.1] border border-white/10 transition-colors cursor-pointer"
          >
            <svg className="w-3.5 h-3.5 fill-current shrink-0 text-zinc-300" viewBox="0 0 24 24" aria-hidden="true">
              <path d="M20.317 4.37a19.791 19.791 0 0 0-4.885-1.515.074.074 0 0 0-.079.037c-.21.375-.444.864-.608 1.25a18.27 18.27 0 0 0-5.487 0 12.64 12.64 0 0 0-.617-1.25.077.077 0 0 0-.079-.037A19.736 19.736 0 0 0 3.677 4.37a.07.07 0 0 0-.032.027C.533 9.046-.32 13.58.099 18.057a.082.082 0 0 0 .031.057 19.9 19.9 0 0 0 5.993 3.03.078.078 0 0 0 .084-.028c.462-.63.874-1.295 1.226-1.994.021-.041.001-.09-.041-.106a13.107 13.107 0 0 1-1.872-.892.077.077 0 0 1-.008-.128 10.2 10.2 0 0 0 .372-.292.074.074 0 0 1 .077-.01c3.929 1.793 8.18 1.793 12.061 0a.074.074 0 0 1 .078.01c.12.098.246.198.373.292a.077.077 0 0 1-.006.127 12.299 12.299 0 0 1-1.873.894.077.077 0 0 0-.041.107c.36.698.772 1.362 1.225 1.993a.076.076 0 0 0 .084.028 19.839 19.839 0 0 0 6.002-3.03.077.077 0 0 0 .032-.054c.5-5.177-.838-9.674-3.549-13.66a.061.061 0 0 0-.031-.028zM8.02 15.33c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.956-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.956 2.418-2.157 2.418zm7.975 0c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.955-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.946 2.418-2.157 2.418z"/>
            </svg>
            <span>Discord</span>
            <ExternalLink className="w-3 h-3 text-zinc-500" />
          </a>

          {user ? (
            <div className="flex items-center gap-2 p-1 pr-2 sm:pr-3 rounded-xl bg-zinc-900 border border-white/10">
              <div className="w-7 h-7 rounded-lg bg-black/40 p-0.5 border border-white/20 overflow-hidden shrink-0 flex items-center justify-center">
                <img
                  src={user.avatar || "/joverse-library-logo.png"}
                  alt={user.username}
                  width={28}
                  height={28}
                  className="w-full h-full object-contain"
                />
              </div>
              <div className="hidden sm:flex flex-col leading-none text-left">
                <span className="text-xs font-bold text-white flex items-center gap-1">
                  {user.role === "owner" ? (
                    <span className="text-white font-mono flex items-center gap-1">
                      <Crown className="w-3 h-3 text-zinc-300" /> OWNER
                    </span>
                  ) : user.role === "admin" ? (
                    <span className="text-zinc-300 font-mono flex items-center gap-1">
                      <Shield className="w-3 h-3 text-zinc-400" /> ADMIN
                    </span>
                  ) : (
                    user.username
                  )}
                </span>
                <span className="text-[10px] font-mono mt-0.5 text-zinc-400">
                  {user.role === "owner" || user.role === "admin"
                    ? "UNLIMITED"
                    : `Bypass: ${quota.bypassUsed}/${quota.bypassLimit} • Edit: ${quota.editorUsed}/${quota.editorLimit}`}
                </span>
              </div>
              <button
                type="button"
                onClick={logout}
                title="Keluar"
                className="p-1.5 rounded text-zinc-400 hover:text-white transition-colors cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-1.5 sm:gap-2">
              <button
                type="button"
                onClick={() => openAuthModal("register")}
                className="nav-click-fx hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold text-zinc-950 bg-gradient-to-b from-white to-zinc-300 hover:to-zinc-200 shadow-md transition-transform cursor-pointer font-['Manrope']"
              >
                <UserPlus className="w-3.5 h-3.5" />
                <span>Daftar</span>
              </button>

              <button
                type="button"
                onClick={() => openAuthModal("login")}
                className="nav-click-fx px-3 py-1.5 rounded-xl text-xs font-semibold text-white bg-white/[0.08] hover:bg-white/[0.15] border border-white/10 transition-transform cursor-pointer font-['Manrope']"
              >
                Masuk
              </button>
            </div>
          )}

          <button
            type="button"
            onClick={() => {
              if (user?.role === "owner" || user?.role === "admin") {
                onRouteChange("admin");
              } else {
                openStaffLogin();
              }
            }}
            title="Portal Owner & Admin"
            aria-label="Portal Owner dan Admin"
            className="nav-click-fx w-8 h-8 rounded-xl flex items-center justify-center bg-white/[0.05] hover:bg-white/[0.12] text-zinc-400 hover:text-white border border-white/10 transition-colors cursor-pointer"
          >
            <Lock className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Bottom Row: Organized & Separated 4-Section Navigation Bar */}
      <div className="border-t border-white/[0.06] bg-black/30">
        <nav
          aria-label="Navigasi Terstruktur"
          role="tablist"
          className="max-w-7xl mx-auto px-3 sm:px-6 py-2 flex items-center gap-2 sm:gap-3 overflow-x-auto scrollbar-none"
        >
          {/* 1. BERANDA */}
          <div className="flex items-center gap-1.5 px-2 py-1 rounded-xl bg-white/[0.03] border border-white/[0.08] shrink-0">
            <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-zinc-500 px-1">
              Beranda
            </span>
            {renderNavBtn(homeTab, 0)}
          </div>

          {/* 2. TOOL: Bypass & Editor */}
          <div className="flex items-center gap-1 px-2 py-1 rounded-xl bg-white/[0.03] border border-white/[0.08] shrink-0">
            <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-zinc-500 px-1.5">
              Tool
            </span>
            <span className="w-px h-4 bg-white/10 mr-0.5" aria-hidden="true" />
            {toolTabs.map((t, i) => renderNavBtn(t, 1 + i))}
          </div>

          {/* 3. COMMISSION: Gallery, Pricing, Portofolio */}
          <div className="flex items-center gap-1 px-2 py-1 rounded-xl bg-white/[0.03] border border-white/[0.08] shrink-0">
            <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-zinc-500 px-1.5">
              Commission
            </span>
            <span className="w-px h-4 bg-white/10 mr-0.5" aria-hidden="true" />
            {commissionTabs.map((t, i) => renderNavBtn(t, 3 + i))}
          </div>

          {/* 4. STATS */}
          <div className="flex items-center gap-1 px-2 py-1 rounded-xl bg-white/[0.03] border border-white/[0.08] shrink-0">
            {renderNavBtn(statsTab, 6)}
          </div>
        </nav>
      </div>

      {/* Scroll Progress Hairline (GPU transform scaleX only) */}
      <div
        aria-hidden="true"
        className="h-[2px] w-full bg-white/[0.03] overflow-hidden"
      >
        <div
          ref={progressBarRef}
          className="h-full w-full bg-gradient-to-r from-zinc-500 via-white to-emerald-400 origin-left will-change-transform"
          style={{ transform: "scaleX(0)" }}
        />
      </div>
    </header>
  );
};
