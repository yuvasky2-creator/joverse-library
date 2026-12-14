import crypto from "crypto";
import type { VercelRequest, VercelResponse } from "@vercel/node";
import {
  clearSessionCookie,
  readStaffSession,
  setSignedCookie,
  STAFF_SESSION_COOKIE,
  StaffSessionPayload,
} from "./_session";

const STAFF_SESSION_MAX_AGE_SEC = 60 * 60 * 24 * 3; // 3 hari

function safeEqualString(a: string, b: string): boolean {
  const hashA = crypto.createHash("sha256").update(a).digest();
  const hashB = crypto.createHash("sha256").update(b).digest();
  return crypto.timingSafeEqual(hashA, hashB);
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  res.setHeader("Cache-Control", "no-store, max-age=0");

  const action = String(req.query.action || "session").toLowerCase();

  if (req.method === "GET" && action === "session") {
    const session = readStaffSession(req);
    const configured = Boolean(
      process.env.OWNER_USERNAME && process.env.OWNER_PASSWORD
    );

    if (!session) {
      return res.status(200).json({
        success: true,
        configured,
        authenticated: false,
        user: null,
      });
    }

    return res.status(200).json({
      success: true,
      configured,
      authenticated: true,
      user: {
        id: session.id,
        username: session.username,
        avatar: "/joverse-library-logo.png",
        role: session.role,
        createdAt: new Date().toISOString(),
      },
    });
  }

  if (req.method === "POST" && action === "login") {
    try {
      const body =
        typeof req.body === "string"
          ? JSON.parse(req.body)
          : (req.body as Record<string, unknown>) || {};
      const username = String(body.username || "").trim();
      const password = String(body.password || "").trim();

      const ownerUser = process.env.OWNER_USERNAME?.trim() || "";
      const ownerPass = process.env.OWNER_PASSWORD?.trim() || "";
      const adminUser = process.env.ADMIN_USERNAME?.trim() || "";
      const adminPass = process.env.ADMIN_PASSWORD?.trim() || "";

      if (!ownerUser || !ownerPass) {
        return res.status(503).json({
          success: false,
          message:
            "Kredensial staf belum dikonfigurasi pada Environment Variables server (OWNER_USERNAME & OWNER_PASSWORD).",
        });
      }

      if (
        safeEqualString(username, ownerUser) &&
        safeEqualString(password, ownerPass)
      ) {
        const payload: StaffSessionPayload = {
          id: "owner_joverse_001",
          username: ownerUser,
          role: "owner",
          exp: Date.now() + STAFF_SESSION_MAX_AGE_SEC * 1000,
        };
        setSignedCookie(
          req,
          res,
          STAFF_SESSION_COOKIE,
          payload,
          STAFF_SESSION_MAX_AGE_SEC
        );
        return res.status(200).json({
          success: true,
          user: {
            id: payload.id,
            username: payload.username,
            avatar: "/joverse-library-logo.png",
            role: payload.role,
            createdAt: new Date().toISOString(),
          },
        });
      }

      if (
        adminUser &&
        adminPass &&
        safeEqualString(username, adminUser) &&
        safeEqualString(password, adminPass)
      ) {
        const payload: StaffSessionPayload = {
          id: "admin_joverse_002",
          username: adminUser,
          role: "admin",
          exp: Date.now() + STAFF_SESSION_MAX_AGE_SEC * 1000,
        };
        setSignedCookie(
          req,
          res,
          STAFF_SESSION_COOKIE,
          payload,
          STAFF_SESSION_MAX_AGE_SEC
        );
        return res.status(200).json({
          success: true,
          user: {
            id: payload.id,
            username: payload.username,
            avatar: "/joverse-library-logo.png",
            role: payload.role,
            createdAt: new Date().toISOString(),
          },
        });
      }

      return res.status(401).json({
        success: false,
        message: "Username atau Password Owner / Admin salah!",
      });
    } catch {
      return res.status(400).json({
        success: false,
        message: "Payload login tidak valid.",
      });
    }
  }

  if (req.method === "POST" && action === "logout") {
    clearSessionCookie(req, res, STAFF_SESSION_COOKIE);
    return res.status(200).json({ success: true });
  }

  return res.status(405).json({ error: "Method or action not allowed" });
}
