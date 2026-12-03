import type { VercelRequest, VercelResponse } from "@vercel/node";
import {
  getRealStatsSnapshot,
  getClientHash,
  isLikelyBot,
  recordVisitorPresence,
  recordToolExecution,
} from "./_statsStore";

export default async function handler(req: VercelRequest, res: VercelResponse) {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type, Authorization");
  res.setHeader("Cache-Control", "no-store, max-age=0");

  if (req.method === "OPTIONS") {
    return res.status(200).end();
  }

  const startedAt = Date.now();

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

  // Backward-compatible POST (also delegates cleanly to real store, ignoring bots)
  if (req.method === "POST") {
    if (isLikelyBot(req)) {
      return res.status(202).json({ success: true, ignored: "bot" });
    }
    try {
      const body = req.body || {};
      const { type, toolId, userId, details, visitorId, sessionId } = body;
      const { ipHash, visitorKey } = getClientHash(req, visitorId || userId);

      if (type === "page_view") {
        const result = await recordVisitorPresence(visitorKey, ipHash, true, sessionId);
        return res.status(200).json({ success: true, ...result });
      }

      if (type === "tool_usage") {
        if (toolId !== "bypass" && toolId !== "editor") {
          return res.status(400).json({ error: "Unsupported toolId." });
        }
        const result = await recordToolExecution(
          toolId,
          details,
          userId || "Developer",
          visitorKey,
          ipHash
        );
        return res.status(200).json({ success: true, ...result });
      }

      return res.status(400).json({ error: "Unsupported event type." });
    } catch (err: any) {
      console.error("Stats POST error:", err);
      return res.status(500).json({ error: "Internal stats error." });
    }
  }

  return res.status(405).json({ error: "Method not allowed." });
}
