import React, { useState, useEffect, useCallback } from "react";
import { useAuth } from "@/context/AuthContext";
import {
  Star,
  ThumbsUp,
  Send,
  CheckCircle2,
  MessageSquare,
  Sparkles,
  History,
  Radio,
} from "lucide-react";

export interface UserFeedback {
  id: string;
  userId: string;
  username: string;
  rating: number; // 1 - 5
  comment: string;
  date: string;
  createdAt?: string;
  isModerated?: boolean;
  discordMessageId?: string;
}

export interface CommunityHistoryItem {
  id: string;
  type: "like" | "unlike" | "comment";
  userId: string;
  username: string;
  detail: string;
  rating?: number;
  timeIso: string;
  discordMessageId?: string;
}

const STORAGE_FEEDBACKS_KEY = "joverse_user_feedbacks_v5";
const STORAGE_LIKES_KEY = "joverse_user_likes_v5";
const STORAGE_HISTORY_KEY = "joverse_community_history_v5";

export const FeedbackAndLikeSection: React.FC = () => {
  const { user, discordUsername } = useAuth();

  // State Likes, Feedbacks & Discord Activity History (100% real data, zero fake seeds)
  const [likes, setLikes] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_LIKES_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });

  const [feedbacks, setFeedbacks] = useState<UserFeedback[]>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_FEEDBACKS_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });

  const [history, setHistory] = useState<CommunityHistoryItem[]>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_HISTORY_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });

  // Form & Sync State
  const [guestName, setGuestName] = useState<string>(() => discordUsername || "");

  useEffect(() => {
    if (discordUsername && !guestName) {
      setGuestName(discordUsername);
    }
  }, [discordUsername, guestName]);
  const [rating, setRating] = useState<number>(5);
  const [hoverRating, setHoverRating] = useState<number>(0);
  const [comment, setComment] = useState<string>("");
  const [submitted, setSubmitted] = useState<boolean>(false);
  const [likeNotice, setLikeNotice] = useState<string>("");
  const [isSyncing, setIsSyncing] = useState<boolean>(false);
  const [isLiking, setIsLiking] = useState<boolean>(false);
  const [discordOnline, setDiscordOnline] = useState<boolean>(false);

  // Clear stale legacy sample caches once on mount
  useEffect(() => {
    try {
      localStorage.removeItem("joverse_user_feedbacks_v3");
      localStorage.removeItem("joverse_user_feedbacks_v4");
      localStorage.removeItem("joverse_user_likes_v4");
    } catch {}
  }, []);

  // Persistent Visitor ID for real-time like & comment tracking
  const getVisitorId = useCallback(() => {
    if (user?.id) return user.id;
    let gid = localStorage.getItem("joverse_visitor_uid");
    if (!gid) {
      gid = "guest_" + Math.random().toString(36).substring(2, 9);
      localStorage.setItem("joverse_visitor_uid", gid);
    }
    return gid;
  }, [user]);

  const activeUserId = getVisitorId();
  const hasLiked = likes.includes(activeUserId);

  const applyServerState = useCallback(
    (data: {
      likes?: string[];
      feedbacks?: UserFeedback[];
      history?: CommunityHistoryItem[];
      discordConnected?: boolean;
    }) => {
      if (Array.isArray(data.likes)) {
        setLikes(data.likes);
        localStorage.setItem(STORAGE_LIKES_KEY, JSON.stringify(data.likes));
      }
      if (Array.isArray(data.feedbacks)) {
        setFeedbacks(data.feedbacks);
        localStorage.setItem(
          STORAGE_FEEDBACKS_KEY,
          JSON.stringify(data.feedbacks)
        );
      }
      if (Array.isArray(data.history)) {
        setHistory(data.history);
        localStorage.setItem(STORAGE_HISTORY_KEY, JSON.stringify(data.history));
      }
      if (typeof data.discordConnected === "boolean") {
        setDiscordOnline(data.discordConnected);
      }
    },
    []
  );

  // Sync data real-time dari /api/community (Discord Webhook + shared backend state)
  const fetchCommunityData = useCallback(async () => {
    try {
      const res = await fetch(`/api/community?_t=${Date.now()}`, {
        cache: "no-store",
        credentials: "same-origin",
      });
      if (res.ok) {
        const data = await res.json();
        if (data && data.success) {
          applyServerState(data);
        }
      }
    } catch {
      // Offline fallback silent
    }
  }, [applyServerState]);

  // Poll otomatis setiap 4 detik saat tab aktif
  useEffect(() => {
    fetchCommunityData();
    const interval = setInterval(() => {
      if (!document.hidden) {
        fetchCommunityData();
      }
    }, 4_000);
    return () => clearInterval(interval);
  }, [fetchCommunityData]);

  const handleToggleLike = async () => {
    if (isLiking) return;
    setIsLiking(true);

    const currentUid = activeUserId;
    const displayName = user?.username || guestName.trim() || "Pengunjung Web";
    const wasLiked = likes.includes(currentUid);

    // Optimistic UI Update
    const nextLikes = wasLiked
      ? likes.filter((id) => id !== currentUid)
      : [...likes, currentUid];
    setLikes(nextLikes);
    localStorage.setItem(STORAGE_LIKES_KEY, JSON.stringify(nextLikes));

    try {
      const res = await fetch("/api/community", {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "toggle_like",
          userId: currentUid,
          username: displayName,
        }),
      });
      if (res.ok) {
        const data = await res.json();
        if (data && data.success) {
          applyServerState({ ...data, discordConnected: true });
          setLikeNotice(
            data.webhookDelivered
              ? data.liked
                ? "Like tercatat & terkirim ke Discord Webhook!"
                : "Batal like tercatat ke Discord Webhook."
              : "Status like berhasil diperbarui."
          );
          setTimeout(() => setLikeNotice(""), 3200);
        }
      }
    } catch (err) {
      console.warn("Like sync notice:", err);
    } finally {
      setIsLiking(false);
    }
  };

  const handleSubmitFeedback = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!comment.trim() || isSyncing) return;

    const reviewerName =
      user?.username || guestName.trim() || "Roblox Developer";
    const currentUid = activeUserId;

    const newFeedback: UserFeedback = {
      id: `fb_${Date.now()}`,
      userId: currentUid,
      username: reviewerName,
      rating,
      comment: comment.trim(),
      date: new Date().toLocaleDateString("id-ID", {
        day: "numeric",
        month: "short",
        year: "numeric",
      }),
      isModerated: true,
    };

    // Optimistic UI Update
    const updated = [
      newFeedback,
      ...feedbacks.filter((f) => f.userId !== currentUid),
    ];
    setFeedbacks(updated);
    localStorage.setItem(STORAGE_FEEDBACKS_KEY, JSON.stringify(updated));

    setIsSyncing(true);

    try {
      const res = await fetch("/api/community", {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "add_feedback",
          feedback: newFeedback,
        }),
      });
      if (res.ok) {
        const data = await res.json();
        if (data && data.success) {
          applyServerState({ ...data, discordConnected: true });
          setSubmitted(true);
        }
      }
    } catch (err) {
      console.warn("Feedback sync notice:", err);
    } finally {
      setIsSyncing(false);
      setComment("");
      setTimeout(() => setSubmitted(false), 3800);
    }
  };

  const averageRating =
    feedbacks.length > 0
      ? (
          feedbacks.reduce((acc, curr) => acc + curr.rating, 0) /
          feedbacks.length
        ).toFixed(1)
      : "—";

  const formatHistoryTime = (iso: string) => {
    try {
      return new Date(iso).toLocaleString("id-ID", {
        day: "2-digit",
        month: "short",
        hour: "2-digit",
        minute: "2-digit",
      });
    } catch {
      return "Baru saja";
    }
  };

  return (
    <section className="py-14 border-t border-white/[0.08] space-y-10">
      {/* ── HEADER & LIKE BAR ── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-6 pb-6 border-b border-white/[0.06]">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/[0.06] border border-white/10 text-xs font-semibold text-zinc-300 font-mono mb-2">
            <Sparkles className="w-3.5 h-3.5" />
            <span>DISCORD WEBHOOK LIVE FEED</span>
            {discordOnline && (
              <span className="inline-flex items-center gap-1 text-emerald-400">
                <Radio className="w-3 h-3" />
                Connected
              </span>
            )}
          </div>
          <h2 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight font-['Sora']">
            Kepuasan &amp; Feedback Komunitas
          </h2>
          <p className="text-xs sm:text-sm text-zinc-400 mt-1 max-w-xl">
            Setiap komentar dan tombol like langsung diteruskan ke Discord Webhook resmi dan ditampilkan real-time di website.
          </p>
        </div>

        {/* ── TOMBOL LIKE WEBSITE REAL-TIME ── */}
        <div className="flex flex-col items-start sm:items-end gap-1.5 shrink-0">
          <button
            type="button"
            disabled={isLiking}
            onClick={handleToggleLike}
            className={`flex items-center gap-2 px-5 py-2.5 rounded-2xl text-xs font-bold transition-all shadow-lg active:scale-95 cursor-pointer disabled:opacity-60 ${
              hasLiked
                ? "bg-white text-zinc-950 border border-white"
                : "bg-white/[0.06] text-white hover:bg-white/[0.12] border border-white/15"
            }`}
          >
            <ThumbsUp
              className={`w-4 h-4 ${hasLiked ? "fill-current" : ""}`}
            />
            <span>
              {isLiking
                ? "Menyinkronkan..."
                : hasLiked
                ? "Sudah Disukai"
                : "Sukai Website"}
            </span>
            <span className="ml-1 px-2.5 py-0.5 rounded-full text-[10px] font-mono bg-black/50 text-white border border-white/10 font-bold tabular-nums">
              {likes.length}
            </span>
          </button>
          {likeNotice && (
            <span className="text-[11px] font-mono text-emerald-400 animate-fadeIn">
              {likeNotice}
            </span>
          )}
        </div>
      </div>

      {/* ── FEEDBACK & ACTIVITY GRID ── */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Left: Summary Rating & Form (5 Cols) */}
        <div className="lg:col-span-5 space-y-6">
          {/* Average Rating Card */}
          <div className="p-6 rounded-2xl bg-zinc-900/80 border border-white/10 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-mono uppercase tracking-wider text-zinc-400">
                Skor Kepuasan Riil
              </span>
              <span className="text-xs text-white font-mono font-bold flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                {feedbacks.length} Ulasan Masuk
              </span>
            </div>

            <div className="flex items-baseline gap-3">
              <div className="text-4xl font-extrabold text-white font-['Sora'] tabular-nums">
                {averageRating}
              </div>
              <div className="flex items-center gap-1 text-zinc-300">
                {[1, 2, 3, 4, 5].map((star) => (
                  <Star
                    key={star}
                    className={`w-4 h-4 ${
                      feedbacks.length > 0 &&
                      star <= Math.round(Number(averageRating))
                        ? "fill-white text-white"
                        : "text-zinc-600"
                    }`}
                  />
                ))}
              </div>
            </div>
            <p className="text-[11px] text-zinc-400 leading-relaxed">
              Skor dihitung otomatis hanya dari ulasan pengguna sungguhan yang dikirim ke webhook komunitas.
            </p>
          </div>

          {/* Form Pengiriman Feedback */}
          <div className="p-6 rounded-2xl bg-zinc-900/90 border border-white/10 space-y-4 shadow-xl">
            <div className="flex items-center gap-2 pb-2 border-b border-white/5">
              <MessageSquare className="w-4 h-4 text-zinc-300" />
              <h3 className="text-xs font-bold text-white uppercase tracking-wider font-mono">
                Kirim Komentar ke Web &amp; Discord
              </h3>
            </div>

            <form onSubmit={handleSubmitFeedback} className="space-y-4">
              <div>
                <label className="text-xs text-zinc-300 block mb-1.5 font-medium">
                  Pilih Nilai Bintang:
                </label>
                <div className="flex items-center gap-2">
                  {[1, 2, 3, 4, 5].map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => setRating(s)}
                      onMouseEnter={() => setHoverRating(s)}
                      onMouseLeave={() => setHoverRating(0)}
                      className="p-1 rounded text-zinc-500 hover:text-white transition-transform hover:scale-110 cursor-pointer"
                    >
                      <Star
                        className={`w-6 h-6 ${
                          s <= (hoverRating || rating)
                            ? "fill-white text-white"
                            : "text-zinc-700"
                        }`}
                      />
                    </button>
                  ))}
                  <span className="text-xs font-mono font-bold text-white ml-2">
                    {rating} / 5 Bintang
                  </span>
                </div>
              </div>

              {!user && (
                <div>
                  <label className="text-xs text-zinc-300 block mb-1.5 font-medium">
                    Nama Anda / Username Roblox:
                  </label>
                  <input
                    type="text"
                    value={guestName}
                    onChange={(e) => setGuestName(e.target.value)}
                    placeholder="Contoh: Alex_RobloxDev"
                    className="w-full px-3.5 py-2 rounded-xl bg-black/50 border border-white/10 text-xs text-white placeholder-zinc-600 focus:border-white/40 focus:outline-none"
                    required
                  />
                </div>
              )}

              <div>
                <label className="text-xs text-zinc-300 block mb-1.5 font-medium">
                  Ulasan / Masukan Anda:
                </label>
                <textarea
                  rows={3}
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  placeholder="Tulis pendapat atau masukan Anda tentang tools Joverse Library..."
                  required
                  className="w-full px-3.5 py-2.5 rounded-xl bg-black/50 border border-white/10 text-xs text-white placeholder-zinc-600 focus:border-white/40 focus:outline-none resize-none"
                />
              </div>

              <button
                type="submit"
                disabled={isSyncing}
                className="btn-white w-full py-2.5 rounded-xl text-xs font-bold text-zinc-950 flex items-center justify-center gap-2 shadow-md cursor-pointer active:scale-95 transition-all disabled:opacity-50"
              >
                <Send className="w-3.5 h-3.5" />
                <span>
                  {isSyncing ? "Mengirim ke Discord..." : "Kirim Ulasan & Rating"}
                </span>
              </button>

              {submitted && (
                <div className="p-2.5 rounded-xl bg-white/10 border border-white/20 text-xs text-white flex items-center gap-2 animate-fadeIn">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span>
                    Ulasan berhasil diterbitkan di web &amp; dikirim ke Discord Webhook!
                  </span>
                </div>
              )}
            </form>
          </div>
        </div>

        {/* Right: Live Reviews + Discord Activity Log (7 Cols) */}
        <div className="lg:col-span-7 space-y-6">
          {/* Komentar & Ulasan Pengguna */}
          <div className="space-y-3.5">
            <div className="flex items-center justify-between pb-2 border-b border-white/5">
              <span className="text-xs font-mono uppercase tracking-wider text-zinc-400">
                Ulasan Pengguna Terbaru (Live)
              </span>
              <div className="flex items-center gap-1.5 text-xs text-zinc-500 font-mono">
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                <span>Sinkron Otomatis</span>
              </div>
            </div>

            {feedbacks.length === 0 ? (
              <div className="p-6 rounded-2xl bg-zinc-900/50 border border-dashed border-white/15 text-center space-y-1.5">
                <p className="text-xs font-semibold text-zinc-300">
                  Belum ada komentar masuk saat ini.
                </p>
                <p className="text-[11px] text-zinc-500">
                  Jadilah pengguna pertama yang mengirim komentar atau menekan tombol Like!
                </p>
              </div>
            ) : (
              <div className="space-y-3 max-h-[340px] overflow-y-auto pr-1 scrollbar-thin">
                {feedbacks.map((fb) => (
                  <div
                    key={fb.id}
                    className="p-4 rounded-2xl bg-zinc-900/70 border border-white/10 space-y-2 hover:border-white/20 transition-all"
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <div className="w-7 h-7 rounded-lg bg-black/60 border border-white/10 flex items-center justify-center text-xs font-bold text-white font-mono uppercase">
                          {fb.username.charAt(0)}
                        </div>
                        <div>
                          <div className="text-xs font-bold text-white leading-none">
                            {fb.username}
                          </div>
                          <div className="text-[10px] font-mono text-zinc-500 mt-0.5">
                            {fb.date}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-0.5 text-white">
                        {[1, 2, 3, 4, 5].map((star) => (
                          <Star
                            key={star}
                            className={`w-3 h-3 ${
                              star <= fb.rating
                                ? "fill-white text-white"
                                : "text-zinc-700"
                            }`}
                          />
                        ))}
                      </div>
                    </div>

                    <p className="text-xs text-zinc-300 leading-relaxed pl-9">
                      &ldquo;{fb.comment}&rdquo;
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Riwayat Like & Komentar Webhook Real-Time */}
          <div className="space-y-3">
            <div className="flex items-center justify-between pb-2 border-b border-white/5">
              <span className="text-xs font-mono uppercase tracking-wider text-zinc-400 flex items-center gap-1.5">
                <History className="w-3.5 h-3.5 text-zinc-300" />
                Riwayat Like &amp; Komentar (Webhook Sync)
              </span>
              <span className="text-[11px] font-mono text-zinc-500">
                {history.length} aktivitas
              </span>
            </div>

            {history.length === 0 ? (
              <div className="p-4 rounded-xl bg-zinc-900/40 border border-white/5 text-[11px] text-zinc-500 font-mono text-center">
                Belum ada riwayat Like atau Komentar yang tercatat ke Discord Webhook.
              </div>
            ) : (
              <div className="space-y-2 max-h-[200px] overflow-y-auto pr-1 scrollbar-thin">
                {history.slice(0, 15).map((ev) => (
                  <div
                    key={ev.id}
                    className="px-3.5 py-2.5 rounded-xl bg-zinc-900/60 border border-white/[0.07] flex items-center justify-between gap-3 text-xs"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span
                        className={`px-2 py-0.5 rounded-md text-[10px] font-mono font-bold uppercase shrink-0 ${
                          ev.type === "comment"
                            ? "bg-sky-500/15 text-sky-300 border border-sky-500/30"
                            : ev.type === "like"
                            ? "bg-emerald-500/15 text-emerald-300 border border-emerald-500/30"
                            : "bg-amber-500/15 text-amber-300 border border-amber-500/30"
                        }`}
                      >
                        {ev.type === "comment"
                          ? "KOMEN"
                          : ev.type === "like"
                          ? "LIKE"
                          : "UNLIKE"}
                      </span>
                      <div className="truncate text-zinc-300">
                        <strong className="text-white">{ev.username}</strong>
                        <span className="text-zinc-500 mx-1.5">&middot;</span>
                        <span className="text-zinc-400">{ev.detail}</span>
                      </div>
                    </div>
                    <span className="text-[10px] font-mono text-zinc-500 shrink-0 tabular-nums">
                      {formatHistoryTime(ev.timeIso)}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
};
