import React, { useState } from "react";
import { Trash2 } from "lucide-react";
import { ALBUM_CATEGORIES, MAP_CATEGORIES } from "../../shared/content";
import type { PublicAlbum, PublicReview, Service, StudioMap } from "../../shared/content";
import { useAlbums } from "@/lib/photos";
import { LoadError } from "@/components/Layout";
import { Stars } from "@/components/Reviews";
import { useToast } from "@/components/Toast";
import { errorText, post, useData } from "@/lib/api";
import { compress } from "@/lib/image";
import { usePageMeta } from "@/lib/router";
import { useSite } from "@/lib/services";
import type { SiteContent } from "@/lib/services";

interface Staff {
  username: string;
  role: "owner" | "admin";
}

/** Jalankan aksi server dengan status sibuk dan pesan hasil. */
function useAction() {
  const notify = useToast();
  const [busy, setBusy] = useState(false);
  const run = async (action: () => Promise<void>, success: string) => {
    setBusy(true);
    try {
      await action();
      notify(success);
      return true;
    } catch (err) {
      notify(errorText(err), true);
      return false;
    } finally {
      setBusy(false);
    }
  };
  return { busy, run };
}

const Field: React.FC<React.InputHTMLAttributes<HTMLInputElement> & { label: string }> = ({ label, ...props }) => (
  <label className="block">
    <span className="label">{label}</span>
    <input className="field" {...props} />
  </label>
);

const Select: React.FC<React.SelectHTMLAttributes<HTMLSelectElement> & { label: string; options: readonly string[] }> = ({
  label,
  options,
  ...props
}) => (
  <label className="block">
    <span className="label">{label}</span>
    <select className="field" {...props}>
      {options.map((o) => (
        <option key={o}>{o}</option>
      ))}
    </select>
  </label>
);

const DeleteButton: React.FC<{ what: string; disabled: boolean; onConfirm: () => void }> = ({ what, disabled, onConfirm }) => (
  <button
    type="button"
    disabled={disabled}
    aria-label={`Hapus ${what}`}
    className="grid h-11 w-11 shrink-0 place-items-center rounded-[10px] text-mid hover:bg-red/15 hover:text-red disabled:opacity-50"
    onClick={() => window.confirm(`Hapus ${what}? Tindakan ini tidak bisa dibatalkan.`) && onConfirm()}
  >
    <Trash2 className="h-5 w-5" />
  </button>
);

const EMPTY_MAP = { link: "", title: "", category: MAP_CATEGORIES[0] as string, description: "", status: "published" };

const MapsTab: React.FC = () => {
  const { data, error, reload, setData } = useSite();
  const { busy, run } = useAction();
  const [form, setForm] = useState(EMPTY_MAP);
  const set = (key: keyof typeof form) => (e: { target: { value: string } }) => setForm({ ...form, [key]: e.target.value });

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    const { link, ...rest } = form;
    const placeId = link.match(/games\/(\d+)/)?.[1] ?? link.trim();
    const ok = await run(async () => {
      setData(await post<SiteContent>("/api/site", { action: "save_map", placeId, ...rest }));
    }, "Map tersimpan. Portofolio diperbarui dalam sekitar satu menit.");
    if (ok) setForm(EMPTY_MAP);
  };
  const edit = (m: StudioMap) => {
    setForm({ link: m.placeId, title: m.title, category: m.category, description: m.description, status: m.status });
    document.getElementById("form-map")?.scrollIntoView();
  };

  if (error && !data) return <LoadError message={error} onRetry={reload} />;
  return (
    <div className="grid gap-12 lg:grid-cols-2">
      <form id="form-map" onSubmit={save} className="space-y-5 lg:order-last">
        <h2 className="text-xl">Tambah atau ubah map</h2>
        <Field label="Link game atau Place ID Roblox" value={form.link} onChange={set("link")} required placeholder="https://www.roblox.com/games/..." />
        <Field label="Judul" value={form.title} onChange={set("title")} maxLength={100} required />
        <Select label="Kategori" options={MAP_CATEGORIES} value={form.category} onChange={set("category")} />
        <label className="block">
          <span className="label">Deskripsi</span>
          <textarea className="field" rows={4} maxLength={400} value={form.description} onChange={set("description")} />
        </label>
        <label className="block">
          <span className="label">Status</span>
          <select className="field" value={form.status} onChange={set("status")}>
            <option value="published">Sudah rilis</option>
            <option value="private">Masih dalam pengembangan</option>
          </select>
        </label>
        <button type="submit" className="btn btn-main" disabled={busy}>
          {busy ? "Menyimpan..." : "Simpan map"}
        </button>
      </form>
      <ul className="border-t border-line">
        {data?.maps.map((m) => (
          <li key={m.id} className="flex items-center gap-3 border-b border-line py-3">
            <div className="min-w-0 flex-1">
              <p className="font-semibold">{m.title}</p>
              <p className="text-sm text-mid">
                {m.category}
                {m.status === "private" && ", dalam pengembangan"}
              </p>
            </div>
            <button type="button" className="link text-sm" onClick={() => edit(m)}>
              Ubah
            </button>
            <DeleteButton
              what={`map ${m.title}`}
              disabled={busy}
              onConfirm={() =>
                run(async () => {
                  setData(await post<SiteContent>("/api/site", { action: "delete_map", placeId: m.placeId }));
                }, "Map dihapus dari portofolio.")
              }
            />
          </li>
        ))}
      </ul>
    </div>
  );
};

const PriceForm: React.FC<{ service: Service; onSaved: (site: SiteContent) => void }> = ({ service, onSaved }) => {
  const { busy, run } = useAction();
  const [price, setPrice] = useState({
    fullRange: service.fullRange,
    freeAssetTier: service.freeAssetTier ?? "",
    premiumAssetTier: service.premiumAssetTier ?? "",
  });
  const set = (key: keyof typeof price) => (e: { target: { value: string } }) => setPrice({ ...price, [key]: e.target.value });
  return (
    <form
      className="grid items-end gap-4 border-t border-line py-6 md:grid-cols-[10rem_1fr_1fr_1fr_auto]"
      onSubmit={(e) => {
        e.preventDefault();
        run(async () => {
          onSaved(await post<SiteContent>("/api/site", { action: "save_price", serviceId: service.id, ...price }));
        }, `Harga ${service.title} tersimpan.`);
      }}
    >
      <h2 className="text-lg md:pb-3">{service.title}</h2>
      <Field label="Rentang harga" value={price.fullRange} onChange={set("fullRange")} required maxLength={60} />
      {service.freeAssetTier ? <Field label="Free asset" value={price.freeAssetTier} onChange={set("freeAssetTier")} required maxLength={60} /> : <span className="hidden md:block" />}
      {service.premiumAssetTier ? <Field label="Premium custom" value={price.premiumAssetTier} onChange={set("premiumAssetTier")} required maxLength={60} /> : <span className="hidden md:block" />}
      <button type="submit" className="btn btn-line" disabled={busy}>
        {busy ? "Menyimpan..." : "Simpan"}
      </button>
    </form>
  );
};

const PricesTab: React.FC = () => {
  const { data, error, reload, setData } = useSite();
  if (error && !data) return <LoadError message={error} onRetry={reload} />;
  return (
    <>
      <p className="mb-6 text-mid">Tulis dengan format "Rp1.000.000 – Rp5.000.000" supaya grafik harga ikut menyesuaikan.</p>
      {data?.services.map((s) => (
        <PriceForm key={s.id} service={s} onSaved={setData} />
      ))}
    </>
  );
};

const GalleryTab: React.FC = () => {
  const { data, error, reload, setData } = useAlbums();
  const { busy, run } = useAction();
  const notify = useToast();
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState<string>(ALBUM_CATEGORIES[0]);
  const [description, setDescription] = useState("");
  const [files, setFiles] = useState<File[]>([]);
  const albums = data?.albums ?? [];

  const pick = (e: React.ChangeEvent<HTMLInputElement>) => {
    const picked = Array.from(e.target.files ?? []);
    if (picked.length > 20) notify("Maksimal 20 foto. Hanya 20 foto pertama yang dipakai.", true);
    setFiles(picked.slice(0, 20));
  };

  const submit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    const ok = await run(async () => {
      const images: { url: string; caption: string }[] = [];
      for (const file of files) {
        images.push({
          url: await compress(file, files.length),
          caption: file.name.replace(/\.[^.]+$/, "").replace(/[_-]+/g, " ").trim(),
        });
      }
      const { album } = await post<{ album: PublicAlbum }>("/api/gallery", { action: "create_album", title, category, description, images });
      setData({ albums: [album, ...albums] });
    }, "Album sudah tampil di galeri.");
    if (ok) {
      form.reset();
      setTitle("");
      setDescription("");
      setFiles([]);
    }
  };

  if (error && !data) return <LoadError message={error} onRetry={reload} />;
  return (
    <div className="grid gap-12 lg:grid-cols-2">
      <form onSubmit={submit} className="space-y-5 lg:order-last">
        <h2 className="text-xl">Album baru</h2>
        <Field label="Judul" value={title} onChange={(e) => setTitle(e.target.value)} maxLength={120} required />
        <Select label="Kategori" options={ALBUM_CATEGORIES} value={category} onChange={(e) => setCategory(e.target.value)} />
        <label className="block">
          <span className="label">Deskripsi</span>
          <textarea className="field" rows={3} maxLength={800} value={description} onChange={(e) => setDescription(e.target.value)} />
        </label>
        <Field label="Foto (1 sampai 20, nama file jadi keterangan)" type="file" accept="image/jpeg,image/png,image/webp" multiple required onChange={pick} />
        <button type="submit" className="btn btn-main" disabled={busy || files.length === 0}>
          {busy ? "Mengunggah..." : files.length ? `Unggah ${files.length} foto` : "Unggah album"}
        </button>
      </form>
      {data && albums.length === 0 ? (
        <p className="text-mid">Belum ada album.</p>
      ) : (
        <ul className="border-t border-line">
          {albums.map((a) => (
            <li key={a.id} className="flex items-center gap-4 border-b border-line py-3">
              <img src={a.images[0]?.url} alt="" className="h-14 w-20 rounded-[10px] bg-raised object-cover" />
              <div className="min-w-0 flex-1">
                <p className="font-semibold">{a.title}</p>
                <p className="text-sm text-mid">
                  {a.category}, {a.images.length} foto
                </p>
              </div>
              <DeleteButton
                what={`album ${a.title}`}
                disabled={busy}
                onConfirm={() =>
                  run(async () => {
                    await post("/api/gallery", { action: "delete_album", albumId: a.id });
                    setData({ albums: albums.filter((x) => x.id !== a.id) });
                  }, "Album dihapus.")
                }
              />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};

const ReviewsTab: React.FC = () => {
  const { data, error, reload, setData } = useData<{ reviews: PublicReview[] }>("/api/community");
  const { busy, run } = useAction();
  if (error && !data) return <LoadError message={error} onRetry={reload} />;
  if (data?.reviews.length === 0) return <p className="text-mid">Belum ada ulasan.</p>;
  return (
    <ul className="border-t border-line">
      {data?.reviews.map((r) => (
        <li key={r.id} className="flex items-start gap-4 border-b border-line py-4">
          <div className="min-w-0 flex-1">
            <Stars value={r.rating} />
            <p className="mt-2 break-words">{r.comment}</p>
            <p className="mt-1 text-sm text-mid">
              {r.username}, {r.date}
            </p>
          </div>
          <DeleteButton
            what={`ulasan ${r.username}`}
            disabled={busy}
            onConfirm={() =>
              run(async () => {
                setData(await post<{ reviews: PublicReview[] }>("/api/community", { action: "delete_review", id: r.id }));
              }, "Ulasan dihapus.")
            }
          />
        </li>
      ))}
    </ul>
  );
};

const Login: React.FC<{ onLogin: (staff: Staff) => void }> = ({ onLogin }) => {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      onLogin((await post<{ user: Staff }>("/api/auth/staff?action=login", { username, password })).user);
    } catch (err) {
      setError(errorText(err));
      setBusy(false);
    }
  };
  return (
    <form onSubmit={submit} className="panel mx-auto mb-24 mt-28 w-[calc(100%-2rem)] max-w-md space-y-5 p-6 sm:p-8 lg:mt-20">
      <h1 className="h2">Portal staf</h1>
      <Field label="Username" autoComplete="username" value={username} onChange={(e) => setUsername(e.target.value)} required />
      <Field label="Password" type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} required />
      {error && (
        <p role="alert" className="font-semibold text-red">
          {error}
        </p>
      )}
      <button type="submit" className="btn btn-main w-full" disabled={busy}>
        {busy ? "Memeriksa..." : "Masuk"}
      </button>
    </form>
  );
};

const TABS = { Portofolio: MapsTab, Pricelist: PricesTab, Galeri: GalleryTab, Ulasan: ReviewsTab };

const Admin: React.FC = () => {
  usePageMeta("Portal staf | Joverse Studio", "Khusus staf Joverse Studio.", false);
  const { data, error, reload, setData } = useData<{ user: Staff | null }>("/api/auth/staff");
  const [tab, setTab] = useState<keyof typeof TABS>("Portofolio");
  const { busy, run } = useAction();

  if (error && !data) {
    return (
      <div className="wrap py-32">
        <LoadError message={error} onRetry={reload} />
      </div>
    );
  }
  if (!data) return <p className="wrap py-32 text-mid">Memuat...</p>;
  if (!data.user) return <Login onLogin={(user) => setData({ user })} />;

  const Tab = TABS[tab];
  return (
    <div className="wrap pb-24 pt-28 lg:pt-14">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="h2">Portal staf</h1>
          <p className="mt-1 text-mid">
            {data.user.username} ({data.user.role === "owner" ? "Owner" : "Admin"})
          </p>
        </div>
        <button
          type="button"
          className="btn btn-line"
          disabled={busy}
          onClick={() =>
            run(async () => {
              await post("/api/auth/staff?action=logout");
              setData({ user: null });
            }, "Kamu sudah keluar.")
          }
        >
          Keluar
        </button>
      </div>
      <div role="group" aria-label="Bagian" className="panel my-8 flex w-fit flex-wrap gap-1 p-1.5">
        {(Object.keys(TABS) as (keyof typeof TABS)[]).map((name) => (
          <button key={name} type="button" className="chip" aria-pressed={tab === name} onClick={() => setTab(name)}>
            {name}
          </button>
        ))}
      </div>
      <Tab />
    </div>
  );
};

export default Admin;
