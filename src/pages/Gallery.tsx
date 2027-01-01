import React, { useEffect, useState } from "react";
import { Heart } from "lucide-react";
import { GALLERY_CATEGORIES } from "../../shared/content";
import type { GalleryCard, GalleryPost } from "../../shared/content";
import { GalleryEmpty, GalleryWall } from "@/components/GalleryWall";
import { PhotoStory } from "@/components/Photos";
import { Picture } from "@/components/Project";
import { Slider } from "@/components/Slider";
import { LoadError, PageHead, SplitText } from "@/components/Text";
import { useToast } from "@/components/Toast";
import { errorText, get, post, useData } from "@/lib/api";
import { useProjects } from "@/lib/data";
import type { GalleryPage } from "@/lib/data";
import { galleryLabel } from "@/lib/format";
import { transition } from "@/lib/motion";
import { Link, usePageMeta } from "@/lib/router";

export const Gallery: React.FC = () => {
  usePageMeta("Galeri Karya | Joverse Studio", "Galeri foto map, environment, model 3D, dan aset game karya Joverse Studio.");
  const [category, setCategory] = useState("");
  const url = `/api/gallery?category=${encodeURIComponent(category)}`;
  const { data, error, reload } = useData<GalleryPage>(url);
  const projects = useProjects().data?.projects ?? [];
  const [extra, setExtra] = useState<{ posts: GalleryCard[]; page: number; more: boolean } | null>(null);
  const [busy, setBusy] = useState(false);
  const notify = useToast();
  useEffect(() => setExtra(null), [url]);

  const loadMore = async () => {
    setBusy(true);
    const page = (extra?.page ?? 0) + 1;
    try {
      const next = await get<GalleryPage>(`${url}&page=${page}`);
      setExtra({ posts: [...(extra?.posts ?? []), ...next.posts], page, more: next.more });
    } catch (err) {
      notify(errorText(err), true);
    } finally {
      setBusy(false);
    }
  };

  // Postingan baru bisa menggeser halaman, jadi yang dobel dibuang.
  const posts = [...(data?.posts ?? []), ...(extra?.posts ?? [])].filter((p, i, all) => all.findIndex((x) => x.slug === p.slug) === i);

  return (
    <>
      <PageHead title="Galeri">Foto karya studio: map, lingkungan, model 3D, dan aset. Buka satu karya untuk melihat semua fotonya.</PageHead>
      <div className="wrap pb-14 lg:pb-20">
        <h2 className="sr-only">Daftar karya</h2>
        <div role="group" aria-label="Saring kategori" className="slide-box mb-6 flex flex-wrap gap-2.5">
            <Slider value={category} />
          {["", ...GALLERY_CATEGORIES].map((c) => (
            <button key={c} type="button" className="chip" aria-pressed={category === c} onClick={() => transition(() => setCategory(c), "filter")}>
              
              {c ? galleryLabel(c) : "Semua"}
            </button>
          ))}
        </div>
        {error && !data ? (
          <LoadError message={error} onRetry={reload} />
        ) : !data ? (
          <div className="grid gap-6 sm:grid-cols-2">
            <div className="skeleton h-80" />
            <div className="skeleton h-80" />
          </div>
        ) : posts.length === 0 ? (
          <GalleryEmpty projects={projects} filtered={data.categories.length > 0} />
        ) : (
          <GalleryWall posts={posts} />
        )}
        {(extra ? extra.more : data?.more) && (
          <div className="mt-16 text-center">
            <button type="button" className="btn btn-line" disabled={busy} onClick={loadMore}>
              {busy ? "Memuat..." : "Muat karya lainnya"}
            </button>
          </div>
        )}
      </div>
    </>
  );
};

export const PostPage: React.FC<{ slug: string }> = ({ slug }) => {
  const preview = new URLSearchParams(location.search).get("pratinjau") === "1";
  const { data, error, reload, setData } = useData<{ post: GalleryPost }>(`/api/gallery?slug=${slug}${preview ? "&preview=1" : ""}`);
  const notify = useToast();
  const p = data?.post;
  usePageMeta(`${p?.title ?? "Karya"} | Galeri Joverse Studio`, p?.description || "Karya Joverse Studio.", Boolean(p) && !preview);

  if (!p) {
    return (
      <div className="wrap min-h-[70svh] pb-14 lg:pb-20 pt-28">
        {error ? (
          <>
            <h1 className="h1 mb-10">Karya tidak ditemukan</h1>
            <LoadError message={error} onRetry={reload} />
            <Link href="/galeri" className="link mt-6">
              Kembali ke galeri
            </Link>
          </>
        ) : (
          <div className="skeleton h-[60svh]" />
        )}
      </div>
    );
  }

  const like = async () => {
    try {
      const result = await post<{ likes: number; liked: boolean }>("/api/gallery", { action: "like", slug });
      setData({ post: { ...p, ...result } });
    } catch (err) {
      notify(errorText(err), true);
    }
  };
  // Sampul tampil besar di atas; sisanya mengalir di bawahnya.
  const rest = p.photos.filter((x) => x.id !== p.cover.id);
  const coverCaption = p.photos.find((x) => x.id === p.cover.id)?.caption;

  return (
    <article className="pb-14 lg:pb-20">
      <div className="wrap pb-6 pt-28 lg:pt-32">
        {preview && !p.published && <p className="mb-4 inline-block rounded bg-amber px-3 py-1 font-semibold text-ink">Pratinjau draf</p>}
        <h1 className="h1 max-w-[12em] break-words">
          <SplitText>{p.title}</SplitText>
        </h1>
        <div className="mt-5 flex flex-wrap items-center gap-x-6 gap-y-3 text-mid">
          <span>{galleryLabel(p.category)}</span>
          <span>{p.date}</span>
          <span>{p.count} foto</span>
          {p.published && (
            <button type="button" className="btn btn-line btn-sm" aria-pressed={p.liked} onClick={like}>
              <Heart className={`h-5 w-5 ${p.liked ? "fill-current" : ""}`} aria-hidden="true" />
              {p.liked ? "Disukai" : "Suka"}
              {p.likes > 0 && <span className="tabular-nums">{p.likes}</span>}
            </button>
          )}
        </div>
      </div>

      <figure className="wrap">
        <div className="[&_img]:mx-auto [&_img]:h-auto [&_img]:max-h-[88svh] [&_img]:w-auto [&_img]:max-w-full [&_img]:rounded">
          <Picture photo={p.cover} alt={coverCaption || p.title} sizes="92vw" eager cover />
        </div>
        {coverCaption && <figcaption className="mt-3 text-mid">{coverCaption}</figcaption>}
      </figure>

      {(p.description || p.facts.length > 0 || p.tags.length > 0) && (
        <div className="wrap grid gap-x-16 gap-y-10 py-10 lg:grid-cols-[1.5fr_1fr] lg:py-14">
          <div>
            <p className="lead max-w-[58ch] whitespace-pre-line">{p.description}</p>
            {p.tags.length > 0 && (
              <ul className="mt-6 flex flex-wrap gap-2" aria-label="Tag">
                {p.tags.map((t) => (
                  <li key={t} className="rounded-full border border-line px-3 py-1 text-[0.95rem] text-mid">
                    {t}
                  </li>
                ))}
              </ul>
            )}
          </div>
          {p.facts.length > 0 && (
            <dl className="panel self-start px-5 py-2">
              {p.facts.map((f) => (
                <div key={f.label} className="flex justify-between gap-6 border-t border-line py-3.5 first:border-t-0">
                  <dt className="text-mid">{f.label}</dt>
                  <dd className="text-right font-semibold">{f.value}</dd>
                </div>
              ))}
            </dl>
          )}
        </div>
      )}

      {rest.length > 0 && (
        <section className="wrap mt-6" aria-label="Foto lainnya">
          <PhotoStory photos={rest} title={p.title} />
        </section>
      )}
      <div className="wrap mt-16">
        <Link href="/galeri" className="link">
          Kembali ke galeri
        </Link>
      </div>
    </article>
  );
};
