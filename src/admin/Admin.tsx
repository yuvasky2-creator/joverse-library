import React, { useCallback, useEffect, useState } from "react";
import { ExternalLink, FolderKanban, Images, LayoutDashboard, LogOut, Menu, MessageSquare, PanelsTopLeft, Plus, Tags, Trash2, X } from "lucide-react";
import type { AdminData, PublicReview, Settings } from "../../shared/content";
import { Stars } from "@/components/Reviews";
import { useToast } from "@/components/Toast";
import { ApiError, errorText, get, post, useData } from "@/lib/api";
import { Link, usePageMeta } from "@/lib/router";
import { Posts } from "./Posts";
import { Pricelist } from "./Pricelist";
import { Projects } from "./Projects";
import { AdminProvider, Confirm, Empty, Facts, Head, IconButton, Text, useAdmin } from "./ui";
import "./admin.css";

const NAV = [
  ["/admin", "Dasbor", LayoutDashboard],
  ["/admin/galeri", "Galeri", Images],
  ["/admin/portofolio", "Portofolio", FolderKanban],
  ["/admin/layanan", "Layanan dan harga", Tags],
  ["/admin/konten", "Konten website", PanelsTopLeft],
  ["/admin/ulasan", "Ulasan", MessageSquare],
] as const;

/* ---------- Masuk ---------- */

const Login: React.FC<{ onDone: (name: string) => void }> = ({ onDone }) => {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  return (
    <main className="grid min-h-[100dvh] place-items-center p-5">
      <form
        className="card w-full max-w-md p-6 sm:p-9"
        onSubmit={async (e) => {
          e.preventDefault();
          setBusy(true);
          setError("");
          try {
            const { user } = await post<{ user: { username: string } }>("/api/auth/owner?action=login", { username, password });
            onDone(user.username);
          } catch (err) {
            setError(errorText(err));
            setBusy(false);
          }
        }}
      >
        <img src="/logo-mark.webp" alt="" width={96} height={96} className="h-14 w-14 rounded" />
        <h1 className="mt-5 text-3xl">Panel Owner</h1>
        <p className="mt-2 text-mid">Khusus Owner Joverse Studio.</p>
        <div className="mt-7 grid gap-5">
          <label>
            <span className="label">Username</span>
            <input className="field" autoComplete="username" required value={username} onChange={(e) => setUsername(e.target.value)} />
          </label>
          <label>
            <span className="label">Password</span>
            <input className="field" type="password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} />
          </label>
          {error && (
            <p role="alert" className="font-semibold text-[#b02020]">
              {error}
            </p>
          )}
          <button type="submit" className="btn btn-main" disabled={busy}>
            {busy ? "Memeriksa..." : "Masuk"}
          </button>
          <Link href="/" className="link justify-center">
            Kembali ke website
          </Link>
        </div>
      </form>
    </main>
  );
};

/* ---------- Dasbor ---------- */

const LegacyImport: React.FC = () => {
  const { data, setData } = useAdmin();
  const notify = useToast();
  const [state, setState] = useState("");
  if (!data.legacy) return null;
  const run = async () => {
    setState("Memindahkan data lama...");
    try {
      let remaining = 1;
      while (remaining > 0) {
        const result = await post<{ data: AdminData; remaining: number }>("/api/admin", { action: "import_legacy" });
        setData(result.data);
        remaining = result.remaining;
        if (remaining > 0) setState(`Memindahkan data lama, ${remaining} album lagi...`);
      }
      notify("Data lama sudah dipindahkan.");
    } catch (err) {
      notify(errorText(err), true);
    } finally {
      setState("");
    }
  };
  return (
    <section className="card p-6">
      <h2 className="text-xl">Data dari website lama</h2>
      <p className="mt-2 text-mid">Pindahkan ulasan, harga, dan album foto yang dulu tersimpan di Discord. Aman dijalankan ulang; data lama tidak dihapus.</p>
      <button type="button" className="btn btn-line btn-sm mt-4" disabled={Boolean(state) || !data.storageReady} onClick={run}>
        {state || "Pindahkan data lama"}
      </button>
    </section>
  );
};

const PasswordForm: React.FC = () => {
  const notify = useToast();
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [error, setError] = useState("");
  return (
    <form
      className="card p-6"
      onSubmit={async (e) => {
        e.preventDefault();
        setError("");
        try {
          await post("/api/auth/owner?action=password", { current, next });
          setCurrent("");
          setNext("");
          notify("Password diganti. Perangkat lain sudah dikeluarkan.");
        } catch (err) {
          setError(errorText(err));
        }
      }}
    >
      <h2 className="text-xl">Ganti password</h2>
      <div className="mt-4 grid gap-4">
        <label>
          <span className="label">Password lama</span>
          <input className="field" type="password" autoComplete="current-password" required value={current} onChange={(e) => setCurrent(e.target.value)} />
        </label>
        <label>
          <span className="label">Password baru, minimal 10 karakter</span>
          <input className="field" type="password" autoComplete="new-password" required minLength={10} value={next} onChange={(e) => setNext(e.target.value)} />
        </label>
        {error && (
          <p role="alert" className="font-semibold text-[#b02020]">
            {error}
          </p>
        )}
        <button type="submit" className="btn btn-line btn-sm justify-self-start">
          Ganti password
        </button>
      </div>
    </form>
  );
};

const Dashboard: React.FC = () => {
  const { data } = useAdmin();
  const live = (list: { published: boolean }[]) => list.filter((x) => x.published).length;
  const stats: [string, number, string, string][] = [
    ["Postingan galeri", data.posts.length, `${live(data.posts)} tayang`, "/admin/galeri"],
    ["Project portofolio", data.projects.length, `${live(data.projects)} tayang`, "/admin/portofolio"],
    ["Layanan", data.services.length, `${data.services.filter((s) => s.active).length} aktif`, "/admin/layanan"],
    ["Foto tersimpan", data.uploads, "di Vercel Blob", "/admin/galeri"],
  ];
  return (
    <>
      <Head title="Dasbor" />
      {!data.storageReady && (
        <p className="mb-6 rounded bg-[#fff1d6] p-5 text-[#5c3b00]">
          <strong>Unggah foto belum aktif.</strong> Buat Blob store dengan akses public di Vercel, menu Storage, hubungkan ke project ini, lalu redeploy. Fitur lain sudah bisa dipakai.
        </p>
      )}
      <div className="card grid sm:grid-cols-2 xl:grid-cols-4">
        {stats.map(([label, value, note, href]) => (
          <Link key={label} href={href} className="border-line p-6 transition-colors hover:bg-text/[0.04] max-sm:border-b sm:border-r">
            <span className="block font-semibold">{label}</span>
            <span className="mt-1 block text-[2.6rem] font-bold leading-tight tabular-nums [font-stretch:115%]">{value}</span>
            <span className="text-mid">{note}</span>
          </Link>
        ))}
      </div>
      <div className="mt-6 grid items-start gap-6 xl:grid-cols-[1.5fr_1fr]">
        <section className="card p-6">
          <h2 className="text-xl">Aktivitas terbaru</h2>
          {data.activity.length === 0 ? (
            <p className="mt-3 text-mid">Belum ada perubahan. Semua yang kamu ubah di panel ini tercatat di sini.</p>
          ) : (
            <ul className="mt-3">
              {data.activity.map((a) => (
                <li key={a.id} className="flex flex-wrap justify-between gap-x-6 border-t border-line py-3 first:border-t-0">
                  <span className="min-w-0 break-words">{a.action}</span>
                  <time dateTime={a.at} className="text-mid">
                    {new Date(a.at).toLocaleString("id-ID", { dateStyle: "medium", timeStyle: "short" })}
                  </time>
                </li>
              ))}
            </ul>
          )}
        </section>
        <div className="grid gap-6">
          <section className="card p-6">
            <h2 className="text-xl">Aksi cepat</h2>
            <div className="mt-4 grid gap-2">
              {[
                ["/admin/galeri?baru=1", "Unggah karya ke galeri"],
                ["/admin/portofolio?baru=1", "Tambah project"],
                ["/admin/layanan?baru=1", "Tambah layanan"],
              ].map(([href, label], i) => (
                <Link key={href} href={href} className={`btn btn-sm !justify-start ${i === 0 ? "btn-main" : "btn-line"}`}>
                  <Plus className="h-5 w-5" aria-hidden="true" /> {label}
                </Link>
              ))}
            </div>
          </section>
          <LegacyImport />
          <PasswordForm />
        </div>
      </div>
    </>
  );
};

/* ---------- Konten website ---------- */

const Content: React.FC = () => {
  const { data, act } = useAdmin();
  const [form, setForm] = useState<Settings>(data.settings);
  const [busy, setBusy] = useState(false);
  const set = (part: Partial<Settings>) => setForm((now) => ({ ...now, ...part }));
  const dirty = JSON.stringify(form) !== JSON.stringify(data.settings);
  const featured = data.projects.filter((p) => p.featured && p.published);
  return (
    <>
      <Head title="Konten website" />
      <form
        className="grid max-w-4xl gap-6"
        onSubmit={async (e) => {
          e.preventDefault();
          setBusy(true);
          await act("save_settings", form, "Konten website diperbarui.");
          setBusy(false);
        }}
      >
        <section className="card grid gap-5 p-6">
          <h2 className="text-xl">Beranda</h2>
          <Text label="Judul besar" required max={90} value={form.heroTitle} onChange={(heroTitle) => set({ heroTitle })} />
          <Text label="Deskripsi" required rows={3} max={240} value={form.heroText} onChange={(heroText) => set({ heroText })} />
          <p>
            <strong>Project unggulan:</strong> {featured.length > 0 ? featured.map((p) => p.title).join(", ") : "belum dipilih, beranda memakai project teratas."}{" "}
            <Link href="/admin/portofolio" className="link">
              Atur di Portofolio
            </Link>
          </p>
        </section>
        <section className="card grid gap-5 p-6">
          <h2 className="text-xl">Tentang studio</h2>
          <Text label="Judul" required max={90} value={form.introTitle} onChange={(introTitle) => set({ introTitle })} />
          <Text label="Pengenalan studio" required rows={6} max={1500} value={form.introText} onChange={(introText) => set({ introText })} />
        </section>
        <section className="card grid gap-5 p-6">
          <h2 className="text-xl">Kontak dan footer</h2>
          <Text label="Link Discord" type="url" required max={300} value={form.discord} onChange={(discord) => set({ discord })} />
          <div className="grid gap-5 sm:grid-cols-2">
            <Text label="WhatsApp (opsional)" placeholder="0812..." max={20} value={form.whatsapp} onChange={(whatsapp) => set({ whatsapp })} />
            <Text label="Email (opsional)" type="email" max={120} value={form.email} onChange={(email) => set({ email })} />
          </div>
          <Facts label="Media sosial" names={["Nama, misalnya TikTok", "https://..."]} max={8} value={form.socials} onChange={(socials) => set({ socials })} />
          <Text label="Teks footer" max={200} value={form.footerText} onChange={(footerText) => set({ footerText })} />
        </section>
        <div className="sticky bottom-4 flex justify-end">
          <button type="submit" className="btn btn-main shadow-xl" disabled={!dirty || busy}>
            {busy ? "Menyimpan..." : dirty ? "Simpan perubahan" : "Sudah tersimpan"}
          </button>
        </div>
      </form>
    </>
  );
};

/* ---------- Ulasan ---------- */

const ReviewList: React.FC = () => {
  const { data, error, setData } = useData<{ reviews: PublicReview[] }>("/api/community");
  const notify = useToast();
  const [deleting, setDeleting] = useState<PublicReview | null>(null);
  return (
    <>
      <Head title="Ulasan" />
      {error && <p role="alert">{error}</p>}
      {data?.reviews.length === 0 && <Empty title="Belum ada ulasan" text="Ulasan pengunjung dari halaman Tentang muncul di sini." />}
      {data && data.reviews.length > 0 && (
        <ul className="card">
          {data.reviews.map((r) => (
            <li key={r.id} className="flex items-start justify-between gap-4 border-t border-line p-5 first:border-t-0">
              <div className="min-w-0">
                <Stars value={r.rating} />
                <p className="mt-2 break-words">{r.comment}</p>
                <p className="mt-1 text-mid">
                  {r.username}, {r.date}
                </p>
              </div>
              <IconButton label={`Hapus ulasan ${r.username}`} className="text-[#b02020]" onClick={() => setDeleting(r)}>
                <Trash2 className="h-5 w-5" />
              </IconButton>
            </li>
          ))}
        </ul>
      )}
      {deleting && (
        <Confirm
          title="Hapus ulasan?"
          text={`Ulasan dari ${deleting.username} dihapus permanen.`}
          yes="Hapus ulasan"
          onYes={async () => {
            try {
              setData(await post("/api/community", { action: "delete_review", id: deleting.id }));
              notify("Ulasan dihapus.");
            } catch (err) {
              notify(errorText(err), true);
            }
          }}
          onClose={() => setDeleting(null)}
        />
      )}
    </>
  );
};

/* ---------- Kerangka ---------- */

const PAGES: Record<string, React.ComponentType> = {
  "/admin": Dashboard,
  "/admin/galeri": Posts,
  "/admin/portofolio": Projects,
  "/admin/layanan": Pricelist,
  "/admin/konten": Content,
  "/admin/ulasan": ReviewList,
};

const Shell: React.FC<{ path: string; owner: string; onLogout: () => void }> = ({ path, owner, onLogout }) => {
  const [open, setOpen] = useState(false);
  const Page = PAGES[path] ?? Dashboard;
  const current = PAGES[path] ? path : "/admin";
  // Tombol pintas "?baru=1" cukup sekali pakai, supaya muat ulang tidak membuka formulir lagi.
  useEffect(() => {
    if (location.search) history.replaceState(null, "", location.pathname);
  }, [path]);
  return (
    <div className="lg:grid lg:min-h-screen lg:grid-cols-[16.5rem_1fr]">
      <aside className="side z-30 bg-ink text-[#f4f4f6] lg:sticky lg:top-0 lg:h-screen">
        <div className="flex h-full flex-col p-3 lg:p-4">
          <div className="flex items-center justify-between">
            <Link href="/admin" className="flex min-h-[2.75rem] items-center gap-3 px-1">
              <img src="/logo-mark.webp" alt="" width={96} height={96} className="h-10 w-10 rounded" />
              <span className="font-bold leading-tight [font-stretch:115%]">Panel Owner</span>
            </Link>
            <button type="button" className="grid h-11 w-11 place-items-center rounded-full hover:bg-white/10 lg:hidden" aria-expanded={open} aria-controls="menu-admin" aria-label={open ? "Tutup menu" : "Buka menu"} onClick={() => setOpen(!open)}>
              {open ? <X /> : <Menu />}
            </button>
          </div>
          <nav id="menu-admin" aria-label="Panel Owner" className={`${open ? "" : "hidden"} mt-3 lg:mt-7 lg:block`}>
            {NAV.map(([href, label, Icon]) => (
              <Link
                key={href}
                href={href}
                onClick={() => setOpen(false)}
                aria-current={href === current ? "page" : undefined}
                className="mb-1 flex min-h-[2.9rem] items-center gap-3 rounded-full px-4 font-semibold text-[#a6a7af] hover:bg-white/[0.07] hover:text-white aria-[current]:bg-[linear-gradient(#fff,#d2d3da)] aria-[current]:text-[#111114]"
              >
                <Icon className="h-5 w-5" aria-hidden="true" /> {label}
              </Link>
            ))}
          </nav>
        </div>
      </aside>
      <div className="min-w-0">
        <header className="flex min-h-[4rem] flex-wrap items-center justify-end gap-x-3 border-b border-line bg-white px-5 lg:px-9">
          <span className="mr-auto min-w-0 truncate text-mid">
            <span className="max-sm:hidden">Masuk sebagai </span><strong className="text-text">{owner}</strong>
          </span>
          <a href="/" target="_blank" rel="noopener" className="link">
            <ExternalLink className="h-4 w-4" aria-hidden="true" /> Lihat website
          </a>
          <button type="button" className="link !text-text" onClick={onLogout}>
            <LogOut className="h-4 w-4" aria-hidden="true" /> Keluar
          </button>
        </header>
        <main className="p-5 pb-24 lg:p-9">
          <Page key={current} />
        </main>
      </div>
    </div>
  );
};

const Admin: React.FC<{ path: string }> = ({ path }) => {
  usePageMeta("Panel Owner | Joverse Studio", "Pengelolaan konten Joverse Studio.", false);
  const notify = useToast();
  const [owner, setOwner] = useState<string | null | undefined>(undefined);
  const [data, setData] = useState<AdminData | null>(null);
  const [error, setError] = useState("");

  const signOut = useCallback(() => {
    setOwner(null);
    setData(null);
  }, []);
  useEffect(() => {
    get<{ user: { username: string } | null }>("/api/auth/owner").then(
      (r) => setOwner(r.user?.username ?? null),
      // Gangguan server bukan berarti sudah keluar, tetapi formulir masuk tetap bisa dicoba.
      () => setOwner(null)
    );
  }, []);
  const load = useCallback(() => {
    setError("");
    get<AdminData>("/api/admin").then(setData, (err) => (err instanceof ApiError && err.status === 401 ? signOut() : setError(errorText(err))));
  }, [signOut]);
  useEffect(() => {
    if (owner) load();
  }, [owner, load]);

  const logout = async () => {
    try {
      await post("/api/auth/owner?action=logout");
      signOut();
    } catch (err) {
      notify(errorText(err), true);
    }
  };

  return (
    <div className="admin min-h-screen">
      {owner === undefined ? (
        <p className="p-10 text-mid">Memeriksa sesi...</p>
      ) : !owner ? (
        <Login onDone={setOwner} />
      ) : !data ? (
        <div className="p-10">
          {error ? (
            <>
              <p role="alert" className="font-semibold">
                {error}
              </p>
              <button type="button" className="btn btn-line mt-4" onClick={load}>
                Coba lagi
              </button>
            </>
          ) : (
            <p className="text-mid">Memuat data...</p>
          )}
        </div>
      ) : (
        <AdminProvider data={data} setData={setData} onExpired={signOut}>
          <Shell path={path} owner={owner} onLogout={logout} />
        </AdminProvider>
      )}
    </div>
  );
};

export default Admin;
