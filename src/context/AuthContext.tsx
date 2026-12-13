import React, { createContext, useContext, useState, useEffect } from "react";

export type UserRole = "owner" | "admin";

export interface User {
  id: string;
  username: string;
  avatar: string;
  role: UserRole;
  createdAt: string;
}

interface AuthContextType {
  user: User | null;
  hasJoinedDiscord: boolean;
  discordUsername: string;
  isAuthModalOpen: boolean;
  justEnteredTransition: boolean;
  triggerEntranceLoader: () => void;
  completeDiscordJoin: (username?: string) => void;
  openStaffLogin: () => void;
  closeAuthModal: () => void;
  loginStaff: (
    username: string,
    pass: string
  ) => { success: boolean; role?: "owner" | "admin"; message?: string };
  logout: () => void;
  updateStaffCredentials: (newOwnerPass?: string, newAdminPass?: string) => boolean;
}

// Default Staff Accounts (Hanya Owner & Admin yang bisa login ke Portal Staf)
export const DEFAULT_STAFF_CONFIG = {
  owner: {
    username: "Joverse Studio",
    password: "Joverse110707",
  },
  admin: {
    username: "Admin Joverse",
    password: "Admin110707",
  },
};

const STAFF_SESSION_KEY = "joverse_staff_session_v4";
const DISCORD_JOIN_KEY = "joverse_discord_joined_v1";
const DISCORD_NAME_KEY = "joverse_discord_username";

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [user, setUser] = useState<User | null>(() => {
    try {
      const saved = localStorage.getItem(STAFF_SESSION_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed?.role === "owner" || parsed?.role === "admin") {
          return parsed;
        }
      }
      return null;
    } catch {
      return null;
    }
  });

  const [hasJoinedDiscord, setHasJoinedDiscord] = useState<boolean>(() => {
    try {
      return localStorage.getItem(DISCORD_JOIN_KEY) === "true";
    } catch {
      return false;
    }
  });

  const [discordUsername, setDiscordUsername] = useState<string>(() => {
    try {
      return localStorage.getItem(DISCORD_NAME_KEY) || "";
    } catch {
      return "";
    }
  });

  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [justEnteredTransition, setJustEnteredTransition] = useState(false);

  // Clean legacy regular-user registration caches
  useEffect(() => {
    try {
      localStorage.removeItem("joverse_user_session_v3");
      localStorage.removeItem("joverse_registered_users_v3");
      localStorage.removeItem("joverse_quota_v3");
    } catch {}
  }, []);

  useEffect(() => {
    if (user) {
      localStorage.setItem(STAFF_SESSION_KEY, JSON.stringify(user));
    } else {
      localStorage.removeItem(STAFF_SESSION_KEY);
    }
  }, [user]);

  const triggerEntranceLoader = () => {
    setJustEnteredTransition(true);
    window.setTimeout(() => {
      setJustEnteredTransition(false);
    }, 850);
  };

  const completeDiscordJoin = (username?: string) => {
    const cleanName = (username || "").trim();
    if (cleanName) {
      setDiscordUsername(cleanName);
      localStorage.setItem(DISCORD_NAME_KEY, cleanName);
    }
    setHasJoinedDiscord(true);
    localStorage.setItem(DISCORD_JOIN_KEY, "true");
    triggerEntranceLoader();
  };

  const openStaffLogin = () => setIsAuthModalOpen(true);
  const closeAuthModal = () => setIsAuthModalOpen(false);

  const getStaffConfig = () => {
    try {
      const raw = localStorage.getItem("joverse_staff_config_v3");
      if (raw) return JSON.parse(raw);
    } catch {
      // fallback
    }
    return DEFAULT_STAFF_CONFIG;
  };

  const loginStaff = (username: string, pass: string) => {
    const u = username.trim();
    const p = pass.trim();
    const staff = getStaffConfig();

    if (u === staff.owner.username && p === staff.owner.password) {
      const ownerUser: User = {
        id: "owner_joverse_001",
        username: staff.owner.username,
        avatar: "/joverse-library-logo.png",
        role: "owner",
        createdAt: new Date().toISOString(),
      };
      setUser(ownerUser);
      setHasJoinedDiscord(true);
      localStorage.setItem(DISCORD_JOIN_KEY, "true");
      setIsAuthModalOpen(false);
      triggerEntranceLoader();
      return { success: true, role: "owner" as const };
    }

    if (u === staff.admin.username && p === staff.admin.password) {
      const adminUser: User = {
        id: "admin_joverse_002",
        username: staff.admin.username,
        avatar: "/joverse-library-logo.png",
        role: "admin",
        createdAt: new Date().toISOString(),
      };
      setUser(adminUser);
      setHasJoinedDiscord(true);
      localStorage.setItem(DISCORD_JOIN_KEY, "true");
      setIsAuthModalOpen(false);
      triggerEntranceLoader();
      return { success: true, role: "admin" as const };
    }

    return {
      success: false,
      message:
        "Username atau Password staf salah! Akses login khusus Owner & Admin Joverse Studio.",
    };
  };

  const logout = () => {
    setUser(null);
  };

  const updateStaffCredentials = (
    newOwnerPass?: string,
    newAdminPass?: string
  ): boolean => {
    try {
      const staff = getStaffConfig();
      if (newOwnerPass && newOwnerPass.length >= 6) {
        staff.owner.password = newOwnerPass;
      }
      if (newAdminPass && newAdminPass.length >= 6) {
        staff.admin.password = newAdminPass;
      }
      localStorage.setItem("joverse_staff_config_v3", JSON.stringify(staff));
      return true;
    } catch {
      return false;
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        hasJoinedDiscord,
        discordUsername,
        isAuthModalOpen,
        justEnteredTransition,
        triggerEntranceLoader,
        completeDiscordJoin,
        openStaffLogin,
        closeAuthModal,
        loginStaff,
        logout,
        updateStaffCredentials,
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
