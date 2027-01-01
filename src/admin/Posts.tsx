import React, { useState } from "react";
import { ExternalLink, Eye, EyeOff, Pencil, Plus, Trash2 } from "lucide-react";
import { GALLERY_CATEGORIES } from "../../shared/content";
import type { AdminPost } from "../../shared/content";
import { PhotoEditor } from "./PhotoEditor";
import { Badge, Confirm, Empty, Facts, FormModal, Head, IconButton, Select, Switch, Text, useAdmin } from "./ui";

const blank = { id: "", title: "", category: GALLERY_CATEGORIES[0] as string, description: "", tags: "", facts: [], published: true, coverId: null, photos: [] };
type Form = Omit<typeof blank, "facts" | "coverId" | "photos"> & Pick<AdminPost, "facts" | "photos"> & { coverId: string | null };

const PostForm: React.FC<{ post: AdminPost | null; onClose: () => void }> = ({ post, onClose }) => {
  const { act } = useAdmin();
  const [initial] = useState<Form>(() => (post ? { ...post, tags: post.tags.join(", ") } : blank));
  const [form, setForm] = useState(initial);
  const [uploads, setUploads] = useState(0);
  const set = (part: Partial<Form>) => setForm((now) => ({ ...now, ...part }));
  const save = () =>
    act(
      "save_post",
      { ...form, tags: form.tags.split(","), photos: form.photos.map((p) => ({ id: p.id, caption: p.caption })) },
      form.published ? "Postingan tersimpan dan tayang di galeri." : "Postingan tersimpan sebagai draf."
    );
  return (
    <FormModal title={post ? "Edit postingan" : "Postingan baru"} initial={initial} value={form} busy={uploads ? "Tunggu unggahan selesai" : ""} onSave={save} onClose={onClose}>
      <PhotoEditor photos={form.photos} coverId={form.coverId} onChange={(fn) => setForm((now) => ({ ...now, ...fn(now) }))} onBusy={setUploads} />
      <div className="grid gap-6 sm:grid-cols-2">
        <Text label="Judul" required max={120} value={form.title} onChange={(title) => set({ title })} />
        <Select label="Kategori" value={form.category} onChange={(category) => set({ category })} options={GALLERY_CATEGORIES.map((c) => [c, c])} />
      </div>
      <Text label="Deskripsi singkat" rows={4} max={2000} value={form.description} onChange={(description) => set({ description })} />
      <Text label="Tag (opsional)" hint="Pisahkan dengan koma." max={300} value={form.tags} onChange={(tags) => set({ tags })} />
      <Facts label="Informasi project (opsional)" names={["Nama", "Isi"]} value={form.facts} onChange={(facts) => set({ facts })} />
      <Switch label="Tayang di website" hint="Matikan untuk menyimpannya sebagai draf." checked={form.published} onChange={(published) => set({ published })} />
    </FormModal>
  );
};

export const Posts: React.FC = () => {
  const { data, act } = useAdmin();
  // ?baru=1 dipakai tombol pintas di dasbor.
  const [editing, setEditing] = useState<AdminPost | "new" | null>(() => (new URLSearchParams(location.search).has("baru") ? "new" : null));
  const [deleting, setDeleting] = useState<AdminPost | null>(null);
  const [category, setCategory] = useState("");
  const list = data.posts.filter((p) => !category || p.category === category);

  return (
    <>
      <Head title="Galeri">
        <button type="button" className="btn btn-main btn-sm" onClick={() => setEditing("new")}>
          <Plus className="h-5 w-5" aria-hidden="true" /> Postingan baru
        </button>
      </Head>
      {data.posts.length === 0 ? (
        <Empty title="Belum ada postingan" text="Unggah 1 sampai 20 foto karya, lalu tayangkan. Postingan langsung muncul di halaman Galeri.">
          <button type="button" className="btn btn-main btn-sm" onClick={() => setEditing("new")}>
            Buat postingan pertama
          </button>
        </Empty>
      ) : (
        <>
          <div className="mb-4 max-w-xs">
            <Select label="Kategori" value={category} onChange={setCategory} options={[["", "Semua kategori"], ...GALLERY_CATEGORIES.map((c): [string, string] => [c, c])]} />
          </div>
          <div className="card overflow-x-auto">
            <table className="table">
              <thead>
                <tr>
                  <th>Postingan</th>
                  <th>Kategori</th>
                  <th>Foto</th>
                  <th className="max-xl:hidden">Tanggal</th>
                  <th>Status</th>
                  <th>
                    <span className="sr-only">Aksi</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {list.map((p) => {
                  const cover = p.photos.find((x) => x.id === p.coverId);
                  return (
                    <tr key={p.id}>
                      <td data-main>
                        <span className="flex items-center gap-4">
                          {cover && <img src={cover.srcSet?.split(" ")[0]} alt="" loading="lazy" className="h-14 w-24 shrink-0 rounded object-cover" />}
                          <strong className="min-w-0 break-words">{p.title}</strong>
                        </span>
                      </td>
                      <td data-label="Kategori">{p.category}</td>
                      <td data-label="Foto" className="tabular-nums">
                        {p.photos.length}
                      </td>
                      <td data-label="Tanggal" className="whitespace-nowrap max-xl:!hidden">{new Date(p.createdAt).toLocaleDateString("id-ID", { dateStyle: "medium" })}</td>
                      <td data-label="Status">
                        <Badge tone={p.published ? "on" : "off"}>{p.published ? "Tayang" : "Draf"}</Badge>
                      </td>
                      <td data-actions>
                        <span className="flex items-center justify-end">
                          <IconButton
                            label={`${p.published ? "Sembunyikan" : "Tayangkan"} ${p.title}`}
                            onClick={() => act("publish_post", { id: p.id, published: !p.published }, p.published ? "Postingan disembunyikan." : "Postingan tayang.")}
                          >
                            {p.published ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
                          </IconButton>
                          <a
                            href={`/galeri/${p.slug}${p.published ? "" : "?pratinjau=1"}`}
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
                  );
                })}
              </tbody>
            </table>
            {list.length === 0 && <p className="p-6 text-mid">Tidak ada postingan di kategori ini.</p>}
          </div>
        </>
      )}
      {editing && <PostForm post={editing === "new" ? null : editing} onClose={() => setEditing(null)} />}
      {deleting && (
        <Confirm
          title="Hapus postingan?"
          text={`"${deleting.title}" dan ${deleting.photos.length} fotonya dihapus permanen.`}
          yes="Hapus postingan"
          onYes={() => act("delete_post", { id: deleting.id }, "Postingan dihapus.")}
          onClose={() => setDeleting(null)}
        />
      )}
    </>
  );
};
