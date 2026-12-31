import React, { useEffect, useState } from "react";
import { BadgeCheck, Star } from "lucide-react";
import type { PublicReview } from "../../shared/content";
import { errorText, post, useData } from "@/lib/api";
import { LoadError, SectionHead } from "./Text";
import { useToast } from "./Toast";

export const Stars: React.FC<{ value: number }> = ({ value }) => (
  <span role="img" aria-label={`${value} dari 5 bintang`} className="flex gap-0.5">
    {[1, 2, 3, 4, 5].map((n) => (
      <Star key={n} aria-hidden="true" className={`h-4 w-4 ${n <= value ? "fill-amber text-amber" : "text-text/25"}`} />
    ))}
  </span>
);

const ReviewForm: React.FC<{ onSent: (reviews: PublicReview[]) => void }> = ({ onSent }) => {
  const notify = useToast();
  const { data: discord, setData: setDiscord } = useData<{ configured: boolean; name: string | null }>(
    "/api/auth/discord"
  );
  const [rating, setRating] = useState(5);
  const [name, setName] = useState("");
  const [comment, setComment] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!new URLSearchParams(location.search).has("discord")) return;
    history.replaceState(null, "", "/tentang#ulasan");
    setError("Login Discord gagal atau dibatalkan. Kamu tetap bisa menulis ulasan dengan nama biasa.");
  }, []);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const { reviews } = await post<{ reviews: PublicReview[] }>("/api/community", {
        action: "add_review",
        username: name,
        rating,
        comment,
      });
      onSent(reviews);
      setComment("");
      notify("Terima kasih, ulasan kamu sudah tampil.");
    } catch (err) {
      setError(errorText(err));
    } finally {
      setBusy(false);
    }
  };

  const logout = async () => {
    try {
      await post("/api/auth/discord?action=logout");
      setDiscord({ configured: true, name: null });
    } catch (err) {
      setError(errorText(err));
    }
  };

  return (
    <form onSubmit={submit} className="space-y-5 rounded border border-line bg-panel p-6 lg:p-8">
      <h3 className="h3">Tulis ulasan</h3>
      <fieldset>
        <legend className="label">Nilai</legend>
        <div className="-ml-2 flex">
          {[1, 2, 3, 4, 5].map((n) => (
            <label key={n} className="grid h-11 w-11 cursor-pointer place-items-center rounded-lg has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-sky">
              <input type="radio" name="rating" value={n} checked={rating === n} onChange={() => setRating(n)} className="sr-only" />
              <span className="sr-only">{n} bintang</span>
              <Star aria-hidden="true" className={`h-7 w-7 ${n <= rating ? "fill-amber text-amber" : "text-text/30"}`} />
            </label>
          ))}
        </div>
      </fieldset>
      {discord?.name ? (
        <p className="text-[0.95rem]">
          Sebagai <strong>{discord.name}</strong>.{" "}
          <button type="button" className="link" onClick={logout}>
            Keluar
          </button>
        </p>
      ) : (
        <div>
          <label className="label" htmlFor="review-name">
            Nama atau username Roblox
          </label>
          <input id="review-name" className="field" value={name} maxLength={40} required autoComplete="nickname" onChange={(e) => setName(e.target.value)} />
          {discord?.configured && (
            <a href="/api/auth/discord?action=login" className="link mt-1 text-sm">
              Masuk dengan Discord untuk tanda terverifikasi
            </a>
          )}
        </div>
      )}
      <div>
        <label className="label" htmlFor="review-comment">
          Ulasan
        </label>
        <textarea id="review-comment" className="field" rows={4} minLength={5} maxLength={500} required value={comment} onChange={(e) => setComment(e.target.value)} />
      </div>
      {error && (
        <p role="alert" className="text-[0.95rem] font-semibold text-red">
          {error}
        </p>
      )}
      <button type="submit" className="btn btn-main w-full" disabled={busy}>
        {busy ? "Mengirim..." : "Kirim ulasan"}
      </button>
    </form>
  );
};

export const Reviews: React.FC = () => {
  const { data, error, reload, setData } = useData<{ reviews: PublicReview[]; open: boolean }>("/api/community");
  const [all, setAll] = useState(false);
  const reviews = data?.reviews ?? [];
  const average = reviews.reduce((sum, r) => sum + r.rating, 0) / (reviews.length || 1);
  // Tanpa database ulasan tidak bisa disimpan, jadi bagian ini tidak ditampilkan.
  if (data && !data.open) return null;

  return (
    <section id="ulasan" className="section border-t border-line">
      <div className="wrap">
        <SectionHead title="Kata mereka">
          {reviews.length > 0 && (
            <p className="text-mid">
              Rata-rata {average.toLocaleString("id-ID", { maximumFractionDigits: 1 })} dari 5, {reviews.length} ulasan
            </p>
          )}
        </SectionHead>
        <div className="grid gap-12 lg:grid-cols-[1.4fr_1fr] lg:gap-20">
          <div>
            {error && !data ? (
              <LoadError message={error} onRetry={reload} />
            ) : data && reviews.length === 0 ? (
              <p className="h3 max-w-[22em] text-mid">Belum ada ulasan. Pernah order di sini? Ceritakan hasilnya.</p>
            ) : (
              <ul>
                {(all ? reviews : reviews.slice(0, 4)).map((r) => (
                  <li key={r.id} className="border-t border-line py-7 first:border-t-0 first:pt-0">
                    <Stars value={r.rating} />
                    <p className="lead mt-3 max-w-[52ch] break-words">{r.comment}</p>
                    <p className="mt-3 flex flex-wrap items-center gap-x-3 text-[0.95rem] text-mid">
                      <strong className="text-text">{r.username}</strong>
                      {r.verified && (
                        <span className="inline-flex items-center gap-1 text-sky">
                          <BadgeCheck className="h-4 w-4" aria-hidden="true" /> Terverifikasi
                        </span>
                      )}
                      <span>{r.date}</span>
                    </p>
                  </li>
                ))}
              </ul>
            )}
            {!all && reviews.length > 4 && (
              <button type="button" className="btn btn-line mt-5" onClick={() => setAll(true)}>
                Lihat semua ulasan
              </button>
            )}
          </div>
          <ReviewForm onSent={(next) => setData({ reviews: next, open: true })} />
        </div>
      </div>
    </section>
  );
};
