import React, { useEffect, useSyncExternalStore } from "react";
import { SITE_URL } from "../../shared/content";
import { transition } from "./motion";

/** Link dari versi website sebelumnya diarahkan ke halaman yang sekarang. */
const OLD_HASHES: Record<string, string> = {
  "#pricing": "/layanan",
  "#gallery": "/galeri",
  "#portofolio": "/portofolio",
  "#admin": "/admin",
  "#about": "/tentang",
  "#docs": "/",
  "#order": "/kontak",
};
const OLD_PATHS: Record<string, string> = {
  "/pricing": "/layanan",
  "/pricelist": "/layanan",
  "/services": "/layanan",
  "/gallery": "/galeri",
  "/portfolio": "/portofolio",
  "/about": "/tentang",
  "/contact": "/kontak",
};

const listeners = new Set<() => void>();
const emit = () => listeners.forEach((fn) => fn());
window.addEventListener("popstate", emit);

function redirectOldLinks() {
  const path = location.pathname.replace(/\/$/, "").toLowerCase();
  if (path === "" && OLD_HASHES[location.hash]) return history.replaceState(null, "", OLD_HASHES[location.hash]);
  if (OLD_PATHS[path]) return history.replaceState(null, "", OLD_PATHS[path] + location.hash);
  if (path.startsWith("/portofolio/pf-")) history.replaceState(null, "", path.replace("/pf-", "/"));
}
redirectOldLinks();
window.addEventListener("hashchange", () => {
  redirectOldLinks();
  emit();
});

export function usePath(): string {
  return useSyncExternalStore(
    (fn) => {
      listeners.add(fn);
      return () => listeners.delete(fn);
    },
    () => location.pathname.replace(/\/$/, "").toLowerCase() || "/"
  );
}

/** Urutan menu, supaya sapuan halaman bergerak searah dengan tab yang dipilih. */
const ORDER = ["", "portofolio", "galeri", "layanan", "tentang", "kontak"];
const place = (path: string) => {
  const [, first = "", second] = path.split("/");
  return ORDER.indexOf(first) + (second ? 0.5 : 0);
};

export function navigate(to: string) {
  const back = place(to.split(/[#?]/)[0]) < place(location.pathname);
  const id = to.split("#")[1];
  const samePage = to.split(/[#?]/)[0] === location.pathname;
  history.pushState(null, "", to);
  if (samePage) {
    if (id) document.getElementById(id)?.scrollIntoView();
    else window.scrollTo({ top: 0 });
    return;
  }
  transition(() => {
    emit();
    if (!id) window.scrollTo({ top: 0, behavior: "instant" });
  }, "page", back);
  // Tunggu halaman tujuan dirender sebelum menggulir ke bagiannya.
  if (id) setTimeout(() => document.getElementById(id)?.scrollIntoView({ behavior: "instant" }), 80);
}

/** morph: gambar di dalam link membesar menjadi gambar sampul halaman tujuan. */
export const Link: React.FC<React.AnchorHTMLAttributes<HTMLAnchorElement> & { href: string; morph?: boolean }> = ({
  onClick,
  morph,
  ...props
}) => (
  <a
    {...props}
    onClick={(e) => {
      onClick?.(e);
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      e.preventDefault();
      if (morph) e.currentTarget.querySelector("img")?.style.setProperty("view-transition-name", "cover");
      navigate(props.href);
    }}
  />
);

export function usePageMeta(title: string, description: string, index = true) {
  useEffect(() => {
    document.title = title;
    document.querySelector('meta[name="description"]')?.setAttribute("content", description);

    let canonical = document.querySelector<HTMLLinkElement>('link[rel="canonical"]');
    if (!canonical) {
      canonical = document.createElement("link");
      canonical.rel = "canonical";
      document.head.append(canonical);
    }
    canonical.href = SITE_URL + (location.pathname.replace(/\/$/, "") || "/");

    if (index) return;
    const robots = document.createElement("meta");
    robots.name = "robots";
    robots.content = "noindex";
    document.head.append(robots);
    return () => robots.remove();
  }, [title, description, index]);
}
