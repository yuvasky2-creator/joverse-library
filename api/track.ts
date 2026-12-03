import type { VercelRequest, VercelResponse } from "@vercel/node";
import {
  getClientHash,
  isLikelyBot,
  recordVisitorPresence,
  recordToolExecution,
} from "./_statsStore";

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
    const { type, visitorId, sessionId, toolId, details, username } = body;
    const { ipHash, visitorKey } = getClientHash(req, visitorId);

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

    if (type === "tool_execution") {
      if (toolId !== "bypass" && toolId !== "editor") {
        return res.status(400).json({ error: "Invalid toolId. Only 'bypass' and 'editor' are tracked." });
      }
      const result = await recordToolExecution(
        toolId,
        typeof details === "string" ? details : "",
        typeof username === "string" ? username : "Developer",
        visitorKey,
        ipHash
      );
      if (result.rateLimited) {
        return res.status(429).json({ success: false, error: "Rate limited" });
      }
      return res.status(200).json({ success: true, ...result });
    }

    return res.status(400).json({ error: "Unsupported track type." });
  } catch (err: any) {
    console.error("Track API error:", err);
    return res.status(500).json({ error: "Internal tracking error." });
  }
}
