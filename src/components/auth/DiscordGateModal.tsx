import React from "react";
import { useAuth } from "@/context/AuthContext";
import { getSiteConfig } from "@/config/siteConfig";
import {
  ExternalLink,
  Lock,
  Sparkles,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  Loader2,
  LogOut,
} from "lucide-react";

/**
 * DiscordGateModal
 * Verifikasi Keanggotaan Server Discord resmi Joverse Studio (https://discord.gg/BrRNSzxTEW)
 * menggunakan Discord OAuth2 + pengecekan server member di backend (HttpOnly Signed Cookie).
 */
export const DiscordGateModal: React.FC = () => {
  const {
    hasJoinedDiscord,
    discordSession,
    isCheckingAuth,
    isVerifyingMembership,
    discordAuthNotice,
    startDiscordOAuth,
    recheckDiscordMembership,
    logoutDiscord,
    openStaffLogin,
  } = useAuth();

  const config = getSiteConfig();
  const discordInvite =
    config.branding.discordInvite || "https://discord.gg/BrRNSzxTEW";

  // Jika sedang cek sesi awal atau user sudah terverifikasi member / staf, jangan tampilkan modal gate
  if (isCheckingAuth || hasJoinedDiscord) return null;

  const showNotMemberState =
    discordSession.configured &&
    discordSession.authenticated &&
    !discordSession.isMember;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="discord-gate-title"
      className="fixed inset-0 z-40 flex items-center justify-center p-4 bg-[#050507]/75 backdrop-blur-xl animate-modalOverlayIn overflow-y-auto"
    >
      <div className="relative w-full max-w-lg rounded-3xl bg-zinc-950/90 border border-white/15 shadow-[0_32px_100px_rgba(0,0,0,0.92)] overflow-hidden text-left my-auto animate-modalCardIn">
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
              <span>VERIFIKASI DISCORD OAUTH2 RESMI</span>
            </div>
            <h2
              id="discord-gate-title"
              className="text-lg sm:text-xl font-extrabold text-white font-['Sora'] tracking-tight"
            >
              Verifikasi Member Discord Joverse
            </h2>
          </div>
        </div>

        {/* Body */}
        <div className="p-6 space-y-5">
          {!discordSession.configured ? (
            /* Konfigurasi OAuth2 di Vercel belum diisi */
            <div className="space-y-4">
              <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/30 flex items-start gap-3 text-xs text-amber-100 leading-relaxed">
                <ShieldAlert className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
                <div className="space-y-1.5">
                  <div className="font-bold text-amber-300">
                    Discord OAuth2 Belum Dikonfigurasi di Server
                  </div>
                  <p>
                    Sistem verifikasi mewajibkan <strong>DISCORD_CLIENT_ID</strong>,{" "}
                    <strong>DISCORD_CLIENT_SECRET</strong>, dan{" "}
                    <strong>DISCORD_GUILD_ID</strong> disetel pada Environment Variables Vercel agar tidak bisa dilewati secara manual.
                  </p>
                </div>
              </div>

              <a
                href={discordInvite}
                target="_blank"
                rel="noreferrer"
                className="w-full py-3 px-4 rounded-xl bg-[#5865F2] hover:bg-[#4752c4] text-white font-bold text-xs sm:text-sm flex items-center justify-center gap-2 shadow-lg transition-all"
              >
                <span>Join Server Discord Joverse Studio</span>
                <ExternalLink className="w-4 h-4" />
              </a>
            </div>
          ) : showNotMemberState ? (
            /* Akun Discord sudah login via OAuth2, tapi belum join / keluar server */
            <div className="space-y-4">
              <div className="p-4 rounded-2xl bg-zinc-900 border border-white/10 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <img
                    src={
                      discordSession.user?.avatarUrl ||
                      "/joverse-library-logo.png"
                    }
                    alt={discordSession.user?.username || "Discord Avatar"}
                    className="w-10 h-10 rounded-full border border-white/20 object-cover shrink-0"
                  />
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-white truncate">
                      {discordSession.user?.globalName ||
                        discordSession.user?.username}
                    </div>
                    <div className="text-[11px] font-mono text-zinc-400 truncate">
                      @{discordSession.user?.username}
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={logoutDiscord}
                  className="p-2 rounded-lg bg-white/5 hover:bg-white/10 text-zinc-400 hover:text-white transition-colors cursor-pointer"
                  title="Ganti akun Discord"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </div>

              <div className="p-4 rounded-2xl bg-rose-500/10 border border-rose-500/30 flex items-start gap-3 text-xs text-rose-200 leading-relaxed">
                <ShieldAlert className="w-5 h-5 text-rose-400 shrink-0 mt-0.5" />
                <div>
                  <div className="font-bold text-rose-300">
                    Anda Belum Terdeteksi di Server Discord Resmi
                  </div>
                  <p className="mt-1">
                    Silakan klik tombol <strong>Join Server Discord</strong> di bawah terlebih dahulu, lalu tekan tombol <strong>Cek Ulang Keanggotaan</strong> untuk membuka seluruh fitur website.
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <a
                  href={discordInvite}
                  target="_blank"
                  rel="noreferrer"
                  className="py-3 px-4 rounded-xl bg-[#5865F2] hover:bg-[#4752c4] text-white font-bold text-xs flex items-center justify-center gap-2 shadow-lg transition-all"
                >
                  <span>1. Join Server Discord</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>

                <button
                  type="button"
                  disabled={isVerifyingMembership}
                  onClick={recheckDiscordMembership}
                  className="btn-white py-3 px-4 rounded-xl text-zinc-950 font-bold text-xs flex items-center justify-center gap-2 shadow-lg cursor-pointer disabled:opacity-60"
                >
                  {isVerifyingMembership ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <RefreshCw className="w-3.5 h-3.5" />
                  )}
                  <span>
                    {isVerifyingMembership
                      ? "Memeriksa Server..."
                      : "2. Cek Ulang Keanggotaan"}
                  </span>
                </button>
              </div>
            </div>
          ) : (
            /* Pengunjung baru: Join Server + Verifikasi OAuth2 */
            <div className="space-y-4">
              <p className="text-xs sm:text-sm text-zinc-300 leading-relaxed">
                Untuk mengakses <strong>Audio Bypass &amp; Manual Editor Gratis Tanpa Batas</strong>, Gallery Showcase, dan Portofolio, bergabunglah ke server Discord resmi Joverse Studio lalu verifikasi akun Discord Anda via OAuth2.
              </p>

              {/* Step 1: Join Server Discord */}
              <div className="p-4 rounded-2xl bg-zinc-900/80 border border-white/10 space-y-2.5">
                <div className="text-[11px] font-mono text-zinc-400">
                  LANGKAH 1 &middot; GABUNG SERVER DISCORD RESMI
                </div>
                <a
                  href={discordInvite}
                  target="_blank"
                  rel="noreferrer"
                  className="w-full py-3 px-4 rounded-xl bg-white/[0.08] hover:bg-white/[0.14] border border-white/15 text-white font-bold text-xs flex items-center justify-center gap-2 transition-all"
                >
                  <span>Join Server Discord (discord.gg/BrRNSzxTEW)</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>

              {/* Step 2: Verifikasi Discord OAuth2 */}
              <div className="p-4 rounded-2xl bg-[#5865F2]/10 border border-[#5865F2]/30 space-y-2.5">
                <div className="text-[11px] font-mono text-[#a5b4fc]">
                  LANGKAH 2 &middot; VERIFIKASI KEANGGOTAAN OTOMATIS
                </div>
                <button
                  type="button"
                  disabled={isVerifyingMembership}
                  onClick={startDiscordOAuth}
                  className="w-full py-3.5 px-4 rounded-xl bg-[#5865F2] hover:bg-[#4752c4] text-white font-bold text-xs sm:text-sm flex items-center justify-center gap-2.5 shadow-lg shadow-[#5865F2]/25 transition-all active:scale-98 cursor-pointer disabled:opacity-60"
                >
                  {isVerifyingMembership ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Menghubungkan Discord OAuth2...</span>
                    </>
                  ) : (
                    <>
                      <ShieldCheck className="w-4 h-4" />
                      <span>Verifikasi dengan Akun Discord</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          )}

          {discordAuthNotice && (
            <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/30 text-xs text-amber-200 leading-relaxed">
              {discordAuthNotice}
            </div>
          )}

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
        </div>
      </div>
    </div>
  );
};
