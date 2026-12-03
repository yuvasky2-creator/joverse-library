/**
 * Global Real-Time Analytics & Stats Service
 * Menghubungkan client dengan /api/stats, /api/track, dan /api/heartbeat
 * Tanpa angka palsu — seluruh metrik dimulai dari 0 riil.
 */

export type ServerHealthStatus = "online" | "degraded" | "offline";

export interface LiveGlobalStats {
  totalVisits: number;
  uniqueVisitors: number;
  activeUsers: number;
  returningUsers: number;
  totalToolUsage: number;
  toolsBreakdown: {
    bypass: number;
    editor: number;
  };
  dailyUsage: { date?: string; day: string; count: number }[];
  recentEvents: {
    id: string;
    time: string;
    timestamp?: string;
    event: string;
    toolId?: "bypass" | "editor";
    user: string;
  }[];
  storageMode?: "redis" | "memory";
}

export interface LiveStatsFetchResult {
  stats: LiveGlobalStats;
  serverStatus: ServerHealthStatus;
  latencyMs: number | null;
  error: string | null;
  lastSyncedAt: number | null;
}

const VISITOR_STORAGE_KEY = "joverse_visitor_uid";
const SESSION_STORAGE_ID_KEY = "joverse_session_uid";
const SESSION_TRACKED_KEY = "joverse_tracked_visit_session_v2";

export const EMPTY_GLOBAL_STATS: LiveGlobalStats = {
  totalVisits: 0,
  uniqueVisitors: 0,
  activeUsers: 0,
  returningUsers: 0,
  totalToolUsage: 0,
  toolsBreakdown: {
    bypass: 0,
    editor: 0,
  },
  dailyUsage: [
    { day: "Sen", count: 0 },
    { day: "Sel", count: 0 },
    { day: "Rab", count: 0 },
    { day: "Kam", count: 0 },
    { day: "Jum", count: 0 },
    { day: "Sab", count: 0 },
    { day: "Min", count: 0 },
  ],
  recentEvents: [],
};

function getOrCreateVisitorId(): string {
  try {
    let vid = localStorage.getItem(VISITOR_STORAGE_KEY);
    if (!vid || !/^[a-zA-Z0-9_-]{6,64}$/.test(vid)) {
      vid = `v_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
      localStorage.setItem(VISITOR_STORAGE_KEY, vid);
    }
    return vid;
  } catch {
    return `v_anon_${Math.random().toString(36).slice(2, 10)}`;
  }
}

function getOrCreateSessionId(): string {
  try {
    let sid = sessionStorage.getItem(SESSION_STORAGE_ID_KEY);
    if (!sid) {
      sid = `s_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
      sessionStorage.setItem(SESSION_STORAGE_ID_KEY, sid);
    }
    return sid;
  } catch {
    return `s_anon_${Math.random().toString(36).slice(2, 10)}`;
  }
}

let cachedResult: LiveStatsFetchResult | null = null;
let lastFetchAt = 0;

export class GlobalStatsService {
  /**
   * Catat kunjungan halaman sekali per sesi tab browser.
   */
  static async trackPageView(): Promise<void> {
    try {
      const alreadyTracked = sessionStorage.getItem(SESSION_TRACKED_KEY);
      if (alreadyTracked) return;

      const visitorId = getOrCreateVisitorId();
      const sessionId = getOrCreateSessionId();
      sessionStorage.setItem(SESSION_TRACKED_KEY, "1");

      await fetch("/api/track", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: "page_view",
          visitorId,
          sessionId,
        }),
      });
    } catch {
      // Ignore silent network error; session flag prevents retry loops
    }
  }

  /**
   * Kirim heartbeat sesi aktif (TTL 75 detik di backend).
   */
  static async sendHeartbeat(): Promise<number | null> {
    if (typeof document !== "undefined" && document.hidden) return null;
    try {
      const res = await fetch("/api/heartbeat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          visitorId: getOrCreateVisitorId(),
          sessionId: getOrCreateSessionId(),
        }),
      });
      if (!res.ok) return null;
      const json = await res.json();
      return typeof json.activeUsers === "number" ? json.activeUsers : null;
    } catch {
      return null;
    }
  }

  /**
   * Catat eksekusi tool yang benar-benar berhasil selesai (Bypass / Editor saja).
   */
  static async trackToolUsage(
    toolId: "bypass" | "editor",
    details?: string,
    username?: string
  ): Promise<void> {
    try {
      await fetch("/api/track", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: "tool_execution",
          toolId,
          details,
          username: username || "Developer",
          visitorId: getOrCreateVisitorId(),
          sessionId: getOrCreateSessionId(),
        }),
      });
    } catch {
      // Ignore silent network error
    }
  }

  /**
   * Ambil statistik riil + health check latensi server secara jujur.
   */
  static async getLiveStats(forceRefresh = false): Promise<LiveStatsFetchResult> {
    const now = Date.now();
    if (!forceRefresh && cachedResult && now - lastFetchAt < 5000) {
      return cachedResult;
    }

    const start = typeof performance !== "undefined" ? performance.now() : Date.now();
    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 8000);

      const res = await fetch(`/api/stats?_t=${Date.now()}`, {
        headers: { Accept: "application/json" },
        cache: "no-store",
        signal: controller.signal,
      });
      clearTimeout(timeout);

      const latencyMs = Math.max(
        1,
        Math.round(
          (typeof performance !== "undefined" ? performance.now() : Date.now()) - start
        )
      );

      if (!res.ok) {
        throw new Error(`HTTP ${res.status}`);
      }

      const json = await res.json();
      if (!json || !json.data) {
        throw new Error("Format respons server tidak valid");
      }

      const serverStatus: ServerHealthStatus =
        json.status === "degraded" || latencyMs > 1200 ? "degraded" : "online";

      const result: LiveStatsFetchResult = {
        stats: {
          totalVisits: Number(json.data.totalVisits || 0),
          uniqueVisitors: Number(json.data.uniqueVisitors || 0),
          activeUsers: Number(json.data.activeUsers || 0),
          returningUsers: Number(json.data.returningUsers || 0),
          totalToolUsage: Number(json.data.totalToolUsage || 0),
          toolsBreakdown: {
            bypass: Number(json.data.toolsBreakdown?.bypass || 0),
            editor: Number(json.data.toolsBreakdown?.editor || 0),
          },
          dailyUsage: Array.isArray(json.data.dailyUsage)
            ? json.data.dailyUsage
            : EMPTY_GLOBAL_STATS.dailyUsage,
          recentEvents: Array.isArray(json.data.recentEvents)
            ? json.data.recentEvents
            : [],
          storageMode: json.data.storageMode,
        },
        serverStatus,
        latencyMs,
        error: null,
        lastSyncedAt: Date.now(),
      };

      cachedResult = result;
      lastFetchAt = Date.now();
      return result;
    } catch (err: any) {
      return {
        stats: cachedResult?.stats || EMPTY_GLOBAL_STATS,
        serverStatus: "offline",
        latencyMs: null,
        error: err?.message || "Tidak dapat terhubung ke server statistik",
        lastSyncedAt: cachedResult?.lastSyncedAt || null,
      };
    }
  }
}
