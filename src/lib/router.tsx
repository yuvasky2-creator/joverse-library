import React, { useEffect, useSyncExternalStore } from "react";
import { SITE } from "../../shared/content";
import { transition } from "./motion";

/** Link lama memakai hash (#pricing). Arahkan ke halaman baru. */
const OLD_HASHES: Record<string, string> = {
  "#pricing": "/pricelist",
  "#gallery": "/galeri",
  "#portofolio": "/portofolio",
  "#admin": "/admin",
  "#bypass": "/",
  "#editor": "/",
  "#about": "/",
  "#docs": "/",
};
const OLD_PATHS: Record<string, string> = {
  "/pricing": "/pricelist",
  "/gallery": "/galeri",
  "/portfolio": "/portofolio",
};

const listeners = new Set<() => void>();
const emit = () => listeners.forEach((fn) => fn());
window.addEventListener("popstate", emit);

function redirectOldLinks() {
  const target =
    OLD_HASHES[location.hash] ?? OLD_PATHS[location.pathname.replace(/\/$/, "").toLowerCase()];
  if (target) history.replaceState(null, "", target);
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

export function navigate(to: string) {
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
  });
  // Tunggu halaman tujuan dirender sebelum menggulir ke bagiannya.
  if (id) setTimeout(() => document.getElementById(id)?.scrollIntoView({ behavior: "instant" }), 80);
}

export const Link: React.FC<React.AnchorHTMLAttributes<HTMLAnchorElement> & { href: string }> = ({
  onClick,
  ...props
}) => (
  <a
    {...props}
    onClick={(e) => {
      onClick?.(e);
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      e.preventDefault();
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
    canonical.href = SITE.url + (location.pathname.replace(/\/$/, "") || "/");

    if (index) return;
    const robots = document.createElement("meta");
    robots.name = "robots";
    robots.content = "noindex";
    document.head.append(robots);
    return () => robots.remove();
  }, [title, description, index]);
}
