import React, { useState } from "react";
import { ImagePlus, Pencil, Plus, Trash2 } from "lucide-react";
import type { AdminCategory, AdminService, ServicePackage } from "../../shared/content";
import { errorText } from "@/lib/api";
import { priceText, rupiah } from "@/lib/format";
import { PHOTO_TYPES, rejectReason, uploadPhoto } from "@/lib/image";
import { useToast } from "@/components/Toast";
import { Badge, Confirm, Empty, FormModal, Head, IconButton, move, MoveButtons, Select, Switch, Text, useAdmin } from "./ui";

/** Isian harga: yang diketik angka, yang tampil sudah memakai titik ribuan. */
const Money: React.FC<{ label: string; value: number; onChange: (value: number) => void }> = ({ label, value, onChange }) => (
  <label className="block">
    <span className="label">{label}</span>
    <input
      className="field tabular-nums"
      inputMode="numeric"
      placeholder="Rp0"
      value={value ? rupiah(value) : ""}
      onChange={(e) => onChange(Math.min(10_000_000_000, Number(e.target.value.replace(/\D/g, ""))))}
    />
  </label>
);

type Form = Omit<AdminService, "features" | "category"> & { features: string };

const ServiceForm: React.FC<{ service: AdminService | null; onClose: () => void }> = ({ service, onClose }) => {
  const { data, act } = useAdmin();
  const notify = useToast();
  const [initial] = useState<Form>(() =>
    service
      ? { ...service, features: service.features.join("\n") }
      : {
          id: "",
          title: "",
          categoryId: data.categories[0]?.id ?? 0,
          description: "",
          priceKind: "range",
          priceMin: 0,
          priceMax: 0,
          packages: [],
          features: "",
          delivery: "",
          note: "",
          label: "",
          featured: false,
          active: true,
          thumbnail: null,
        }
  );
  const [form, setForm] = useState(initial);
  const [uploading, setUploading] = useState(false);
  const set = (part: Partial<Form>) => setForm((now) => ({ ...now, ...part }));
  const setPack = (i: number, part: Partial<ServicePackage>) => set({ packages: form.packages.map((p, j) => (j === i ? { ...p, ...part } : p)) });

  const pickThumbnail = async (file: File) => {
    const reason = rejectReason(file);
    if (reason) return notify(reason, true);
    setUploading(true);
    try {
      set({ thumbnail: await uploadPhoto(file) });
    } catch (err) {
      notify(errorText(err), true);
    } finally {
      setUploading(false);
    }
  };
  const save = () =>
    act("save_service", { ...form, features: form.features.split("\n"), thumbnailId: form.thumbnail?.id ?? "" }, form.active ? "Layanan tersimpan. Harga di website ikut berubah." : "Layanan tersimpan dan tidak ditampilkan.");

  return (
    <FormModal title={service ? "Edit layanan" : "Layanan baru"} initial={initial} value={form} busy={uploading ? "Tunggu unggahan selesai" : ""} onSave={save} onClose={onClose}>
      <div className="grid gap-6 sm:grid-cols-2">
        <Text label="Nama layanan" required max={80} value={form.title} onChange={(title) => set({ title })} />
        <Select label="Kategori" value={String(form.categoryId)} onChange={(v) => set({ categoryId: Number(v) })} options={data.categories.map((c) => [String(c.id), c.name])} />
      </div>
      <Text label="Deskripsi" rows={3} max={600} value={form.description} onChange={(description) => set({ description })} />
      <div className="grid gap-6 sm:grid-cols-3">
        <Select
          label="Jenis harga"
          value={form.priceKind}
          onChange={(v) => set({ priceKind: v as Form["priceKind"] })}
          options={[
            ["range", "Rentang (mulai sampai)"],
            ["fixed", "Harga tetap"],
            ["custom", "Sesuai brief"],
          ]}
        />
        {form.priceKind !== "custom" && <Money label={form.priceKind === "fixed" ? "Harga" : "Harga mulai"} value={form.priceMin} onChange={(priceMin) => set({ priceMin })} />}
        {form.priceKind === "range" && <Money label="Harga sampai" value={form.priceMax} onChange={(priceMax) => set({ priceMax })} />}
      </div>
      <fieldset>
        <legend className="label">Paket (opsional)</legend>
        <div className="grid gap-3">
          {form.packages.map((p, i) => (
            <div key={i} className="grid gap-3 rounded border border-line p-4 sm:grid-cols-[1.2fr_1fr_1fr_auto] sm:items-end">
              <Text label="Nama paket" required max={60} value={p.name} onChange={(name) => setPack(i, { name })} />
              <Money label="Mulai" value={p.min} onChange={(min) => setPack(i, { min })} />
              <Money label="Sampai" value={p.max} onChange={(max) => setPack(i, { max })} />
              <IconButton label={`Hapus paket ${i + 1}`} className="mb-0.5 text-[#b02020]" onClick={() => set({ packages: form.packages.filter((_, j) => j !== i) })}>
                <Trash2 className="h-5 w-5" />
              </IconButton>
              <div className="sm:col-span-4">
                <Text label="Keterangan paket" max={200} value={p.note} onChange={(note) => setPack(i, { note })} />
              </div>
            </div>
          ))}
        </div>
        {form.packages.length < 8 && (
          <button type="button" className="btn btn-line btn-sm mt-2" onClick={() => set({ packages: [...form.packages, { name: "", min: 0, max: 0, note: "" }] })}>
            <Plus className="h-4 w-4" aria-hidden="true" /> Tambah paket
          </button>
        )}
      </fieldset>
      <Text label="Yang didapat" hint="Satu baris satu poin." rows={5} max={2000} value={form.features} onChange={(features) => set({ features })} />
      <div className="grid gap-6 sm:grid-cols-2">
        <Text label="Lama pengerjaan (opsional)" placeholder="Contoh: 7 sampai 14 hari" max={120} value={form.delivery} onChange={(delivery) => set({ delivery })} />
        <label className="block">
          <span className="label">Label (opsional)</span>
          <input className="field" list="label-layanan" maxLength={24} value={form.label} onChange={(e) => set({ label: e.target.value })} />
          <datalist id="label-layanan">
            <option value="Popular" />
            <option value="Best Seller" />
          </datalist>
        </label>
      </div>
      <Text label="Catatan (opsional)" rows={2} max={400} value={form.note} onChange={(note) => set({ note })} />
      <div>
        <p className="label">Gambar layanan (opsional)</p>
        <div className="flex flex-wrap items-center gap-3">
          {form.thumbnail && <img src={form.thumbnail.url} alt="Gambar layanan" className="h-24 w-40 rounded object-cover" />}
          <label className={`btn btn-line btn-sm cursor-pointer focus-within:outline focus-within:outline-[3px] focus-within:outline-sky ${data.storageReady ? "" : "pointer-events-none opacity-50"}`}>
            <ImagePlus className="h-5 w-5" aria-hidden="true" />
            {uploading ? "Mengunggah..." : form.thumbnail ? "Ganti gambar" : "Pilih gambar"}
            <input
              type="file"
              accept={PHOTO_TYPES}
              disabled={!data.storageReady}
              className="sr-only"
              onChange={(e) => {
                const file = e.target.files?.[0];
                e.target.value = "";
                if (file) void pickThumbnail(file);
              }}
            />
          </label>
          {form.thumbnail && (
            <button type="button" className="btn btn-line btn-sm" onClick={() => set({ thumbnail: null })}>
              Hapus gambar
            </button>
          )}
        </div>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <Switch label="Unggulan" hint="Didahulukan di beranda." checked={form.featured} onChange={(featured) => set({ featured })} />
        <Switch label="Aktif" hint="Matikan untuk menyembunyikan dari website." checked={form.active} onChange={(active) => set({ active })} />
      </div>
    </FormModal>
  );
};

const CategoryForm: React.FC<{ category: AdminCategory | null; onClose: () => void }> = ({ category, onClose }) => {
  const { act } = useAdmin();
  const [name, setName] = useState(category?.name ?? "");
  return (
    <FormModal title={category ? "Ubah nama kategori" : "Kategori baru"} initial={category?.name ?? ""} value={name} onSave={() => act("save_category", { id: category?.id, name }, "Kategori tersimpan.")} onClose={onClose}>
      <Text label="Nama kategori" required max={60} value={name} onChange={setName} />
    </FormModal>
  );
};

export const Pricelist: React.FC = () => {
  const { data, act } = useAdmin();
  const [editing, setEditing] = useState<AdminService | "new" | null>(() => (new URLSearchParams(location.search).has("baru") ? "new" : null));
  const [category, setCategory] = useState<AdminCategory | "new" | null>(null);
  const [deleting, setDeleting] = useState<AdminService | null>(null);
  const [dropping, setDropping] = useState<AdminCategory | null>(null);

  return (
    <>
      <Head title="Layanan dan harga">
        <button type="button" className="btn btn-line btn-sm" onClick={() => setCategory("new")}>
          Kategori baru
        </button>
        <button type="button" className="btn btn-main btn-sm" disabled={data.categories.length === 0} onClick={() => setEditing("new")}>
          <Plus className="h-5 w-5" aria-hidden="true" /> Layanan baru
        </button>
      </Head>
      {data.categories.length === 0 && <Empty title="Belum ada kategori" text="Buat kategori dulu, lalu tambahkan layanan di dalamnya." />}
      <div className="grid gap-8">
        {data.categories.map((c, ci) => {
          const list = data.services.filter((s) => s.categoryId === c.id);
          return (
            <section key={c.id} aria-label={c.name}>
              <div className="mb-2 flex flex-wrap items-center gap-x-2">
                <h2 className="mr-auto text-xl">{c.name}</h2>
                <MoveButtons
                  name={`kategori ${c.name}`}
                  index={ci}
                  count={data.categories.length}
                  onMove={(to) => act("reorder_categories", { ids: move(data.categories, ci, to).map((x) => x.id) }, "")}
                />
                <IconButton label={`Ubah nama kategori ${c.name}`} onClick={() => setCategory(c)}>
                  <Pencil className="h-5 w-5" />
                </IconButton>
                <IconButton label={`Hapus kategori ${c.name}`} disabled={list.length > 0} onClick={() => setDropping(c)}>
                  <Trash2 className="h-5 w-5" />
                </IconButton>
              </div>
              <div className="card overflow-x-auto">
                {list.length === 0 ? (
                  <p className="p-6 text-mid">Belum ada layanan di kategori ini, jadi belum tampil di website.</p>
                ) : (
                  <table className="table">
                    <thead>
                      <tr>
                        <th>Urutan</th>
                        <th>Layanan</th>
                        <th>Harga</th>
                        <th>Status</th>
                        <th>
                          <span className="sr-only">Aksi</span>
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {list.map((s, i) => (
                        <tr key={s.id}>
                          <td data-label="Urutan">
                            <MoveButtons name={s.title} index={i} count={list.length} onMove={(to) => act("reorder_services", { ids: move(list, i, to).map((x) => x.id) }, "")} />
                          </td>
                          <td data-main>
                            <strong>{s.title}</strong>
                          </td>
                          <td data-label="Harga" className="whitespace-nowrap tabular-nums">
                            {priceText(s)}
                          </td>
                          <td data-label="Status">
                            <span className="flex flex-wrap gap-1.5">
                              <Badge tone={s.active ? "on" : "off"}>{s.active ? "Aktif" : "Nonaktif"}</Badge>
                              {s.featured && <Badge tone="blue">Unggulan</Badge>}
                              {s.label && <Badge tone="blue">{s.label}</Badge>}
                            </span>
                          </td>
                          <td data-actions>
                            <span className="flex justify-end">
                              <IconButton label={`Edit ${s.title}`} onClick={() => setEditing(s)}>
                                <Pencil className="h-5 w-5" />
                              </IconButton>
                              <IconButton label={`Hapus ${s.title}`} className="text-[#b02020]" onClick={() => setDeleting(s)}>
                                <Trash2 className="h-5 w-5" />
                              </IconButton>
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>
            </section>
          );
        })}
      </div>
      {editing && <ServiceForm service={editing === "new" ? null : editing} onClose={() => setEditing(null)} />}
      {category && <CategoryForm category={category === "new" ? null : category} onClose={() => setCategory(null)} />}
      {deleting && (
        <Confirm
          title="Hapus layanan?"
          text={`"${deleting.title}" beserta harganya dihapus permanen. Untuk menyembunyikan sementara, pilih Edit lalu matikan Aktif.`}
          yes="Hapus layanan"
          onYes={() => act("delete_service", { id: deleting.id }, "Layanan dihapus.")}
          onClose={() => setDeleting(null)}
        />
      )}
      {dropping && (
        <Confirm title="Hapus kategori?" text={`Kategori "${dropping.name}" dihapus.`} yes="Hapus kategori" onYes={() => act("delete_category", { id: dropping.id }, "Kategori dihapus.")} onClose={() => setDropping(null)} />
      )}
    </>
  );
};
