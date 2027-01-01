import React, { useState } from "react";
import { ExternalLink, Eye, EyeOff, Pencil, Plus, Star, Trash2 } from "lucide-react";
import type { AdminProject } from "../../shared/content";
import { PhotoEditor } from "./PhotoEditor";
import { Badge, Confirm, Empty, Facts, FormModal, Head, IconButton, move, MoveButtons, Switch, Text, useAdmin } from "./ui";

type Form = Omit<AdminProject, "slug">;
const blank: Form = {
  id: "",
  title: "",
  category: "",
  description: "",
  development: "",
  facts: [],
  link: "",
  released: true,
  featured: false,
  published: true,
  coverId: null,
  photos: [],
};

const ProjectForm: React.FC<{ project: AdminProject | null; onClose: () => void }> = ({ project, onClose }) => {
  const { data, act } = useAdmin();
  const [initial] = useState<Form>(project ?? blank);
  const [form, setForm] = useState(initial);
  const [uploads, setUploads] = useState(0);
  const set = (part: Partial<Form>) => setForm((now) => ({ ...now, ...part }));
  const save = () =>
    act("save_project", { ...form, photos: form.photos.map((p) => ({ id: p.id, caption: p.caption })) }, form.published ? "Project tersimpan dan tayang." : "Project tersimpan sebagai draf.");
  return (
    <FormModal title={project ? "Edit project" : "Project baru"} initial={initial} value={form} busy={uploads ? "Tunggu unggahan selesai" : ""} onSave={save} onClose={onClose}>
      <div className="grid gap-6 sm:grid-cols-2">
        <Text label="Nama project" required max={120} value={form.title} onChange={(title) => set({ title })} />
        <label className="block">
          <span className="label">Kategori</span>
          <input className="field" list="kategori-project" required maxLength={40} value={form.category} onChange={(e) => set({ category: e.target.value })} />
          <datalist id="kategori-project">
            {[...new Set(data.projects.map((p) => p.category))].map((c) => (
              <option key={c} value={c} />
            ))}
          </datalist>
        </label>
      </div>
      <Text label="Deskripsi" required rows={3} max={600} value={form.description} onChange={(description) => set({ description })} />
      <Text
        label="Link project (opsional)"
        type="url"
        max={300}
        placeholder="https://www.roblox.com/games/..."
        hint="Dengan link game Roblox, gambar resmi dan jumlah kunjungan diambil otomatis."
        value={form.link}
        onChange={(link) => set({ link })}
      />
      <PhotoEditor photos={form.photos} coverId={form.coverId} onChange={(fn) => setForm((now) => ({ ...now, ...fn(now) }))} onBusy={setUploads} />
      <p className="-mt-3 text-[0.95rem] text-mid">Tanpa foto unggahan, website memakai gambar resmi dari Roblox bila tersedia.</p>
      <Text label="Informasi pengerjaan (opsional)" rows={5} max={4000} value={form.development} onChange={(development) => set({ development })} />
      <Facts label="Detail project (opsional)" names={["Nama", "Isi"]} value={form.facts} onChange={(facts) => set({ facts })} />
      <div className="grid gap-3 sm:grid-cols-3">
        <Switch label="Sudah selesai" hint="Matikan bila masih dikerjakan." checked={form.released} onChange={(released) => set({ released })} />
        <Switch label="Unggulan" hint="Tampil di beranda." checked={form.featured} onChange={(featured) => set({ featured })} />
        <Switch label="Tayang di website" hint="Matikan untuk draf." checked={form.published} onChange={(published) => set({ published })} />
      </div>
    </FormModal>
  );
};

export const Projects: React.FC = () => {
  const { data, act } = useAdmin();
  const [editing, setEditing] = useState<AdminProject | "new" | null>(() => (new URLSearchParams(location.search).has("baru") ? "new" : null));
  const [deleting, setDeleting] = useState<AdminProject | null>(null);
  const reorder = (from: number, to: number) => act("reorder_projects", { ids: move(data.projects, from, to).map((p) => p.id) }, "");

  return (
    <>
      <Head title="Portofolio">
        <button type="button" className="btn btn-main btn-sm" onClick={() => setEditing("new")}>
          <Plus className="h-5 w-5" aria-hidden="true" /> Project baru
        </button>
      </Head>
      <p className="-mt-3 mb-6 text-mid">Urutan di sini sama dengan urutan di website. Project unggulan tampil di beranda, paling banyak empat.</p>
      {data.projects.length === 0 ? (
        <Empty title="Belum ada project" text="Tambahkan project pertama untuk mengisi halaman Portofolio." />
      ) : (
        <div className="card overflow-x-auto">
          <table className="table">
            <thead>
              <tr>
                <th>Urutan</th>
                <th>Project</th>
                <th>Kategori</th>
                <th>Status</th>
                <th>
                  <span className="sr-only">Aksi</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {data.projects.map((p, i) => (
                <tr key={p.id}>
                  <td data-label="Urutan">
                    <MoveButtons name={p.title} index={i} count={data.projects.length} onMove={(to) => reorder(i, to)} />
                  </td>
                  <td data-main>
                    <strong className="break-words">{p.title}</strong>
                    <span className="block text-[0.95rem] text-mid">{p.photos.length > 0 ? `${p.photos.length} foto unggahan` : "Memakai gambar dari Roblox"}</span>
                  </td>
                  <td data-label="Kategori">{p.category}</td>
                  <td data-label="Status">
                    <span className="flex flex-wrap gap-1.5">
                      <Badge tone={p.published ? "on" : "off"}>{p.published ? "Tayang" : "Draf"}</Badge>
                      {!p.released && <Badge>Dikerjakan</Badge>}
                      {p.featured && <Badge tone="blue">Unggulan</Badge>}
                    </span>
                  </td>
                  <td data-actions>
                    <span className="flex items-center justify-end">
                      <IconButton
                        label={`${p.published ? "Jadikan draf" : "Tayangkan"} ${p.title}`}
                        onClick={() => act("flag_project", { id: p.id, flag: "published", value: !p.published }, p.published ? "Project jadi draf." : "Project tayang.")}
                      >
                        {p.published ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
                      </IconButton>
                      <IconButton
                        label={p.featured ? `Batalkan unggulan ${p.title}` : `Jadikan unggulan ${p.title}`}
                        aria-pressed={p.featured}
                        onClick={() => act("flag_project", { id: p.id, flag: "featured", value: !p.featured }, p.featured ? "Tidak lagi unggulan." : "Project jadi unggulan di beranda.")}
                      >
                        <Star className={`h-5 w-5 ${p.featured ? "fill-accent text-accent" : ""}`} />
                      </IconButton>
                      <a
                        href={`/portofolio/${p.slug}${p.published ? "" : "?pratinjau=1"}`}
                        target="_blank"
                        rel="noopener"
                        aria-label={`Lihat ${p.title}`}
                        title="Lihat"
                        className="grid h-11 w-11 place-items-center rounded-full hover:bg-text/10"
                      >
                        <ExternalLink className="h-5 w-5" />
                      </a>
                      <IconButton label={`Edit ${p.title}`} onClick={() => setEditing(p)}>
                        <Pencil className="h-5 w-5" />
                      </IconButton>
                      <IconButton label={`Hapus ${p.title}`} className="text-[#b02020]" onClick={() => setDeleting(p)}>
                        <Trash2 className="h-5 w-5" />
                      </IconButton>
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {editing && <ProjectForm project={editing === "new" ? null : editing} onClose={() => setEditing(null)} />}
      {deleting && (
        <Confirm
          title="Hapus project?"
          text={`"${deleting.title}" dihapus permanen dari portofolio. Game di Roblox tidak terpengaruh.`}
          yes="Hapus project"
          onYes={() => act("delete_project", { id: deleting.id }, "Project dihapus.")}
          onClose={() => setDeleting(null)}
        />
      )}
    </>
  );
};
