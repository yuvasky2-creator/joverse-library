import React, { Suspense, lazy, useState, useEffect, useCallback } from "react";
import { AuthProvider } from "@/context/AuthContext";
import { DiscordAuthModal } from "@/components/auth/DiscordAuthModal";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { Home } from "@/pages/Home";
import { Bypass } from "@/pages/Bypass";
import { ManualEditor } from "@/pages/ManualEditor";
import { Gallery } from "@/pages/Gallery";
import { Pricing } from "@/pages/Pricing";
import { Portfolio } from "@/pages/Portfolio";
import { OwnerPortal } from "@/pages/OwnerPortal";
import { UsageStatsSection } from "@/components/analytics/UsageStatsSection";
import { Docs } from "@/pages/Docs";
import { About } from "@/pages/About";
import { ToastContainer, ToastMessage } from "@/components/ui/Toast";
import { GlobalStatsService } from "@/services/analytics/GlobalStatsService";

const AmbientBackground = lazy(() => import("@/components/ui/AmbientBackground"));

const ROUTE_TO_HASH: Record<string, string> = {
  home: "",
  bypass: "#bypass",
  editor: "#editor",
  gallery: "#gallery",
  stats: "#stats",
  pricing: "#pricing",
  portfolio: "#portofolio",
  admin: "#admin",
  about: "#about",
  docs: "#docs",
};

function resolveTargetRoute(): string {
  const hash = window.location.hash.replace(/^#/, "").toLowerCase();
  const path = window.location.pathname.replace(/^\//, "").toLowerCase();
  const target = hash || path;

  if (target === "admin" || target === "staff") return "admin";
  if (target === "pricing" || target === "price") return "pricing";
  if (target === "gallery") return "gallery";
  if (target === "portfolio" || target === "portofolio") return "portfolio";
  if (target === "editor") return "editor";
  if (target === "bypass") return "bypass";
  if (target === "stats" || target === "analytics") return "stats";
  if (target === "about") return "about";
  if (target === "docs") return "docs";
  return "home";
}

export const AppContent: React.FC = () => {
  const [currentRoute, setCurrentRoute] = useState<string>(() => resolveTargetRoute());

  const navigateTo = useCallback((rawRoute: string) => {
    const normalized = rawRoute === "analytics" ? "stats" : rawRoute;
    setCurrentRoute(normalized);

    const targetHash = ROUTE_TO_HASH[normalized] ?? "";
    if (window.location.hash !== targetHash) {
      if (targetHash) {
        window.history.replaceState(null, "", targetHash);
      } else {
        window.history.replaceState(null, "", window.location.pathname || "/");
      }
    }

    const prefersReduced = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    window.scrollTo({ top: 0, behavior: prefersReduced ? "auto" : "smooth" });
  }, []);

  // Hash & browser history deep-link synchronization
  useEffect(() => {
    const handleHashChange = () => {
      setCurrentRoute(resolveTargetRoute());
    };
    window.addEventListener("hashchange", handleHashChange);
    window.addEventListener("popstate", handleHashChange);
    return () => {
      window.removeEventListener("hashchange", handleHashChange);
      window.removeEventListener("popstate", handleHashChange);
    };
  }, []);

  // Global Real-Time Telemetry: session visit + active heartbeat every 25s (paused when hidden)
  useEffect(() => {
    GlobalStatsService.trackPageView();
    GlobalStatsService.sendHeartbeat();

    const hbTimer = setInterval(() => {
      if (!document.hidden) {
        GlobalStatsService.sendHeartbeat();
      }
    }, 25_000);

    const onVisibility = () => {
      if (!document.hidden) {
        GlobalStatsService.sendHeartbeat();
      }
    };
    document.addEventListener("visibilitychange", onVisibility);

    return () => {
      clearInterval(hbTimer);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, []);

  // Toast System - Max 3 stacked toasts
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const addToast = useCallback((type: "success" | "error" | "info", message: string) => {
    setToasts((prev) => {
      if (prev.length > 0 && prev[prev.length - 1].message === message) {
        return prev;
      }
      const id = Math.random().toString(36).substring(2, 9);
      const trimmed = prev.length >= 3 ? prev.slice(prev.length - 2) : prev;
      return [...trimmed, { id, type, message }];
    });

    setTimeout(() => {
      setToasts((prev) => (prev.length > 0 ? prev.slice(1) : []));
    }, 2800);
  }, []);

  const handleDismissToast = (id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  };

  const [bgReady, setBgReady] = useState(false);

  // Lazy-mount animated 3D background right after first paint so LCP is never delayed
  useEffect(() => {
    const timer = setTimeout(() => setBgReady(true), 120);
    return () => clearTimeout(timer);
  }, []);

  return (
    <div className="min-h-screen flex flex-col bg-[#09090b] text-white selection:bg-white/20 selection:text-white relative">
      {/* Static Ambient Radial Base + Lazy-Loaded 3D Living Background */}
      <div className="bgfx" aria-hidden="true" />
      {bgReady && (
        <Suspense fallback={null}>
          <AmbientBackground />
        </Suspense>
      )}

      {/* Main Navigation (6 Official Tabs) */}
      <Navbar
        currentRoute={currentRoute}
        onRouteChange={navigateTo}
      />

      {/* Active Page View with lightweight GPU section transition */}
      <main key={currentRoute} className="flex-1 w-full section-transition">
        {currentRoute === "home" && (
          <div className="space-y-12">
            <Home onRouteChange={navigateTo} />
            <div className="wrap max-w-6xl pb-16">
              <UsageStatsSection />
            </div>
          </div>
        )}

        {/* 1. Bypass Audio Transcoder */}
        {currentRoute === "bypass" && (
          <Bypass onNotify={(msg, type) => addToast(type || "info", msg)} />
        )}

        {/* 2. Manual Audio Editor (9-Band EQ) */}
        {currentRoute === "editor" && (
          <ManualEditor onNotify={(msg, type) => addToast(type || "info", msg)} />
        )}

        {/* 3. Showcase Gallery */}
        {currentRoute === "gallery" && (
          <Gallery onNotify={(msg, type) => addToast(type || "info", msg)} />
        )}

        {/* 4. Stats (Real-Time Analytics) */}
        {currentRoute === "stats" && (
          <div className="wrap py-10 max-w-6xl">
            <UsageStatsSection />
          </div>
        )}

        {/* 5. Pricing (Roblox Map Creation + QRIS) */}
        {currentRoute === "pricing" && (
          <Pricing onNotify={(msg, type) => addToast(type || "info", msg)} />
        )}

        {/* 6. Portofolio Roblox Map */}
        {currentRoute === "portfolio" && (
          <Portfolio onNotify={(msg, type) => addToast(type || "info", msg)} />
        )}

        {/* Staff Admin Portal */}
        {currentRoute === "admin" && (
          <OwnerPortal onNotify={(msg, type) => addToast(type || "info", msg)} />
        )}

        {/* Secondary Info Pages */}
        {currentRoute === "docs" && <Docs />}
        {currentRoute === "about" && <About />}
      </main>

      {/* Footer */}
      <Footer onRouteChange={navigateTo} />

      {/* Auth Modal */}
      <DiscordAuthModal />

      {/* Toast Notifications */}
      <ToastContainer toasts={toasts} onDismiss={handleDismissToast} />
    </div>
  );
};

interface ErrorBoundaryState {
  hasError: boolean;
  error?: Error;
}

class ErrorBoundary extends React.Component<{ children: React.ReactNode }, ErrorBoundaryState> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { hasError: true, error };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#09090b] text-white flex items-center justify-center p-6 text-center">
          <div className="max-w-md space-y-4">
            <h1 className="text-xl font-bold font-['Sora'] text-white">Terjadi Kendala Render UI</h1>
            <p className="text-xs text-zinc-400">
              {this.state.error?.message || "Kesalahan sistem tak terduga."}
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-4 py-2 rounded-xl bg-white text-zinc-950 font-bold text-xs cursor-pointer"
            >
              Muat Ulang Halaman
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

export function App() {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <AppContent />
      </AuthProvider>
    </ErrorBoundary>
  );
}

export default App;
