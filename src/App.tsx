import React, { Suspense, lazy, useEffect } from "react";
import { Footer, Header, PageHead } from "@/components/Layout";
import { OrderSection } from "@/components/OrderSection";
import { ToastProvider } from "@/components/Toast";
import { watchPointer } from "@/lib/motion";
import { Link, usePageMeta, usePath } from "@/lib/router";
import { Gallery } from "@/pages/Gallery";
import { Home } from "@/pages/Home";
import { Portfolio } from "@/pages/Portfolio";
import { Pricing } from "@/pages/Pricing";
import { ProjectPage } from "@/pages/ProjectPage";

const Admin = lazy(() => import("@/pages/Admin"));

const NotFound: React.FC = () => {
  usePageMeta("Halaman tidak ditemukan | Joverse Studio", "Halaman tidak ditemukan.", false);
  return (
    <>
      <PageHead title="Halaman tidak ditemukan">Alamatnya mungkin salah atau halamannya sudah dipindah.</PageHead>
      <div className="wrap pb-24">
        <Link href="/" className="btn btn-main">
          Ke beranda
        </Link>
      </div>
    </>
  );
};

const PAGES: Record<string, React.ComponentType> = {
  "/": Home,
  "/portofolio": Portfolio,
  "/galeri": Gallery,
  "/pricelist": Pricing,
  "/admin": Admin,
};

class ErrorBoundary extends React.Component<{ children: React.ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <div className="wrap py-32">
        <h1 className="h2">Halaman gagal dimuat</h1>
        <button type="button" className="btn btn-main mt-8" onClick={() => location.reload()}>
          Muat ulang
        </button>
      </div>
    );
  }
}

export const App: React.FC = () => {
  const path = usePath();
  const Page = PAGES[path] ?? NotFound;
  const project = path.match(/^\/portofolio\/([\w-]+)$/)?.[1];
  useEffect(watchPointer, []);
  return (
    <ErrorBoundary>
      <ToastProvider>
        <div className="flex min-h-screen flex-col pl-[var(--side)] transition-[padding] duration-300">
          <Header />
          <main id="konten" tabIndex={-1} className="flex-1 outline-none">
            <Suspense fallback={<p className="wrap py-32 text-mid">Memuat...</p>}>
              {project ? <ProjectPage id={project} /> : <Page />}
            </Suspense>
            {path !== "/admin" && <OrderSection />}
          </main>
          <Footer />
        </div>
      </ToastProvider>
    </ErrorBoundary>
  );
};
