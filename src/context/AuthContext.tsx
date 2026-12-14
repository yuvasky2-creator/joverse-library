import React, { createContext, useContext, useState, useEffect, useCallback } from "react";

export type UserRole = "owner" | "admin";

export interface User {
  id: string;
  username: string;
  avatar: string;
  role: UserRole;
  createdAt: string;
}

export interface DiscordMemberProfile {
  id: string;
  username: string;
  globalName?: string;
  avatarUrl?: string;
}

export interface DiscordSessionState {
  configured: boolean;
  authenticated: boolean;
  isMember: boolean;
  user: DiscordMemberProfile | null;
}

interface AuthContextType {
  user: User | null;
  discordSession: DiscordSessionState;
  hasJoinedDiscord: boolean;
  discordUsername: string;
  isCheckingAuth: boolean;
  isVerifyingMembership: boolean;
  discordAuthNotice: string;
  clearDiscordAuthNotice: () => void;
  isAuthModalOpen: boolean;
  justEnteredTransition: boolean;
  triggerEntranceLoader: () => void;
  startDiscordOAuth: () => void;
  recheckDiscordMembership: () => Promise<boolean>;
  logoutDiscord: () => Promise<void>;
  openStaffLogin: () => void;
  closeAuthModal: () => void;
  loginStaff: (
    username: string,
    pass: string
  ) => Promise<{ success: boolean; role?: "owner" | "admin"; message?: string }>;
  logout: () => Promise<void>;
}

const EMPTY_DISCORD_SESSION: DiscordSessionState = {
  configured: true,
  authenticated: false,
  isMember: false,
  user: null,
};

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [user, setUser] = useState<User | null>(null);
  const [discordSession, setDiscordSession] =
    useState<DiscordSessionState>(EMPTY_DISCORD_SESSION);
  const [isCheckingAuth, setIsCheckingAuth] = useState<boolean>(true);
  const [isVerifyingMembership, setIsVerifyingMembership] =
    useState<boolean>(false);
  const [discordAuthNotice, setDiscordAuthNotice] = useState<string>("");
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [justEnteredTransition, setJustEnteredTransition] = useState(false);

  const clearDiscordAuthNotice = useCallback(() => setDiscordAuthNotice(""), []);

  const triggerEntranceLoader = useCallback(() => {
    setJustEnteredTransition(true);
    window.setTimeout(() => {
      setJustEnteredTransition(false);
    }, 850);
  }, []);

  // Bersihkan sisa cache autentikasi lama di browser agar akses murni mengikuti HttpOnly Cookie server
  useEffect(() => {
    try {
      localStorage.removeItem("joverse_user_session_v3");
      localStorage.removeItem("joverse_registered_users_v3");
      localStorage.removeItem("joverse_quota_v3");
      localStorage.removeItem("joverse_staff_session_v4");
      localStorage.removeItem("joverse_staff_config_v3");
      localStorage.removeItem("joverse_discord_joined_v1");
      localStorage.removeItem("joverse_discord_username");
    } catch {}
  }, []);

  // Sinkronisasi sesi Staf & Discord OAuth2 dari server saat load awal (dengan timeout aman agar tidak loading selamanya)
  useEffect(() => {
    let cancelled = false;
    const controller = new AbortController();
    const safetyTimeout = window.setTimeout(() => controller.abort(), 7000);

    const urlParams = new URLSearchParams(window.location.search);
    const oauthResult = urlParams.get("discord_auth");
    if (oauthResult) {
      if (oauthResult === "not_member") {
        setDiscordAuthNotice(
          "Akun Discord Anda berhasil terhubung, namun Anda belum bergabung (atau sudah keluar) dari server Discord Joverse Studio."
        );
      } else if (oauthResult === "cancelled") {
        setDiscordAuthNotice("Otorisasi Discord dibatalkan.");
      } else if (oauthResult === "state_mismatch" || oauthResult === "error" || oauthResult === "token_failed") {
        setDiscordAuthNotice(
          "Verifikasi Discord gagal. Silakan coba klik Verifikasi Discord kembali."
        );
      }
      urlParams.delete("discord_auth");
      const cleanSearch = urlParams.toString();
      const nextUrl =
        window.location.pathname +
        (cleanSearch ? `?${cleanSearch}` : "") +
        window.location.hash;
      window.history.replaceState(null, "", nextUrl);
    }

    const loadAuthSessions = async () => {
      try {
        const [staffRes, discRes] = await Promise.all([
          fetch("/api/auth/staff?action=session", {
            credentials: "same-origin",
            cache: "no-store",
            signal: controller.signal,
          }),
          fetch("/api/auth/discord?action=session", {
            credentials: "same-origin",
            cache: "no-store",
            signal: controller.signal,
          }),
        ]);

        if (!cancelled && staffRes.ok) {
          const staffJson = await staffRes.json();
          if (staffJson.authenticated && staffJson.user) {
            setUser(staffJson.user);
          }
        }

        if (!cancelled && discRes.ok) {
          const discJson = await discRes.json();
          setDiscordSession({
            configured: Boolean(discJson.configured),
            authenticated: Boolean(discJson.authenticated),
            isMember: Boolean(discJson.isMember),
            user: discJson.user || null,
          });
          if (oauthResult === "verified" && discJson.isMember) {
            triggerEntranceLoader();
          }
        }
      } catch {
        // Jika network gagal/timeout, hentikan loading state agar tidak infinite spinner
        if (!cancelled) {
          setDiscordSession((prev) => ({ ...prev, configured: false }));
        }
      } finally {
        window.clearTimeout(safetyTimeout);
        if (!cancelled) {
          setIsCheckingAuth(false);
        }
      }
    };

    loadAuthSessions();

    return () => {
      cancelled = true;
      window.clearTimeout(safetyTimeout);
      controller.abort();
    };
  }, [triggerEntranceLoader]);

  // Re-check membership berkala tiap 5 menit ketika tab aktif agar user yang keluar server terdeteksi
  useEffect(() => {
    if (!discordSession.authenticated) return;
    const timer = window.setInterval(async () => {
      if (document.hidden) return;
      try {
        const res = await fetch("/api/auth/discord?action=session", {
          credentials: "same-origin",
          cache: "no-store",
        });
        if (res.ok) {
          const json = await res.json();
          setDiscordSession({
            configured: Boolean(json.configured),
            authenticated: Boolean(json.authenticated),
            isMember: Boolean(json.isMember),
            user: json.user || null,
          });
          if (json.authenticated && !json.isMember) {
            setDiscordAuthNotice(
              "Keanggotaan server Discord Anda tidak lagi terdeteksi. Silakan bergabung kembali lalu cek ulang."
            );
          }
        }
      } catch {}
    }, 5 * 60 * 1000);

    return () => window.clearInterval(timer);
  }, [discordSession.authenticated]);

  const startDiscordOAuth = () => {
    setIsVerifyingMembership(true);
    window.location.href = "/api/auth/discord?action=login";
  };

  const recheckDiscordMembership = async (): Promise<boolean> => {
    setIsVerifyingMembership(true);
    setDiscordAuthNotice("");
    try {
      const res = await fetch("/api/auth/discord?action=recheck", {
        credentials: "same-origin",
        cache: "no-store",
      });
      if (!res.ok) {
        setDiscordAuthNotice("Gagal menghubungi server verifikasi Discord.");
        return false;
      }
      const json = await res.json();
      setDiscordSession({
        configured: Boolean(json.configured),
        authenticated: Boolean(json.authenticated),
        isMember: Boolean(json.isMember),
        user: json.user || null,
      });
      if (json.isMember) {
        triggerEntranceLoader();
        return true;
      }
      setDiscordAuthNotice(
        json.authenticated
          ? "Anda masih terdeteksi belum berada di server Discord Joverse Studio. Pastikan sudah bergabung lalu coba lagi."
          : "Sesi Discord belum aktif. Silakan klik Verifikasi dengan Discord."
      );
      return false;
    } catch {
      setDiscordAuthNotice("Koneksi terputus saat mengecek keanggotaan Discord.");
      return false;
    } finally {
      setIsVerifyingMembership(false);
    }
  };

  const logoutDiscord = async () => {
    try {
      await fetch("/api/auth/discord?action=logout", {
        method: "POST",
        credentials: "same-origin",
      });
    } catch {}
    setDiscordSession((prev) => ({
      ...prev,
      authenticated: false,
      isMember: false,
      user: null,
    }));
    setDiscordAuthNotice("");
  };

  const openStaffLogin = () => setIsAuthModalOpen(true);
  const closeAuthModal = () => setIsAuthModalOpen(false);

  const loginStaff = async (username: string, pass: string) => {
    try {
      const res = await fetch("/api/auth/staff?action=login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({ username: username.trim(), password: pass.trim() }),
      });
      const json = await res.json();
      if (res.ok && json.success && json.user) {
        setUser(json.user);
        setIsAuthModalOpen(false);
        triggerEntranceLoader();
        return { success: true, role: json.user.role as UserRole };
      }
      return {
        success: false,
        message:
          json.message ||
          "Username atau Password staf salah! Akses login khusus Owner & Admin.",
      };
    } catch {
      return {
        success: false,
        message: "Gagal terhubung ke server autentikasi staf.",
      };
    }
  };

  const logout = async () => {
    try {
      await fetch("/api/auth/staff?action=logout", {
        method: "POST",
        credentials: "same-origin",
      });
    } catch {}
    setUser(null);
  };

  const hasJoinedDiscord = Boolean(
    user || (discordSession.authenticated && discordSession.isMember)
  );
  const discordUsername =
    discordSession.user?.globalName || discordSession.user?.username || "";

  return (
    <AuthContext.Provider
      value={{
        user,
        discordSession,
        hasJoinedDiscord,
        discordUsername,
        isCheckingAuth,
        isVerifyingMembership,
        discordAuthNotice,
        clearDiscordAuthNotice,
        isAuthModalOpen,
        justEnteredTransition,
        triggerEntranceLoader,
        startDiscordOAuth,
        recheckDiscordMembership,
        logoutDiscord,
        openStaffLogin,
        closeAuthModal,
        loginStaff,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
};
