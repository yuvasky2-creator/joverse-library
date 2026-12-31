import crypto from "node:crypto";
import { api, first, HttpError, rateLimit, requireSameOrigin } from "./_http.js";
import {
  clearSessionCookie,
  DISCORD_SESSION_COOKIE,
  getOriginUrl,
  OAUTH_STATE_COOKIE,
  parseCookies,
  readDiscordSession,
  setSignedCookie,
  verifyToken,
} from "./_session.js";
import type { DiscordSessionPayload } from "./_session.js";

/**
 * Login Discord opsional, hanya untuk memberi tanda "terverifikasi" pada ulasan.
 * Situs tetap terbuka untuk semua orang. Token Discord tidak disimpan.
 */
const MAX_AGE_SEC = 60 * 60 * 24 * 7;

export default api(async (req, res) => {
  const clientId = process.env.DISCORD_CLIENT_ID?.trim() || "";
  const clientSecret = process.env.DISCORD_CLIENT_SECRET?.trim() || "";
  const configured = Boolean(clientId && clientSecret);
  const action = first(req.query.action) || "session";
  const redirectUri = `${getOriginUrl(req)}/api/auth/discord?action=callback`;

  if (req.method === "POST" && action === "logout") {
    requireSameOrigin(req);
    clearSessionCookie(req, res, DISCORD_SESSION_COOKIE);
    return res.status(200).json({ success: true });
  }
  if (req.method !== "GET") throw new HttpError(405, "Metode tidak didukung.");

  if (action === "session") {
    const session = readDiscordSession(req);
    return res.status(200).json({
      configured,
      name: session ? session.globalName || session.username : null,
    });
  }

  if (action === "login") {
    if (!configured) throw new HttpError(503, "Login Discord belum dikonfigurasi di server.");
    const state = crypto.randomBytes(16).toString("hex");
    setSignedCookie(req, res, OAUTH_STATE_COOKIE, { state, exp: Date.now() + 600_000 }, 600);
    const url = new URL("https://discord.com/api/oauth2/authorize");
    url.search = new URLSearchParams({
      client_id: clientId,
      redirect_uri: redirectUri,
      response_type: "code",
      scope: "identify",
      state,
    }).toString();
    return res.redirect(302, url.toString());
  }

  if (action === "callback") {
    await rateLimit(req, "oauth", 20, 600);
    const saved = verifyToken<{ state: string; exp: number }>(
      OAUTH_STATE_COOKIE,
      parseCookies(req)[OAUTH_STATE_COOKIE]
    );
    clearSessionCookie(req, res, OAUTH_STATE_COOKIE);
    const code = first(req.query.code);
    if (!configured || !code || !saved || saved.state !== first(req.query.state)) {
      return res.redirect(302, "/tentang?discord=gagal#ulasan");
    }

    try {
      const tokenRes = await fetch("https://discord.com/api/v10/oauth2/token", {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({
          client_id: clientId,
          client_secret: clientSecret,
          grant_type: "authorization_code",
          code,
          redirect_uri: redirectUri,
        }),
      });
      const { access_token: token } = (await tokenRes.json()) as { access_token?: string };
      if (!tokenRes.ok || !token) throw new Error("token");
      const meRes = await fetch("https://discord.com/api/v10/users/@me", {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!meRes.ok) throw new Error("profile");
      const me = (await meRes.json()) as { id: string; username: string; global_name?: string };

      const session: DiscordSessionPayload = {
        discordId: me.id,
        username: me.username,
        globalName: me.global_name || undefined,
        exp: Date.now() + MAX_AGE_SEC * 1000,
      };
      setSignedCookie(req, res, DISCORD_SESSION_COOKIE, session, MAX_AGE_SEC);
      return res.redirect(302, "/tentang#ulasan");
    } catch {
      return res.redirect(302, "/tentang?discord=gagal#ulasan");
    }
  }

  throw new HttpError(400, "Aksi tidak dikenal.");
});
