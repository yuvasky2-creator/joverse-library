import type { VercelRequest, VercelResponse } from "@vercel/node";
import { createHash } from "node:crypto";

export interface RealGlobalStatsData {
  totalVisits: number;
  uniqueVisitors: number;
  activeUsers: number;
  returningUsers: number;
  totalToolUsage: number;
  toolsBreakdown: {
    bypass: number;
    editor: number;
  };
  dailyUsage: { date: string; day: string; count: number }[];
  recentEvents: {
    id: string;
    time: string;
    timestamp: string;
    event: string;
    toolId: "bypass" | "editor";
    user: string;
  }[];
  storageMode: "redis" | "memory";
}

const ACTIVE_TTL_MS = 75_000;
const SESSION_DEBOUNCE_MS = 10 * 60_000;
const SALT = process.env.STATS_HASH_SALT || "joverse_library_anon_salt_v1";

const REDIS_URL =
  process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL || "";
const REDIS_TOKEN =
  process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN || "";

const hasRedisConfigured = (): boolean => Boolean(REDIS_URL && REDIS_TOKEN);

function getDayMeta(offsetDays = 0): { date: string; day: string } {
  const days = ["Min", "Sen", "Sel", "Rab", "Kam", "Jum", "Sab"];
  const nowUtc = Date.now() + offsetDays * 86_400_000;
  const wibDate = new Date(nowUtc + 7 * 3_600_000);
  const yyyy = wibDate.getUTCFullYear();
  const mm = String(wibDate.getUTCMonth() + 1).padStart(2, "0");
  const dd = String(wibDate.getUTCDate()).padStart(2, "0");
  return {
    date: `${yyyy}-${mm}-${dd}`,
    day: days[wibDate.getUTCDay()],
  };
}

function isLikelyBot(req: VercelRequest): boolean {
  const ua = String(req.headers?.["user-agent"] || "").toLowerCase();
  if (!ua || ua.length < 8) return true;
  const botPatterns = [
    "bot",
    "crawler",
    "spider",
    "headless",
    "puppeteer",
    "playwright",
    "selenium",
    "lighthouse",
    "pagespeed",
    "curl/",
    "wget/",
    "python-requests",
    "httpie",
    "postman",
    "insomnia",
    "go-http-client",
    "bytespider",
    "gptbot",
    "claudebot",
    "ahrefs",
    "semrush",
    "uptimerobot",
  ];
  return botPatterns.some((pat) => ua.includes(pat));
}

function getClientHash(
  req: VercelRequest,
  rawVisitorId?: string
): { ipHash: string; visitorKey: string } {
  const forwarded = req.headers?.["x-forwarded-for"];
  const ip = Array.isArray(forwarded)
    ? forwarded[0]
    : String(forwarded || req.socket?.remoteAddress || "0.0.0.0")
        .split(",")[0]
        .trim();
  const ua = String(req.headers?.["user-agent"] || "unknown");

  const ipHash = createHash("sha256")
    .update(`${ip}:${SALT}`)
    .digest("hex")
    .slice(0, 24);

  const safeVisitor =
    typeof rawVisitorId === "string" &&
    /^[a-zA-Z0-9_-]{6,64}$/.test(rawVisitorId)
      ? rawVisitorId
      : createHash("sha256")
          .update(`${ip}:${ua}:${SALT}`)
          .digest("hex")
          .slice(0, 24);

  return { ipHash, visitorKey: safeVisitor };
}

interface MemoryStore {
  totalVisits: number;
  uniqueVisitors: Set<string>;
  visitorDays: Map<string, Set<string>>;
  returningVisitors: Set<string>;
  activeSessions: Map<string, number>;
  sessionLastVisit: Map<string, number>;
  rateLimitMap: Map<string, { count: number; resetAt: number }>;
  toolsBreakdown: {
    bypass: number;
    editor: number;
  };
  dailyCounts: Map<string, number>;
  recentEvents: RealGlobalStatsData["recentEvents"];
}

const g = globalThis as unknown as { __joverseRealStats?: MemoryStore };

function getMemoryStore(): MemoryStore {
  if (!g.__joverseRealStats) {
    g.__joverseRealStats = {
      totalVisits: 0,
      uniqueVisitors: new Set<string>(),
      visitorDays: new Map<string, Set<string>>(),
      returningVisitors: new Set<string>(),
      activeSessions: new Map<string, number>(),
      sessionLastVisit: new Map<string, number>(),
      rateLimitMap: new Map<string, { count: number; resetAt: number }>(),
      toolsBreakdown: { bypass: 0, editor: 0 },
      dailyCounts: new Map<string, number>(),
      recentEvents: [],
    };
  }
  return g.__joverseRealStats;
}

function checkMemoryRateLimit(bucket: string, limitPerMinute: number): boolean {
  const store = getMemoryStore();
  const now = Date.now();
  const existing = store.rateLimitMap.get(bucket);
  if (!existing || now > existing.resetAt) {
    store.rateLimitMap.set(bucket, { count: 1, resetAt: now + 60_000 });
    return true;
  }
  if (existing.count >= limitPerMinute) return false;
  existing.count += 1;
  return true;
}

async function redisPipeline(commands: (string | number)[][]): Promise<any[] | null> {
  if (!hasRedisConfigured()) return null;
  try {
    const res = await fetch(`${REDIS_URL.replace(/\/$/, "")}/pipeline`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${REDIS_TOKEN}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(commands),
    });
    if (!res.ok) return null;
    const data = await res.json();
    return Array.isArray(data) ? data : null;
  } catch {
    return null;
  }
}

async function redisCommand(cmd: (string | number)[]): Promise<any> {
  const results = await redisPipeline([cmd]);
  return results ? results[0]?.result : null;
}

async function recordVisitorPresence(
  visitorKey: string,
  ipHash: string,
  incrementVisit: boolean,
  sessionId?: string
): Promise<{
  rateLimited: boolean;
  activeUsers: number;
  totalVisits: number;
}> {
  const now = Date.now();
  const { date: today } = getDayMeta(0);

  if (hasRedisConfigured()) {
    const rlKey = `jv:rl:${incrementVisit ? "trk" : "hb"}:${ipHash}`;
    const rlCount = Number(await redisCommand(["INCR", rlKey])) || 1;
    if (rlCount === 1) await redisCommand(["EXPIRE", rlKey, 60]);
    const maxAllowed = incrementVisit ? 20 : 12;
    if (rlCount > maxAllowed) {
      const activeUsers =
        Number(await redisCommand(["ZCARD", "jv:stats:active"])) || 0;
      const totalVisits =
        Number(await redisCommand(["GET", "jv:stats:visits"])) || 0;
      return { rateLimited: true, activeUsers, totalVisits };
    }

    const expiresAt = now + ACTIVE_TTL_MS;
    const cmds: (string | number)[][] = [
      ["ZREMRANGEBYSCORE", "jv:stats:active", 0, now],
      ["ZADD", "jv:stats:active", expiresAt, visitorKey],
      ["SADD", "jv:stats:unique", visitorKey],
      ["SADD", `jv:stats:vdays:${visitorKey}`, today],
      ["EXPIRE", `jv:stats:vdays:${visitorKey}`, 90 * 86400],
      ["SCARD", `jv:stats:vdays:${visitorKey}`],
    ];

    if (incrementVisit) {
      const sessKey = `jv:sess:${sessionId || visitorKey}`;
      const setOk = await redisCommand(["SET", sessKey, "1", "NX", "EX", 600]);
      if (setOk === "OK") {
        cmds.push(["INCR", "jv:stats:visits"]);
        cmds.push(["INCR", `jv:stats:daily:${today}`]);
        cmds.push(["EXPIRE", `jv:stats:daily:${today}`, 30 * 86400]);
      }
    }

    const pipeRes = await redisPipeline(cmds);
    if (pipeRes) {
      const seenDaysCount = Number(pipeRes[5]?.result || 0);
      if (seenDaysCount >= 2) {
        await redisCommand(["SADD", "jv:stats:returning", visitorKey]);
      }
      const [activeRes, visitsRes] = (await redisPipeline([
        ["ZCARD", "jv:stats:active"],
        ["GET", "jv:stats:visits"],
      ])) || [];
      return {
        rateLimited: false,
        activeUsers: Number(activeRes?.result || 0),
        totalVisits: Number(visitsRes?.result || 0),
      };
    }
  }

  if (
    !checkMemoryRateLimit(
      `${incrementVisit ? "trk" : "hb"}:${ipHash}`,
      incrementVisit ? 20 : 12
    )
  ) {
    const store = getMemoryStore();
    return {
      rateLimited: true,
      activeUsers: store.activeSessions.size,
      totalVisits: store.totalVisits,
    };
  }

  const store = getMemoryStore();
  for (const [k, exp] of store.activeSessions.entries()) {
    if (exp <= now) store.activeSessions.delete(k);
  }
  store.activeSessions.set(visitorKey, now + ACTIVE_TTL_MS);
  store.uniqueVisitors.add(visitorKey);

  let daysSet = store.visitorDays.get(visitorKey);
  if (!daysSet) {
    daysSet = new Set<string>();
    store.visitorDays.set(visitorKey, daysSet);
  }
  daysSet.add(today);
  if (daysSet.size >= 2) {
    store.returningVisitors.add(visitorKey);
  }

  if (incrementVisit) {
    const sessKey = sessionId || visitorKey;
    const lastVisit = store.sessionLastVisit.get(sessKey) || 0;
    if (now - lastVisit > SESSION_DEBOUNCE_MS) {
      store.sessionLastVisit.set(sessKey, now);
      store.totalVisits += 1;
      store.dailyCounts.set(today, (store.dailyCounts.get(today) || 0) + 1);
    }
  }

  return {
    rateLimited: false,
    activeUsers: store.activeSessions.size,
    totalVisits: store.totalVisits,
  };
}

async function recordToolExecution(
  toolId: "bypass" | "editor",
  details: string,
  username: string,
  visitorKey: string,
  ipHash: string
): Promise<{ rateLimited: boolean; totalToolUsage: number }> {
  const now = Date.now();
  const { date: today } = getDayMeta(0);
  const safeUser = (username || "Developer").slice(0, 40);
  const safeEvent = (
    details ||
    (toolId === "bypass"
      ? "Audio Bypass Transcoded"
      : "Manual 9-Band EQ Exported")
  ).slice(0, 100);

  const eventItem = {
    id: `ev-${now}-${Math.random().toString(36).slice(2, 6)}`,
    time:
      new Date().toLocaleTimeString("id-ID", {
        hour: "2-digit",
        minute: "2-digit",
        timeZone: "Asia/Jakarta",
      }) + " WIB",
    timestamp: new Date().toISOString(),
    event: safeEvent,
    toolId,
    user: safeUser,
  };

  if (hasRedisConfigured()) {
    const rlKey = `jv:rl:tool:${ipHash}`;
    const rlCount = Number(await redisCommand(["INCR", rlKey])) || 1;
    if (rlCount === 1) await redisCommand(["EXPIRE", rlKey, 60]);
    if (rlCount > 15) {
      const bypass =
        Number(await redisCommand(["GET", "jv:stats:tool:bypass"])) || 0;
      const editor =
        Number(await redisCommand(["GET", "jv:stats:tool:editor"])) || 0;
      return { rateLimited: true, totalToolUsage: bypass + editor };
    }

    await redisPipeline([
      ["INCR", `jv:stats:tool:${toolId}`],
      ["INCR", `jv:stats:daily:${today}`],
      ["EXPIRE", `jv:stats:daily:${today}`, 30 * 86400],
      ["LPUSH", "jv:stats:events", JSON.stringify(eventItem)],
      ["LTRIM", "jv:stats:events", 0, 14],
      ["SADD", "jv:stats:unique", visitorKey],
    ]);

    const res = await redisPipeline([
      ["GET", "jv:stats:tool:bypass"],
      ["GET", "jv:stats:tool:editor"],
    ]);
    const total =
      Number(res?.[0]?.result || 0) + Number(res?.[1]?.result || 0);
    return { rateLimited: false, totalToolUsage: total };
  }

  if (!checkMemoryRateLimit(`tool:${ipHash}`, 15)) {
    const store = getMemoryStore();
    return {
      rateLimited: true,
      totalToolUsage: store.toolsBreakdown.bypass + store.toolsBreakdown.editor,
    };
  }

  const store = getMemoryStore();
  store.uniqueVisitors.add(visitorKey);
  store.toolsBreakdown[toolId] += 1;
  store.dailyCounts.set(today, (store.dailyCounts.get(today) || 0) + 1);
  store.recentEvents.unshift(eventItem);
  if (store.recentEvents.length > 15) {
    store.recentEvents = store.recentEvents.slice(0, 15);
  }

  return {
    rateLimited: false,
    totalToolUsage: store.toolsBreakdown.bypass + store.toolsBreakdown.editor,
  };
}

async function getRealStatsSnapshot(): Promise<RealGlobalStatsData> {
  const now = Date.now();
  const last7Days = Array.from({ length: 7 }, (_, i) => getDayMeta(i - 6));

  if (hasRedisConfigured()) {
    const cmds: (string | number)[][] = [
      ["ZREMRANGEBYSCORE", "jv:stats:active", 0, now],
      ["GET", "jv:stats:visits"],
      ["SCARD", "jv:stats:unique"],
      ["ZCARD", "jv:stats:active"],
      ["SCARD", "jv:stats:returning"],
      ["GET", "jv:stats:tool:bypass"],
      ["GET", "jv:stats:tool:editor"],
      ["LRANGE", "jv:stats:events", 0, 14],
      ...last7Days.map((d) => ["GET", `jv:stats:daily:${d.date}`]),
    ];

    const pipeRes = await redisPipeline(cmds);
    if (pipeRes) {
      const totalVisits = Number(pipeRes[1]?.result || 0);
      const uniqueVisitors = Number(pipeRes[2]?.result || 0);
      const activeUsers = Number(pipeRes[3]?.result || 0);
      const returningUsers = Number(pipeRes[4]?.result || 0);
      const bypass = Number(pipeRes[5]?.result || 0);
      const editor = Number(pipeRes[6]?.result || 0);

      const rawEvents = Array.isArray(pipeRes[7]?.result)
        ? pipeRes[7].result
        : [];
      const recentEvents = rawEvents
        .map((item: string) => {
          try {
            return JSON.parse(item);
          } catch {
            return null;
          }
        })
        .filter(Boolean);

      const dailyUsage = last7Days.map((d, idx) => ({
        date: d.date,
        day: d.day,
        count: Number(pipeRes[8 + idx]?.result || 0),
      }));

      return {
        totalVisits,
        uniqueVisitors,
        activeUsers,
        returningUsers,
        totalToolUsage: bypass + editor,
        toolsBreakdown: { bypass, editor },
        dailyUsage,
        recentEvents,
        storageMode: "redis",
      };
    }
  }

  const store = getMemoryStore();
  for (const [k, exp] of store.activeSessions.entries()) {
    if (exp <= now) store.activeSessions.delete(k);
  }

  return {
    totalVisits: store.totalVisits,
    uniqueVisitors: store.uniqueVisitors.size,
    activeUsers: store.activeSessions.size,
    returningUsers: store.returningVisitors.size,
    totalToolUsage: store.toolsBreakdown.bypass + store.toolsBreakdown.editor,
    toolsBreakdown: {
      bypass: store.toolsBreakdown.bypass,
      editor: store.toolsBreakdown.editor,
    },
    dailyUsage: last7Days.map((d) => ({
      date: d.date,
      day: d.day,
      count: store.dailyCounts.get(d.date) || 0,
    })),
    recentEvents: store.recentEvents,
    storageMode: "memory",
  };
}

function parseBody(req: VercelRequest): Record<string, any> {
  if (!req.body) return {};
  if (typeof req.body === "string") {
    try {
      return JSON.parse(req.body);
    } catch {
      return {};
    }
  }
  return typeof req.body === "object" ? req.body : {};
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type, Authorization");
  res.setHeader("Cache-Control", "no-store, max-age=0");

  if (req.method === "OPTIONS") {
    return res.status(200).end();
  }

  const startedAt = Date.now();
  const endpoint = String(req.query?.__endpoint || "").toLowerCase();

  // 1. GET /api/stats -> Read real stats & server latency
  if (req.method === "GET") {
    try {
      const data = await getRealStatsSnapshot();
      const serverProcessingMs = Math.max(1, Date.now() - startedAt);
      return res.status(200).json({
        success: true,
        status: serverProcessingMs > 1200 ? "degraded" : "online",
        serverProcessingMs,
        data,
        timestamp: new Date().toISOString(),
      });
    } catch (err: any) {
      console.error("Stats GET error:", err);
      return res.status(500).json({
        success: false,
        status: "degraded",
        error: "Failed to read stats.",
      });
    }
  }

  // 2. POST -> Handles /api/heartbeat, /api/track, and /api/stats
  if (req.method === "POST") {
    if (isLikelyBot(req)) {
      return res.status(202).json({ success: true, ignored: "bot" });
    }

    try {
      const body = parseBody(req);
      const { type, toolId, userId, details, visitorId, sessionId, username } =
        body;
      const { ipHash, visitorKey } = getClientHash(
        req,
        visitorId || userId
      );

      // Heartbeat route (/api/heartbeat)
      if (endpoint === "heartbeat" || type === "heartbeat") {
        const result = await recordVisitorPresence(
          visitorKey,
          ipHash,
          false,
          typeof sessionId === "string" ? sessionId : undefined
        );
        if (result.rateLimited) {
          return res.status(429).json({ success: false, error: "Rate limited" });
        }
        return res.status(200).json({
          success: true,
          activeUsers: result.activeUsers,
          totalVisits: result.totalVisits,
          timestamp: new Date().toISOString(),
        });
      }

      // Track page view
      if (type === "page_view") {
        const result = await recordVisitorPresence(
          visitorKey,
          ipHash,
          true,
          typeof sessionId === "string" ? sessionId : undefined
        );
        if (result.rateLimited) {
          return res.status(429).json({ success: false, error: "Rate limited" });
        }
        return res.status(200).json({ success: true, ...result });
      }

      // Track completed tool execution (bypass | editor ONLY)
      if (type === "tool_execution" || type === "tool_usage") {
        if (toolId !== "bypass" && toolId !== "editor") {
          return res.status(400).json({
            error: "Invalid toolId. Only 'bypass' and 'editor' are tracked.",
          });
        }
        const result = await recordToolExecution(
          toolId,
          typeof details === "string" ? details : "",
          typeof username === "string" ? username : userId || "Developer",
          visitorKey,
          ipHash
        );
        if (result.rateLimited) {
          return res.status(429).json({ success: false, error: "Rate limited" });
        }
        return res.status(200).json({ success: true, ...result });
      }

      return res.status(400).json({ error: "Unsupported event type." });
    } catch (err: any) {
      console.error("Stats POST error:", err);
      return res.status(500).json({ error: "Internal stats tracking error." });
    }
  }

  return res.status(405).json({ error: "Method not allowed." });
}
