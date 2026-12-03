import React, { useState, useEffect, useRef, useCallback } from "react";
import {
  GlobalStatsService,
  LiveGlobalStats,
  ServerHealthStatus,
  EMPTY_GLOBAL_STATS,
} from "@/services/analytics/GlobalStatsService";
import { Tilt3DCard, Reveal3D } from "@/components/ui/MotionPrimitives";
import {
  TrendingUp,
  Activity,
  Zap,
  RotateCcw,
  Globe,
  Eye,
  Sliders,
  ShieldCheck,
  Clock,
  UserCheck,
  AlertCircle,
  WifiOff,
} from "lucide-react";

function useAnimatedNumber(target: number): number {
  const [display, setDisplay] = useState(target);
  const currentRef = useRef(target);

  useEffect(() => {
    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

    if (prefersReduced || Math.abs(target - currentRef.current) === 0) {
      currentRef.current = target;
      setDisplay(target);
      return;
    }

    const from = currentRef.current;
    const diff = target - from;
    const durationMs = 450;
    const start = performance.now();
    let rafId = 0;

    const tick = (now: number) => {
      const progress = Math.min(1, (now - start) / durationMs);
      const eased = 1 - Math.pow(1 - progress, 3);
      const val = Math.round(from + diff * eased);
      currentRef.current = val;
      setDisplay(val);
      if (progress < 1) {
        rafId = requestAnimationFrame(tick);
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [target]);

  return display;
}

export const UsageStatsSection: React.FC = () => {
  const [stats, setStats] = useState<LiveGlobalStats>(EMPTY_GLOBAL_STATS);
  const [serverStatus, setServerStatus] = useState<ServerHealthStatus>("online");
  const [latencyMs, setLatencyMs] = useState<number | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isInitialLoading, setIsInitialLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isReconnecting, setIsReconnecting] = useState(false);

  const loadStats = useCallback(async (force = false) => {
    if (force) {
      setIsRefreshing(true);
    }
    const res = await GlobalStatsService.getLiveStats(force);
    setStats(res.stats);
    setServerStatus(res.serverStatus);
    setLatencyMs(res.latencyMs);
    setErrorMsg(res.error);

    if (res.serverStatus === "offline") {
      setIsReconnecting(true);
    } else {
      setIsReconnecting(false);
    }

    setIsInitialLoading(false);
    if (force) {
      setTimeout(() => setIsRefreshing(false), 350);
    }
  }, []);

  useEffect(() => {
    GlobalStatsService.trackPageView();
    GlobalStatsService.sendHeartbeat();
    loadStats(true);

    const pollInterval = setInterval(() => {
      if (!document.hidden) {
        loadStats(true);
      }
    }, 20_000);

    const handleVisibilityChange = () => {
      if (!document.hidden) {
        GlobalStatsService.sendHeartbeat();
        loadStats(true);
      }
    };

    document.addEventListener("visibilitychange", handleVisibilityChange);
    return () => {
      clearInterval(pollInterval);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
    };
  }, [loadStats]);

  const animVisits = useAnimatedNumber(stats.totalVisits);
  const animUnique = useAnimatedNumber(stats.uniqueVisitors);
  const animActive = useAnimatedNumber(stats.activeUsers);
  const animReturning = useAnimatedNumber(stats.returningUsers);
  const animExecutions = useAnimatedNumber(stats.totalToolUsage);
  const animBypass = useAnimatedNumber(stats.toolsBreakdown.bypass);
  const animEditor = useAnimatedNumber(stats.toolsBreakdown.editor);

  const maxDaily = Math.max(
    1,
    ...stats.dailyUsage.map((d) => (typeof d.count === "number" ? d.count : 0))
  );

  const renderSyncBadge = () => {
    if (serverStatus === "offline" && !isReconnecting) {
      return (
        <span className="px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold bg-rose-500/10 text-rose-400 border border-rose-500/25 flex items-center gap-1.5">
          <WifiOff className="w-3 h-3" />
          <span>Offline</span>
        </span>
      );
    }
    if (serverStatus === "offline" && isReconnecting) {
      return (
        <span className="px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold bg-amber-500/10 text-amber-300 border border-amber-500/25 flex items-center gap-1.5">
          <span className="w-1.5 h-1.5 rounded-full bg-amber-400 animate-pulse" />
          <span>Reconnecting…</span>
        </span>
      );
    }
    if (serverStatus === "degraded") {
      return (
        <span className="px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold bg-amber-500/10 text-amber-300 border border-amber-500/25 flex items-center gap-1.5">
          <span className="w-1.5 h-1.5 rounded-full bg-amber-400 animate-pulse" />
          <span>Degraded ({latencyMs ?? "—"} ms)</span>
        </span>
      );
    }
    return (
      <span className="px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold bg-emerald-500/10 text-emerald-400 border border-emerald-500/25 flex items-center gap-1.5">
        <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
        <span>Live Sync{latencyMs !== null ? ` · ${latencyMs} ms` : ""}</span>
      </span>
    );
  };

  return (
    <section id="stats" className="max-w-7xl mx-auto px-4 py-8 space-y-6 text-left">
      {/* ── HEADER PANEL ── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-6 rounded-2xl bg-zinc-950/85 border border-white/10 backdrop-blur-xl shadow-2xl">
        <div className="flex items-center gap-3.5">
          <div className="w-12 h-12 rounded-xl bg-white/10 border border-white/15 flex items-center justify-center text-white shrink-0">
            <TrendingUp className="w-6 h-6" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-xl font-bold text-white tracking-wide font-['Sora']">
                Statistik Penggunaan Real-Time
              </h1>
              {renderSyncBadge()}
            </div>
            <p className="text-xs text-zinc-400 mt-1">
              Data riil terukur langsung dari sesi pengguna aktif, pengunjung unik, dan eksekusi tools yang berhasil selesai.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => loadStats(true)}
          disabled={isRefreshing}
          className="px-4 py-2 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-white/10 text-xs font-semibold text-zinc-300 hover:text-white flex items-center gap-2 transition-all cursor-pointer self-start sm:self-auto disabled:opacity-50"
        >
          <RotateCcw className={`w-3.5 h-3.5 ${isRefreshing ? "animate-spin" : ""}`} />
          <span>{isRefreshing ? "Menyegarkan..." : "Segarkan Data"}</span>
        </button>
      </div>

      {/* ── ERROR BANNER (JIKA FETCH GAGAL) ── */}
      {errorMsg && (
        <div className="p-4 rounded-xl bg-rose-500/10 border border-rose-500/25 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-rose-200">
          <div className="flex items-center gap-2.5">
            <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
            <span>Koneksi statistik terputus ({errorMsg}). Menampilkan status terakhir yang tersedia.</span>
          </div>
          <button
            type="button"
            onClick={() => loadStats(true)}
            className="px-3 py-1.5 rounded-lg bg-rose-500/20 hover:bg-rose-500/30 border border-rose-500/30 font-semibold text-white cursor-pointer self-start sm:self-auto"
          >
            Coba Lagi
          </button>
        </div>
      )}

      {/* ── 6 KEY REAL-TIME METRIC CARDS ── */}
      {isInitialLoading ? (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3.5">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="p-4 rounded-xl bg-zinc-900/70 border border-white/10 space-y-3 animate-pulse">
              <div className="h-3 w-20 bg-white/10 rounded" />
              <div className="h-7 w-16 bg-white/15 rounded" />
              <div className="h-2.5 w-24 bg-white/5 rounded" />
            </div>
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3.5">
          {/* 1. Total Visits */}
          <div className="p-4 rounded-xl bg-zinc-900/80 border border-white/10 hover:border-white/20 transition-colors space-y-2 shadow-lg">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-medium text-zinc-400">Total Kunjungan</span>
              <div className="w-7 h-7 rounded-lg bg-white/5 flex items-center justify-center text-zinc-300">
                <Eye className="w-3.5 h-3.5" />
              </div>
            </div>
            <div className="text-2xl font-black text-white font-mono tabular-nums tracking-tight">
              {animVisits.toLocaleString("id-ID")}
            </div>
            <div className="text-[10px] text-zinc-500 font-mono">Sesi page view riil</div>
          </div>

          {/* 2. Unique Visitors */}
          <div className="p-4 rounded-xl bg-zinc-900/80 border border-white/10 hover:border-white/20 transition-colors space-y-2 shadow-lg">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-medium text-zinc-400">Pengunjung Unik</span>
              <div className="w-7 h-7 rounded-lg bg-white/5 flex items-center justify-center text-zinc-300">
                <Globe className="w-3.5 h-3.5" />
              </div>
            </div>
            <div className="text-2xl font-black text-white font-mono tabular-nums tracking-tight">
              {animUnique.toLocaleString("id-ID")}
            </div>
            <div className="text-[10px] text-zinc-500 font-mono">ID anonim terverifikasi</div>
          </div>

          {/* 3. Active Users (Live TTL) */}
          <div className="p-4 rounded-xl bg-zinc-900/80 border border-white/10 hover:border-white/20 transition-colors space-y-2 shadow-lg">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-medium text-zinc-400">User Aktif</span>
              <div className="w-7 h-7 rounded-lg bg-emerald-500/10 flex items-center justify-center text-emerald-400">
                <Activity className="w-3.5 h-3.5" />
              </div>
            </div>
            <div className="text-2xl font-black text-emerald-400 font-mono tabular-nums tracking-tight flex items-center gap-1.5">
              <span>{animActive.toLocaleString("id-ID")}</span>
              {animActive > 0 && <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />}
            </div>
            <div className="text-[10px] text-zinc-500 font-mono">Heartbeat 75 dtk terakhir</div>
          </div>

          {/* 4. Returning Users */}
          <div className="p-4 rounded-xl bg-zinc-900/80 border border-white/10 hover:border-white/20 transition-colors space-y-2 shadow-lg">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-medium text-zinc-400">User Kembali</span>
              <div className="w-7 h-7 rounded-lg bg-white/5 flex items-center justify-center text-zinc-300">
                <UserCheck className="w-3.5 h-3.5" />
              </div>
            </div>
            <div className="text-2xl font-black text-white font-mono tabular-nums tracking-tight">
              {animReturning.toLocaleString("id-ID")}
            </div>
            <div className="text-[10px] text-zinc-500 font-mono">Kunjungan lintas hari</div>
          </div>

          {/* 5. Completed Tool Executions */}
          <div className="p-4 rounded-xl bg-zinc-900/80 border border-white/10 hover:border-white/20 transition-colors space-y-2 shadow-lg">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-medium text-zinc-400">Eksekusi Tools</span>
              <div className="w-7 h-7 rounded-lg bg-white/5 flex items-center justify-center text-zinc-300">
                <Zap className="w-3.5 h-3.5" />
              </div>
            </div>
            <div className="text-2xl font-black text-white font-mono tabular-nums tracking-tight">
              {animExecutions.toLocaleString("id-ID")}
            </div>
            <div className="text-[10px] text-zinc-500 font-mono">Ekspor sukses selesai</div>
          </div>

          {/* 6. Real Health Check Server Status */}
          <div className="p-4 rounded-xl bg-zinc-900/80 border border-white/10 hover:border-white/20 transition-colors space-y-2 shadow-lg">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-medium text-zinc-400">Status Server</span>
              <div className="w-7 h-7 rounded-lg bg-white/5 flex items-center justify-center text-zinc-300">
                <ShieldCheck className="w-3.5 h-3.5" />
              </div>
            </div>
            <div
              className={`text-xl font-black font-mono tracking-tight ${
                serverStatus === "online"
                  ? "text-emerald-400"
                  : serverStatus === "degraded"
                  ? "text-amber-400"
                  : "text-rose-400"
              }`}
            >
              {serverStatus === "online"
                ? "Online"
                : serverStatus === "degraded"
                ? "Degraded"
                : "Offline"}
            </div>
            <div className="text-[10px] text-zinc-400 font-mono tabular-nums">
              {latencyMs !== null ? `Latensi: ${latencyMs} ms` : "Menunggu respons"}
            </div>
          </div>
        </div>
      )}

      {/* ── PER-TOOL COUNTERS (ONLY 2 OFFICIAL TOOLS: BYPASS & EDITOR) ── */}
      <Reveal3D>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Tilt3DCard intensity={5}>
            <div className="p-5 rounded-xl bg-zinc-950/80 border border-white/10 hover:border-white/25 transition-colors flex items-center justify-between">
              <div className="flex items-center gap-3.5">
                <div className="w-10 h-10 rounded-xl bg-white/5 border border-white/10 flex items-center justify-center text-white shrink-0">
                  <Zap className="w-4 h-4" />
                </div>
                <div>
                  <div className="text-sm font-bold text-white font-['Sora']">Bypass Transcoder</div>
                  <div className="text-[11px] text-zinc-400">Algoritma Semitone, Speed Scaling &amp; DSP</div>
                </div>
              </div>
              <div className="text-xl font-black text-white font-mono tabular-nums">
                {animBypass.toLocaleString("id-ID")}
              </div>
            </div>
          </Tilt3DCard>

          <Tilt3DCard intensity={5}>
            <div className="p-5 rounded-xl bg-zinc-950/80 border border-white/10 hover:border-white/25 transition-colors flex items-center justify-between">
              <div className="flex items-center gap-3.5">
                <div className="w-10 h-10 rounded-xl bg-white/5 border border-white/10 flex items-center justify-center text-white shrink-0">
                  <Sliders className="w-4 h-4" />
                </div>
                <div>
                  <div className="text-sm font-bold text-white font-['Sora']">Manual 9-Band EQ</div>
                  <div className="text-[11px] text-zinc-400">DJ Filter, Cut/Trim &amp; Spatial Clarity</div>
                </div>
              </div>
              <div className="text-xl font-black text-white font-mono tabular-nums">
                {animEditor.toLocaleString("id-ID")}
              </div>
            </div>
          </Tilt3DCard>
        </div>
      </Reveal3D>

      {/* ── 7-DAY USAGE CHART & LIVE FEED ── */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* 7-Day Chart (7 Cols) */}
        <div className="lg:col-span-7 p-6 rounded-2xl bg-zinc-950/80 border border-white/10 space-y-5 shadow-2xl">
          <div className="flex items-center justify-between pb-3 border-b border-white/5">
            <h2 className="text-xs font-bold text-white uppercase tracking-wider font-mono">
              Aktivitas Harian (7 Hari Terakhir)
            </h2>
            <span className="text-[10px] font-mono text-zinc-400">Auto-Refresh 20s</span>
          </div>

          <div className="flex items-end justify-between gap-2 sm:gap-3 h-48 pt-6 px-2">
            {stats.dailyUsage.map((d, idx) => {
              const hasValue = d.count > 0;
              const heightPct = hasValue ? Math.max(10, (d.count / maxDaily) * 100) : 6;
              return (
                <div key={d.date || idx} className="flex-1 flex flex-col items-center gap-2 group">
                  <span className="text-[10px] font-mono font-bold text-white opacity-80 group-hover:opacity-100 tabular-nums">
                    {d.count}
                  </span>
                  <div
                    className={`w-full rounded-t-lg transition-all duration-300 ${
                      hasValue
                        ? "bg-white/25 hover:bg-white/45 border-t border-white/50"
                        : "bg-white/[0.04] border-t border-white/10"
                    }`}
                    style={{ height: `${heightPct}%` }}
                  />
                  <span className="text-xs font-mono font-semibold text-zinc-400">
                    {d.day}
                  </span>
                </div>
              );
            })}
          </div>

          <p className="text-[11px] text-zinc-500 text-center pt-2 border-t border-white/5 font-mono">
            Grafik menampilkan aktivitas sesi dan eksekusi tools aktual tanpa rekayasa data.
          </p>
        </div>

        {/* Live Activity Feed (5 Cols) */}
        <div className="lg:col-span-5 p-6 rounded-2xl bg-zinc-950/80 border border-white/10 space-y-4 shadow-2xl">
          <div className="flex items-center justify-between pb-3 border-b border-white/5">
            <h2 className="text-xs font-bold text-white uppercase tracking-wider font-mono">
              Log Eksekusi Tools Terbaru
            </h2>
            <span className="text-[10px] font-mono text-zinc-400 flex items-center gap-1.5">
              <span
                className={`w-1.5 h-1.5 rounded-full ${
                  serverStatus === "online" ? "bg-emerald-400 animate-pulse" : "bg-zinc-500"
                }`}
              />
              {stats.recentEvents.length} Entri
            </span>
          </div>

          {stats.recentEvents.length === 0 ? (
            <div className="py-16 text-center text-zinc-500 space-y-1.5">
              <Clock className="w-8 h-8 mx-auto opacity-30 mb-2" />
              <p className="text-xs font-semibold text-zinc-400">Belum ada eksekusi tool tercatat</p>
              <p className="text-[11px] text-zinc-600 max-w-xs mx-auto">
                Jalankan ekspor pada Bypass Transcoder atau Manual 9-Band EQ untuk mencatat aktivitas pertama.
              </p>
            </div>
          ) : (
            <div className="space-y-2 max-h-56 overflow-y-auto pr-1 scrollbar-none">
              {stats.recentEvents.map((act) => (
                <div
                  key={act.id}
                  className="p-3 rounded-xl bg-zinc-900/80 border border-white/5 flex items-center justify-between text-xs gap-2"
                >
                  <div className="min-w-0">
                    <div className="font-bold text-white truncate">{act.event}</div>
                    <div className="text-[10px] text-zinc-400 font-mono truncate">
                      {act.user} &middot; {act.time}
                    </div>
                  </div>
                  <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-white/10 text-white border border-white/15 shrink-0">
                    OK
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </section>
  );
};
