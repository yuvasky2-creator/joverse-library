import React, { useRef, useState } from "react";
import { ArrowLeft, ArrowRight, ImagePlus, RefreshCw, Star, Trash2 } from "lucide-react";
import type { Photo } from "../../shared/content";
import { MAX_PHOTOS } from "../../shared/content";
import { errorText } from "@/lib/api";
import { PHOTO_TYPES, rejectReason, uploadPhoto } from "@/lib/image";
import { useToast } from "@/components/Toast";
import { IconButton, move, useAdmin } from "./ui";

interface Props {
  photos: Photo[];
  coverId: string | null;
  /** Fungsi pembaruan, karena beberapa unggahan bisa selesai bersamaan. */
  onChange: (update: (now: { photos: Photo[]; coverId: string | null }) => { photos: Photo[]; coverId: string | null }) => void;
  onBusy: (count: number) => void;
}

/** Unggah, urutkan, ganti, hapus, beri keterangan, dan pilih sampul untuk 1 sampai 20 foto. */
export const PhotoEditor: React.FC<Props> = ({ photos, coverId, onChange, onBusy }) => {
  const { data } = useAdmin();
  const notify = useToast();
  const add = useRef<HTMLInputElement>(null);
  const swap = useRef<HTMLInputElement>(null);
  const swapping = useRef("");
  const pending = useRef(0);
  const [progress, setProgress] = useState<{ done: number; total: number } | null>(null);
  const [errors, setErrors] = useState<string[]>([]);
  const [dragged, setDragged] = useState<number | null>(null);
  const [over, setOver] = useState(false);
  const room = MAX_PHOTOS - photos.length - (progress ? progress.total - progress.done : 0);

  const track = (by: number) => {
    pending.current += by;
    onBusy(pending.current);
  };

  const addFiles = async (list: FileList | File[]) => {
    const files = [...list];
    const problems = files.map(rejectReason).filter(Boolean);
    let good = files.filter((f) => !rejectReason(f));
    if (good.length > room) {
      problems.push(`Maksimal ${MAX_PHOTOS} foto. ${good.length - Math.max(0, room)} foto tidak ditambahkan.`);
      good = good.slice(0, Math.max(0, room));
    }
    setErrors(problems);
    if (good.length === 0) return;

    track(good.length);
    setProgress({ done: 0, total: good.length });
    const results: (Photo | null)[] = good.map(() => null);
    let next = 0;
    // Tiga sekaligus: cepat, tetapi tidak membanjiri koneksi HP.
    const worker = async () => {
      while (next < good.length) {
        const i = next++;
        try {
          results[i] = await uploadPhoto(good[i]);
        } catch (err) {
          setErrors((e) => [...e, `${good[i].name}: ${errorText(err)}`]);
        }
        setProgress((p) => p && { ...p, done: p.done + 1 });
      }
    };
    await Promise.all([worker(), worker(), worker()]);
    // Dipasang sekaligus di akhir supaya urutannya sama dengan urutan file yang dipilih.
    const ready = results.filter((p): p is Photo => p !== null);
    onChange((now) => ({ photos: [...now.photos, ...ready], coverId: now.coverId ?? ready[0]?.id ?? null }));
    setProgress(null);
    track(-good.length);
  };

  const replace = async (file: File) => {
    const id = swapping.current;
    const reason = rejectReason(file);
    if (reason) return setErrors([reason]);
    track(1);
    try {
      const photo = await uploadPhoto(file);
      onChange((now) => ({
        photos: now.photos.map((p) => (p.id === id ? { ...photo, caption: p.caption } : p)),
        coverId: now.coverId === id ? photo.id : now.coverId,
      }));
      notify("Foto sudah diganti. Simpan untuk menerapkannya.");
    } catch (err) {
      setErrors([`${file.name}: ${errorText(err)}`]);
    } finally {
      track(-1);
    }
  };

  const remove = (id: string) =>
    onChange((now) => {
      const left = now.photos.filter((p) => p.id !== id);
      return { photos: left, coverId: now.coverId === id ? left[0]?.id ?? null : now.coverId };
    });
  const place = (from: number, to: number) => onChange((now) => ({ ...now, photos: move(now.photos, from, to) }));

  return (
    <fieldset className="min-w-0">
      <legend className="label">
        Foto ({photos.length} dari {MAX_PHOTOS})
      </legend>
      {!data.storageReady && (
        <p className="mb-3 rounded bg-[#fff1d6] p-4 text-[#5c3b00]">
          Foto belum bisa diunggah karena Vercel Blob belum dihubungkan ke project ini. Buat Blob store di Vercel, menu Storage, lalu redeploy.
        </p>
      )}
      <div
        onDragOver={(e) => {
          if (dragged !== null) return;
          e.preventDefault();
          setOver(true);
        }}
        onDragLeave={() => setOver(false)}
        onDrop={(e) => {
          if (dragged !== null) return;
          e.preventDefault();
          setOver(false);
          void addFiles(e.dataTransfer.files);
        }}
        className={`flex flex-wrap items-center justify-between gap-4 rounded border-2 border-dashed p-5 transition-colors ${over ? "border-accent bg-[#ececf0]" : "border-text/30"}`}
      >
        <div className="min-w-[14rem] flex-1">
          <p className="font-semibold">{progress ? `Mengunggah ${progress.done} dari ${progress.total} foto` : "Tarik foto ke sini, atau pilih dari perangkat"}</p>
          {progress ? (
            <progress className="mt-2 h-2 w-full accent-accent" max={progress.total} value={progress.done} aria-label="Kemajuan unggahan" />
          ) : (
            <p className="text-[0.95rem] text-mid">JPG, PNG, atau WebP. Boleh banyak sekaligus, sampai {MAX_PHOTOS} foto.</p>
          )}
        </div>
        <button type="button" className="btn btn-main btn-sm" disabled={!data.storageReady || room <= 0 || Boolean(progress)} onClick={() => add.current?.click()}>
          <ImagePlus className="h-5 w-5" aria-hidden="true" /> Pilih foto
        </button>
        <input
          ref={add}
          type="file"
          accept={PHOTO_TYPES}
          multiple
          hidden
          data-testid="pilih-foto"
          onChange={(e) => {
            const files = [...(e.target.files ?? [])];
            e.target.value = "";
            void addFiles(files);
          }}
        />
        <input
          ref={swap}
          type="file"
          accept={PHOTO_TYPES}
          hidden
          data-testid="ganti-foto"
          onChange={(e) => {
            const file = e.target.files?.[0];
            e.target.value = "";
            if (file) void replace(file);
          }}
        />
      </div>
      {errors.length > 0 && (
        <ul role="alert" className="mt-3 rounded bg-[#fde4e4] p-4 text-[#8a1717]">
          {errors.map((e, i) => (
            <li key={i}>{e}</li>
          ))}
        </ul>
      )}

      {photos.length > 0 && (
        <ol className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {photos.map((p, i) => {
            const cover = p.id === coverId;
            return (
              <li
                key={p.id}
                draggable
                onDragStart={(e) => {
                  setDragged(i);
                  e.dataTransfer.effectAllowed = "move";
                }}
                onDragOver={(e) => dragged !== null && e.preventDefault()}
                onDrop={(e) => {
                  e.preventDefault();
                  if (dragged !== null && dragged !== i) place(dragged, i);
                  setDragged(null);
                }}
                onDragEnd={() => setDragged(null)}
                className={`rounded border bg-white ${cover ? "border-accent ring-1 ring-accent" : "border-line"} ${dragged === i ? "opacity-40" : ""}`}
              >
                <div className="relative cursor-grab">
                  <img src={p.srcSet?.split(" ")[0] ?? p.url} alt={p.caption || `Foto ${i + 1}`} loading="lazy" draggable={false} className="aspect-video w-full rounded-t bg-ink object-contain" />
                  <span className="absolute left-2 top-2 rounded bg-ink/90 px-2 py-1 text-[0.9rem] font-semibold leading-none text-white">
                    {i + 1}
                    {cover && ", sampul"}
                  </span>
                </div>
                <div className="flex justify-between px-1">
                  <IconButton label={`Geser foto ${i + 1} ke depan`} disabled={i === 0} onClick={() => place(i, i - 1)}>
                    <ArrowLeft className="h-5 w-5" />
                  </IconButton>
                  <IconButton label={`Geser foto ${i + 1} ke belakang`} disabled={i === photos.length - 1} onClick={() => place(i, i + 1)}>
                    <ArrowRight className="h-5 w-5" />
                  </IconButton>
                  <IconButton label={`Jadikan foto ${i + 1} sampul`} aria-pressed={cover} onClick={() => onChange((now) => ({ ...now, coverId: p.id }))}>
                    <Star className={`h-5 w-5 ${cover ? "fill-accent text-accent" : ""}`} />
                  </IconButton>
                  <IconButton
                    label={`Ganti foto ${i + 1}`}
                    onClick={() => {
                      swapping.current = p.id;
                      swap.current?.click();
                    }}
                  >
                    <RefreshCw className="h-5 w-5" />
                  </IconButton>
                  <IconButton label={`Hapus foto ${i + 1}`} className="text-[#b02020]" onClick={() => remove(p.id)}>
                    <Trash2 className="h-5 w-5" />
                  </IconButton>
                </div>
                <input
                  className="field !min-h-[2.75rem] !rounded-t-none !border-0 !border-t !border-line text-[0.95rem]"
                  aria-label={`Keterangan foto ${i + 1}`}
                  placeholder="Keterangan (opsional)"
                  maxLength={160}
                  value={p.caption ?? ""}
                  onChange={(e) => {
                    const caption = e.target.value;
                    onChange((now) => ({ ...now, photos: now.photos.map((x) => (x.id === p.id ? { ...x, caption } : x)) }));
                  }}
                />
              </li>
            );
          })}
        </ol>
      )}
    </fieldset>
  );
};
