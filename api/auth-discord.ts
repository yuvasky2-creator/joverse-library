import crypto from "crypto";
import type { VercelRequest, VercelResponse } from "@vercel/node";
import {
  clearSessionCookie,
  DISCORD_SESSION_COOKIE,
  DiscordSessionPayload,
  getOriginUrl,
  OAUTH_STATE_COOKIE,
  parseCookies,
  readDiscordSession,
  setSignedCookie,
  verifyToken,
} from "./_session";

const INVITE_CODE = process.env.DISCORD_INVITE_CODE?.trim() || "BrRNSzxTEW";
const SESSION_MAX_AGE_SEC = 60 * 60 * 24 * 7; // 7 hari
const MEMBERSHIP_RECHECK_MS = 5 * 60 * 1000; // Re-verify ke Discord API tiap 5 menit

declare global {
  // eslint-disable-next-line no-var
  var __joverseResolvedGuildId: string | undefined;
}

async function resolveGuildId(): Promise<string> {
  const envGuild = process.env.DISCORD_GUILD_ID?.trim();
  if (envGuild) return envGuild;
  if (globalThis.__joverseResolvedGuildId) return globalThis.__joverseResolvedGuildId;

  try {
    const res = await fetch(`https://discord.com/api/v10/invites/${INVITE_CODE}`);
    if (res.ok) {
      const json = (await res.json()) as { guild?: { id?: string } };
      if (json.guild?.id) {
        globalThis.__joverseResolvedGuildId = json.guild.id;
        return json.guild.id;
      }
    }
  } catch {
    // ignore
  }
  return "";
}

async function verifyGuildMembership(
  accessToken: string,
  discordUserId: string,
  guildId: string
): Promise<{ ok: boolean; isMember: boolean }> {
  if (!guildId) {
    return { ok: false, isMember: false };
  }

  // 1. Jika DISCORD_BOT_TOKEN diset, cek langsung endpoint server member (paling akurat)
  const botToken = process.env.DISCORD_BOT_TOKEN?.trim();
  if (botToken) {
    try {
      const botRes = await fetch(
        `https://discord.com/api/v10/guilds/${guildId}/members/${discordUserId}`,
        { headers: { Authorization: `Bot ${botToken}` } }
      );
      if (botRes.ok) return { ok: true, isMember: true };
      if (botRes.status === 404) return { ok: true, isMember: false };
    } catch {
      // fall back to OAuth guilds check
    }
  }

  // 2. Cek daftar server pengguna via OAuth scope `guilds`
  try {
    const guildsRes = await fetch("https://discord.com/api/v10/users/@me/guilds", {
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    if (!guildsRes.ok) {
      return { ok: false, isMember: false };
    }
    const guilds = (await guildsRes.json()) as Array<{ id: string }>;
    const isMember = Array.isArray(guilds) && guilds.some((g) => g.id === guildId);
    return { ok: true, isMember };
  } catch {
    return { ok: false, isMember: false };
  }
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  res.setHeader("Cache-Control", "no-store, max-age=0");

  const clientId = process.env.DISCORD_CLIENT_ID?.trim() || "";
  const clientSecret = process.env.DISCORD_CLIENT_SECRET?.trim() || "";
  const isOAuthConfigured = Boolean(clientId && clientSecret);

  const action = String(req.query.action || "session").toLowerCase();

  // 1. Cek sesi verifikasi Discord saat ini (dari HttpOnly Signed Cookie)
  if (req.method === "GET" && (action === "session" || action === "recheck")) {
    const session = readDiscordSession(req);
    const guildId = await resolveGuildId();

    if (!session) {
      return res.status(200).json({
        success: true,
        configured: isOAuthConfigured,
        guildResolved: Boolean(guildId),
        authenticated: false,
        isMember: false,
        user: null,
      });
    }

    let currentIsMember = session.isMember;
    let recheckFailed = false;

    const needsRecheck =
      action === "recheck" ||
      !session.isMember ||
      Date.now() - session.checkedAt > MEMBERSHIP_RECHECK_MS;

    if (needsRecheck && session.accessToken && (guildId || session.guildId)) {
      const targetGuild = guildId || session.guildId;
      const check = await verifyGuildMembership(
        session.accessToken,
        session.discordId,
        targetGuild
      );
      if (check.ok) {
        currentIsMember = check.isMember;
        const updatedSession: DiscordSessionPayload = {
          ...session,
          guildId: targetGuild,
          isMember: check.isMember,
          checkedAt: Date.now(),
        };
        setSignedCookie(
          req,
          res,
          DISCORD_SESSION_COOKIE,
          updatedSession,
          SESSION_MAX_AGE_SEC
        );
      } else {
        recheckFailed = true;
      }
    }

    return res.status(200).json({
      success: true,
      configured: isOAuthConfigured,
      guildResolved: Boolean(guildId || session.guildId),
      authenticated: true,
      isMember: currentIsMember,
      recheckFailed,
      user: {
        id: session.discordId,
        username: session.username,
        globalName: session.globalName,
        avatarUrl: session.avatarUrl,
      },
    });
  }

  // 2. Mulai alur Discord OAuth2 Redirect
  if (req.method === "GET" && action === "login") {
    if (!isOAuthConfigured) {
      return res.status(503).json({
        success: false,
        error:
          "DISCORD_CLIENT_ID dan DISCORD_CLIENT_SECRET belum dikonfigurasi pada Environment Variables server.",
      });
    }

    const origin = getOriginUrl(req);
    const redirectUri = `${origin}/api/auth/discord?action=callback`;
    const state = crypto.randomBytes(16).toString("hex");

    setSignedCookie(
      req,
      res,
      OAUTH_STATE_COOKIE,
      { state, exp: Date.now() + 10 * 60 * 1000 },
      600
    );

    const authUrl = new URL("https://discord.com/api/oauth2/authorize");
    authUrl.searchParams.set("client_id", clientId);
    authUrl.searchParams.set("redirect_uri", redirectUri);
    authUrl.searchParams.set("response_type", "code");
    authUrl.searchParams.set("scope", "identify guilds");
    authUrl.searchParams.set("state", state);
    authUrl.searchParams.set("prompt", "none");

    return res.redirect(302, authUrl.toString());
  }

  // 3. Callback Discord OAuth2
  if (req.method === "GET" && action === "callback") {
    const origin = getOriginUrl(req);
    const code = String(req.query.code || "");
    const returnedState = String(req.query.state || "");
    const oauthError = String(req.query.error || "");

    if (oauthError) {
      clearSessionCookie(req, res, OAUTH_STATE_COOKIE);
      return res.redirect(302, `${origin}/?discord_auth=cancelled`);
    }

    if (!isOAuthConfigured || !code || !returnedState) {
      return res.redirect(302, `${origin}/?discord_auth=error`);
    }

    const cookies = parseCookies(req);
    const savedStateObj = verifyToken<{ state: string; exp: number }>(
      cookies[OAUTH_STATE_COOKIE]
    );
    clearSessionCookie(req, res, OAUTH_STATE_COOKIE);

    if (!savedStateObj || savedStateObj.state !== returnedState) {
      return res.redirect(302, `${origin}/?discord_auth=state_mismatch`);
    }

    const redirectUri = `${origin}/api/auth/discord?action=callback`;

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

      if (!tokenRes.ok) {
        return res.redirect(302, `${origin}/?discord_auth=token_failed`);
      }

      const tokenData = (await tokenRes.json()) as { access_token?: string };
      const accessToken = tokenData.access_token;
      if (!accessToken) {
        return res.redirect(302, `${origin}/?discord_auth=token_missing`);
      }

      const meRes = await fetch("https://discord.com/api/v10/users/@me", {
        headers: { Authorization: `Bearer ${accessToken}` },
      });
      if (!meRes.ok) {
        return res.redirect(302, `${origin}/?discord_auth=profile_failed`);
      }

      const me = (await meRes.json()) as {
        id: string;
        username: string;
        global_name?: string;
        avatar?: string;
      };

      const guildId = await resolveGuildId();
      const check = await verifyGuildMembership(accessToken, me.id, guildId);

      const avatarUrl = me.avatar
        ? `https://cdn.discordapp.com/avatars/${me.id}/${me.avatar}.png?size=128`
        : "/joverse-library-logo.png";

      const sessionPayload: DiscordSessionPayload = {
        discordId: me.id,
        username: me.username,
        globalName: me.global_name || me.username,
        avatarUrl,
        isMember: check.ok && check.isMember,
        guildId,
        accessToken,
        checkedAt: Date.now(),
        exp: Date.now() + SESSION_MAX_AGE_SEC * 1000,
      };

      setSignedCookie(
        req,
        res,
        DISCORD_SESSION_COOKIE,
        sessionPayload,
        SESSION_MAX_AGE_SEC
      );

      return res.redirect(
        302,
        sessionPayload.isMember
          ? `${origin}/?discord_auth=verified`
          : `${origin}/?discord_auth=not_member`
      );
    } catch {
      return res.redirect(302, `${origin}/?discord_auth=error`);
    }
  }

  // 4. Logout Discord Session
  if (req.method === "POST" && action === "logout") {
    clearSessionCookie(req, res, DISCORD_SESSION_COOKIE);
    return res.status(200).json({ success: true });
  }

  return res.status(405).json({ error: "Method or action not allowed" });
}
