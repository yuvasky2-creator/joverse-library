import React, { useState } from "react";
import { useAuth } from "@/context/AuthContext";
import { getSiteConfig } from "@/config/siteConfig";
import {
  ExternalLink,
  CheckCircle2,
  ArrowRight,
  Lock,
  Sparkles,
  User,
} from "lucide-react";

/**
 * DiscordGateModal
 * Pemberitahuan awal wajib saat masuk website untuk bergabung ke server Discord resmi
 * Joverse Studio (https://discord.gg/BrRNSzxTEW) menggunakan akun Discord pengguna,
 * sekaligus opsional login cepat untuk Owner / Admin.
 */
export const DiscordGateModal: React.FC = () => {
  const {
    user,
    hasJoinedDiscord,
    discordUsername,
    completeDiscordJoin,
    openStaffLogin,
  } = useAuth();

  const config = getSiteConfig();
  const discordInvite =
    config.branding.discordInvite || "https://discord.gg/BrRNSzxTEW";

  const [usernameInput, setUsernameInput] = useState(discordUsername || "");
  const [clickedInvite, setClickedInvite] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  // Jangan tampilkan jika pengguna sudah join atau sudah login sebagai Owner/Admin
  if (hasJoinedDiscord || user) return null;

  const handleOpenDiscord = () => {
    window.open(discordInvite, "_blank", "noopener,noreferrer");
    setClickedInvite(true);
    setErrorMsg("");
  };

  const handleEnterWebsite = (e: React.FormEvent) => {
    e.preventDefault();
    if (!clickedInvite && !usernameInput.trim()) {
      setErrorMsg(
        "Silakan klik tombol 'Join Server Discord' atau masukkan Username Discord Anda terlebih dahulu."
      );
      return;
    }
    completeDiscordJoin(usernameInput.trim() || "Anggota Discord");
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="discord-gate-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#050507]/85 backdrop-blur-xl animate-fadeIn overflow-y-auto"
    >
      <div className="relative w-full max-w-lg rounded-3xl bg-zinc-950/95 border border-white/15 shadow-[0_32px_100px_rgba(0,0,0,0.9)] overflow-hidden text-left my-auto">
        {/* Top Glowing Accent Bar */}
        <div className="h-1 w-full bg-gradient-to-r from-[#5865F2] via-white to-emerald-400" />

        {/* Header */}
        <div className="p-6 pb-5 border-b border-white/[0.08] bg-zinc-900/60 flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-black/70 p-1.5 border border-white/20 shrink-0 flex items-center justify-center shadow-lg">
            <img
              src={config.branding.logoUrl || "/joverse-library-logo.png"}
              alt="Joverse Studio"
              className="w-full h-full object-contain"
            />
          </div>
          <div className="min-w-0">
            <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#5865F2]/15 border border-[#5865F2]/35 text-[10px] font-mono font-bold text-[#a5b4fc] mb-1">
              <Sparkles className="w-3 h-3" />
              <span>KOMUNITAS RESMI ROBLOX STUDIO</span>
            </div>
            <h2
              id="discord-gate-title"
              className="text-lg sm:text-xl font-extrabold text-white font-['Sora'] tracking-tight"
            >
              Gabung Server Discord Joverse
            </h2>
          </div>
        </div>

        {/* Body */}
        <form onSubmit={handleEnterWebsite} className="p-6 space-y-5">
          <p className="text-xs sm:text-sm text-zinc-300 leading-relaxed">
            Selamat datang di <strong className="text-white">JOVERSE LIBRARY</strong>. Sebelum mengakses Audio Bypass, 9-Band Editor, Showcase Gallery, dan Layanan Pembuatan Map secara gratis tanpa batasan, silakan bergabung terlebih dahulu ke server Discord resmi kami menggunakan akun Discord Anda.
          </p>

          {/* Step 1: Join Discord Button */}
          <div className="p-4 rounded-2xl bg-[#5865F2]/10 border border-[#5865F2]/30 space-y-3">
            <div className="flex items-center justify-between text-[11px] font-mono text-zinc-300">
              <span>LANGKAH 1 &middot; SERVER DISCORD RESMI</span>
              {clickedInvite && (
                <span className="text-emerald-400 font-bold flex items-center gap-1">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  Link Dibuka
                </span>
              )}
            </div>

            <button
              type="button"
              onClick={handleOpenDiscord}
              className="w-full py-3 px-4 rounded-xl bg-[#5865F2] hover:bg-[#4752c4] text-white font-bold text-xs sm:text-sm flex items-center justify-center gap-2.5 shadow-lg shadow-[#5865F2]/25 transition-all active:scale-98 cursor-pointer"
            >
              <svg className="w-4 h-4 fill-current shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                <path d="M20.317 4.37a19.791 19.791 0 0 0-4.885-1.515.074.074 0 0 0-.079.037c-.21.375-.444.864-.608 1.25a18.27 18.27 0 0 0-5.487 0 12.64 12.64 0 0 0-.617-1.25.077.077 0 0 0-.079-.037A19.736 19.736 0 0 0 3.677 4.37a.07.07 0 0 0-.032.027C.533 9.046-.32 13.58.099 18.057a.082.082 0 0 0 .031.057 19.9 19.9 0 0 0 5.993 3.03.078.078 0 0 0 .084-.028c.462-.63.874-1.295 1.226-1.994.021-.041.001-.09-.041-.106a13.107 13.107 0 0 1-1.872-.892.077.077 0 0 1-.008-.128 10.2 10.2 0 0 0 .372-.292.074.074 0 0 1 .077-.01c3.929 1.793 8.18 1.793 12.061 0a.074.074 0 0 1 .078.01c.12.098.246.198.373.292a.077.077 0 0 1-.006.127 12.299 12.299 0 0 1-1.873.894.077.077 0 0 0-.041.107c.36.698.772 1.362 1.225 1.993a.076.076 0 0 0 .084.028 19.839 19.839 0 0 0 6.002-3.03.077.077 0 0 0 .032-.054c.5-5.177-.838-9.674-3.549-13.66a.061.061 0 0 0-.031-.028zM8.02 15.33c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.956-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.956 2.418-2.157 2.418zm7.975 0c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.955-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.946 2.418-2.157 2.418z" />
              </svg>
              <span>Join Server Discord Sekarang</span>
              <ExternalLink className="w-3.5 h-3.5 opacity-80" />
            </a>
            <div className="text-[11px] font-mono text-zinc-400 text-center">
              Link resmi: <span className="text-white">{discordInvite}</span>
            </div>
          </div>

          {/* Step 2: Discord Username */}
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-zinc-300 flex items-center gap-1.5">
              <User className="w-3.5 h-3.5 text-zinc-400" />
              <span>Username Akun Discord Anda:</span>
            </label>
            <input
              type="text"
              value={usernameInput}
              onChange={(e) => setUsernameInput(e.target.value)}
              placeholder="Contoh: joverse_dev (digunakan saat Like & Komentar)"
              className="w-full px-3.5 py-2.5 rounded-xl bg-black/60 border border-white/15 text-xs text-white placeholder-zinc-500 focus:border-white/45 focus:outline-none"
            />
          </div>

          {errorMsg && (
            <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/30 text-xs text-amber-200">
              {errorMsg}
            </div>
          )}

          {/* Submit Entrance */}
          <button
            type="submit"
            className="btn-white w-full py-3.5 rounded-xl text-zinc-950 font-bold text-xs sm:text-sm flex items-center justify-center gap-2 shadow-xl active:scale-98 transition-all cursor-pointer"
          >
            <span>Saya Sudah Join Discord &mdash; Masuk ke Website</span>
            <ArrowRight className="w-4 h-4" />
          </button>

          {/* Discreet Staff Login Link */}
          <div className="pt-3 border-t border-white/[0.06] flex items-center justify-between text-[11px] text-zinc-500">
            <span>Khusus pengelola studio:</span>
            <button
              type="button"
              onClick={openStaffLogin}
              className="inline-flex items-center gap-1.5 text-zinc-300 hover:text-white font-mono font-semibold cursor-pointer transition-colors"
            >
              <Lock className="w-3 h-3" />
              <span>Login Owner / Admin</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
