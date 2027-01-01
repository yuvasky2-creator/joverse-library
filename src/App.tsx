import React, { Suspense, lazy, useLayoutEffect } from "react";
import { Field } from "@/components/Field";
import { Footer, Nav } from "@/components/Nav";
import { PageHead } from "@/components/Text";
import { ToastProvider } from "@/components/Toast";
import { useSiteMotion } from "@/lib/motion";
import { usePrefs } from "@/lib/prefs";
import { Link, usePageMeta, usePath } from "@/lib/router";
import { About } from "@/pages/About";
import { Contact } from "@/pages/Contact";
import { Gallery, PostPage } from "@/pages/Gallery";
import { Home } from "@/pages/Home";
import { Portfolio, ProjectPage } from "@/pages/Portfolio";
import { Services } from "@/pages/Services";

const Admin = lazy(() => import("@/admin/Admin"));

const NotFound: React.FC = () => {
  usePageMeta("Halaman tidak ditemukan | Joverse Studio", "Halaman tidak ditemukan.", false);
  return (
    <>
      <PageHead title="Halaman tidak ditemukan">Alamatnya mungkin salah atau halamannya sudah dipindah.</PageHead>
      <div className="wrap pb-28">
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
  "/layanan": Services,
  "/tentang": About,
  "/kontak": Contact,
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

const Site: React.FC<{ path: string }> = ({ path }) => {
  const Page = PAGES[path] ?? NotFound;
  const [, kind, slug] = path.match(/^\/(portofolio|galeri)\/([\w-]+)$/) ?? [];
  useSiteMotion();
  const { motion, field } = usePrefs();
  // Menandai halaman publik untuk pengaturan ukuran di monitor lebar.
  useLayoutEffect(() => {
    const { classList } = document.documentElement;
    classList.add("site");
    return () => classList.remove("site");
  }, []);
  return (
    <>
      <a href="#konten" className="btn btn-main fixed left-4 top-4 z-50 -translate-y-24 focus:translate-y-0">
        Langsung ke isi
      </a>
      <div className="aura" aria-hidden="true">
        {motion && field && <Field />}
      </div>
      <Nav />
      <main id="konten" tabIndex={-1} className="min-h-[70svh] outline-none">
        {kind === "portofolio" ? <ProjectPage key={slug} slug={slug} /> : kind === "galeri" ? <PostPage key={slug} slug={slug} /> : <Page />}
      </main>
      <Footer />
    </>
  );
};

export const App: React.FC = () => {
  const path = usePath();
  const admin = path === "/admin" || path.startsWith("/admin/");
  return (
    <ErrorBoundary>
      <ToastProvider>
        {admin ? (
          <Suspense fallback={<p className="wrap py-32 text-mid">Memuat...</p>}>
            <Admin path={path} />
          </Suspense>
        ) : (
          <Site path={path} />
        )}
      </ToastProvider>
    </ErrorBoundary>
  );
};
