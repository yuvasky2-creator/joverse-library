import React, { useState } from "react";
import { useAuth } from "@/context/AuthContext";
import {
  Lock,
  User,
  Key,
  AlertCircle,
  ExternalLink,
  Shield,
  Loader2,
} from "lucide-react";
import { getSiteConfig } from "@/config/siteConfig";

/**
 * StaffAuthModal (exported as DiscordAuthModal for import compatibility)
 * Login server-side khusus Owner & Admin Joverse Studio via /api/auth/staff.
 */
export const DiscordAuthModal: React.FC = () => {
  const { isAuthModalOpen, closeAuthModal, loginStaff } = useAuth();

  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [errorMsg, setErrorMsg] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const config = getSiteConfig();

  if (!isAuthModalOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;
    setErrorMsg("");
    setIsSubmitting(true);

    const res = await loginStaff(username, password);
    setIsSubmitting(false);

    if (!res.success) {
      setErrorMsg(res.message || "Kredensial Owner / Admin salah!");
    } else {
      setUsername("");
      setPassword("");
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-md animate-modalOverlayIn"
      onClick={closeAuthModal}
    >
      <div
        className="relative w-full max-w-md rounded-2xl bg-[#0e0e11]/95 border border-white/15 shadow-[0_24px_70px_rgba(0,0,0,0.85)] overflow-hidden text-left animate-modalCardIn"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Top Banner */}
        <div className="p-5 bg-zinc-900/90 border-b border-white/10 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-black/50 p-1 border border-white/20 flex items-center justify-center shrink-0">
              <img
                src={config.branding.logoUrl || "/joverse-library-logo.png"}
                alt="Joverse Studio Logo"
                className="w-full h-full object-contain"
              />
            </div>
            <div>
              <h2 className="text-sm font-black text-white tracking-wide font-['Sora'] flex items-center gap-1.5">
                <Shield className="w-3.5 h-3.5 text-emerald-400" />
                <span>PORTAL OWNER &amp; ADMIN</span>
              </h2>
              <p className="text-[10px] text-zinc-400 font-mono">
                Autentikasi server terenkripsi JOVERSE LIBRARY
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={closeAuthModal}
            className="text-zinc-400 hover:text-white text-base font-bold p-1 cursor-pointer transition-colors"
            aria-label="Tutup modal login"
          >
            ✕
          </button>
        </div>

        {/* Form Body */}
        <div className="p-6 space-y-4">
          <div className="p-3 rounded-xl bg-white/[0.04] border border-white/10 text-[11px] text-zinc-300 leading-relaxed">
            Pengguna umum tidak perlu mendaftar akun. Login ini khusus untuk <strong className="text-white">Owner &amp; Admin Joverse Studio</strong> mengelola Gallery &amp; Konfigurasi Web.
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1">
              <label className="text-xs font-semibold text-zinc-300 flex items-center gap-1.5">
                <User className="w-3.5 h-3.5 text-zinc-400" />
                <span>Username Staf:</span>
              </label>
              <input
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="Masukkan Username Owner / Admin"
                className="w-full px-3.5 py-2.5 rounded-xl bg-black/60 border border-white/10 text-xs text-white placeholder-zinc-600 focus:border-white/40 focus:outline-none"
                required
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs font-semibold text-zinc-300 flex items-center gap-1.5">
                <Key className="w-3.5 h-3.5 text-zinc-400" />
                <span>Password Staf:</span>
              </label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••••••"
                className="w-full px-3.5 py-2.5 rounded-xl bg-black/60 border border-white/10 text-xs text-white placeholder-zinc-600 focus:border-white/40 focus:outline-none"
                required
              />
            </div>

            {errorMsg && (
              <div className="p-2.5 rounded-xl bg-red-950/40 border border-red-500/30 text-red-300 text-xs flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{errorMsg}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={isSubmitting}
              className="btn-white w-full py-3 rounded-xl text-zinc-950 font-bold text-xs uppercase tracking-wider shadow-lg active:scale-98 transition-all cursor-pointer flex items-center justify-center gap-2 disabled:opacity-60"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Memverifikasi Staf...</span>
                </>
              ) : (
                <>
                  <Lock className="w-4 h-4" />
                  <span>Masuk Portal Staf</span>
                </>
              )}
            </button>
          </form>

          <div className="pt-4 border-t border-white/5 flex items-center justify-between gap-3">
            <div className="text-[11px] text-zinc-400">Komunitas resmi Roblox:</div>
            <a
              href={config.branding.discordInvite}
              target="_blank"
              rel="noreferrer"
              className="px-3 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-white font-semibold text-[11px] flex items-center gap-1.5 transition-all cursor-pointer shrink-0"
            >
              <span>Join Server Discord</span>
              <ExternalLink className="w-3 h-3 text-zinc-400" />
            </a>
          </div>
        </div>
      </div>
    </div>
  );
};
