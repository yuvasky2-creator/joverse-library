import type { VercelRequest, VercelResponse } from "@vercel/node";
import { getClientHash, isLikelyBot, recordVisitorPresence } from "./_statsStore";

export default async function handler(req: VercelRequest, res: VercelResponse) {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");
  res.setHeader("Cache-Control", "no-store, max-age=0");

  if (req.method === "OPTIONS") {
    return res.status(200).end();
  }

  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed." });
  }

  if (isLikelyBot(req)) {
    return res.status(202).json({ success: true, ignored: "bot" });
  }

  try {
    const body = req.body || {};
    const { visitorId, sessionId } = body;
    const { ipHash, visitorKey } = getClientHash(req, visitorId);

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
  } catch (err: any) {
    console.error("Heartbeat API error:", err);
    return res.status(500).json({ error: "Internal heartbeat error." });
  }
}
