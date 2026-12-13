import type { VercelRequest, VercelResponse } from "@vercel/node";

export interface FeedbackItem {
  id: string;
  userId: string;
  username: string;
  rating: number;
  comment: string;
  date: string;
  createdAt: string;
  isModerated?: boolean;
  discordMessageId?: string;
}

export interface CommunityHistoryItem {
  id: string;
  type: "like" | "unlike" | "comment";
  userId: string;
  username: string;
  detail: string;
  rating?: number;
  timeIso: string;
  discordMessageId?: string;
}

interface CommunityState {
  likes: string[];
  feedbacks: FeedbackItem[];
  history: CommunityHistoryItem[];
  updatedAt: string;
}

const DEFAULT_DISCORD_WEBHOOK_URL =
  "https://discord.com/api/webhooks/1581381318783275079/yoy9cWyw-IJmGw5MWMg9-HPVO3Fkk-qzf1B2ZpiCXuyLQCzEByt_tUcCav_cyHMuT4Ww";

const WEBHOOK_URL =
  process.env.DISCORD_COMMUNITY_WEBHOOK_URL || DEFAULT_DISCORD_WEBHOOK_URL;
const STATE_KEY = "joverse:community:v2";
const STATE_EMBED_MARKER = "[JOVERSE_COMMUNITY_STATE_V2]";
const MAX_FEEDBACKS = 100;
const MAX_HISTORY = 60;

declare global {
  // eslint-disable-next-line no-var
  var __joverseCommunityStateV2: CommunityState | undefined;
}

function createEmptyState(): CommunityState {
  return {
    likes: [],
    feedbacks: [],
    history: [],
    updatedAt: new Date().toISOString(),
  };
}

function getMemoryState(): CommunityState {
  if (!globalThis.__joverseCommunityStateV2) {
    globalThis.__joverseCommunityStateV2 = createEmptyState();
  }
  return globalThis.__joverseCommunityStateV2;
}

function setMemoryState(next: CommunityState): void {
  globalThis.__joverseCommunityStateV2 = next;
}

function sanitizeText(input: unknown, maxLen: number): string {
  return String(input ?? "")
    .replace(/[\r\n\t]+/g, " ")
    .trim()
    .slice(0, maxLen);
}

function sanitizeUserId(input: unknown): string {
  const clean = String(input ?? "").replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 64);
  return clean || "anon_visitor";
}

function getRedisConfig(): { url: string; token: string } | null {
  const url = process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL;
  const token =
    process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN;
  if (!url || !token) return null;
  return { url: url.replace(/\/$/, ""), token };
}

async function loadFromRedis(): Promise<CommunityState | null> {
  const cfg = getRedisConfig();
  if (!cfg) return null;

  try {
    const res = await fetch(`${cfg.url}/get/${encodeURIComponent(STATE_KEY)}`, {
      headers: { Authorization: `Bearer ${cfg.token}` },
    });
    if (!res.ok) return null;
    const json = (await res.json()) as { result?: string | null };
    if (!json.result) return createEmptyState();
    const parsed = JSON.parse(json.result) as Partial<CommunityState>;
    return {
      likes: Array.isArray(parsed.likes) ? parsed.likes : [],
      feedbacks: Array.isArray(parsed.feedbacks) ? parsed.feedbacks : [],
      history: Array.isArray(parsed.history) ? parsed.history : [],
      updatedAt:
        typeof parsed.updatedAt === "string"
          ? parsed.updatedAt
          : new Date().toISOString(),
    };
  } catch {
    return null;
  }
}

async function saveToRedis(state: CommunityState): Promise<boolean> {
  const cfg = getRedisConfig();
  if (!cfg) return false;

  try {
    const res = await fetch(`${cfg.url}/set/${encodeURIComponent(STATE_KEY)}`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${cfg.token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(JSON.stringify(state)),
    });
    return res.ok;
  } catch {
    return false;
  }
}

async function loadStateFromDiscordMessage(): Promise<CommunityState | null> {
  const messageId = process.env.DISCORD_STATE_MESSAGE_ID?.trim();
  if (!messageId) return null;

  try {
    const res = await fetch(`${WEBHOOK_URL}/messages/${messageId}`);
    if (!res.ok) return null;
    const msg = (await res.json()) as { content?: string };
    if (!msg.content || !msg.content.includes(STATE_EMBED_MARKER)) return null;
    const jsonStart = msg.content.indexOf("{");
    if (jsonStart === -1) return null;
    const parsed = JSON.parse(
      msg.content.slice(jsonStart)
    ) as Partial<CommunityState>;
    return {
      likes: Array.isArray(parsed.likes) ? parsed.likes : [],
      feedbacks: Array.isArray(parsed.feedbacks) ? parsed.feedbacks : [],
      history: Array.isArray(parsed.history) ? parsed.history : [],
      updatedAt:
        typeof parsed.updatedAt === "string"
          ? parsed.updatedAt
          : new Date().toISOString(),
    };
  } catch {
    return null;
  }
}

async function readChannelHistoryWithBotToken(): Promise<CommunityState | null> {
  const botToken = process.env.DISCORD_BOT_TOKEN?.trim();
  if (!botToken) return null;

  try {
    let channelId = process.env.DISCORD_COMMUNITY_CHANNEL_ID?.trim();
    if (!channelId) {
      const hookRes = await fetch(WEBHOOK_URL);
      if (hookRes.ok) {
        const hookJson = (await hookRes.json()) as { channel_id?: string };
        channelId = hookJson.channel_id;
      }
    }
    if (!channelId) return null;

    const msgsRes = await fetch(
      `https://discord.com/api/v10/channels/${channelId}/messages?limit=50`,
      {
        headers: { Authorization: `Bot ${botToken}` },
      }
    );
    if (!msgsRes.ok) return null;

    const messages = (await msgsRes.json()) as Array<{
      id: string;
      timestamp: string;
      embeds?: Array<{
        title?: string;
        description?: string;
        fields?: Array<{ name: string; value: string }>;
      }>;
    }>;

    const likedSet = new Set<string>();
    const feedbacks: FeedbackItem[] = [];
    const history: CommunityHistoryItem[] = [];
    const seenFeedbackUsers = new Set<string>();

    // Messages come newest-first; collect latest status for likes & comments
    const chronological = [...messages].reverse();
    for (const m of chronological) {
      const emb = m.embeds?.[0];
      if (!emb) continue;
      const fields = new Map(
        (emb.fields || []).map((f) => [f.name.toLowerCase(), f.value])
      );
      const userId = sanitizeUserId(fields.get("visitor id") || fields.get("user id"));
      const username = sanitizeText(
        fields.get("pengguna") || fields.get("reviewer") || "Developer",
        40
      );

      if (emb.title?.includes("Like")) {
        const liked = !emb.title.toLowerCase().includes("batal");
        if (liked) {
          likedSet.add(userId);
        } else {
          likedSet.delete(userId);
        }
        history.unshift({
          id: `disc_${m.id}`,
          type: liked ? "like" : "unlike",
          userId,
          username,
          detail: liked ? "Menyukai website Joverse Library" : "Membatalkan like website",
          timeIso: m.timestamp,
          discordMessageId: m.id,
        });
      } else if (emb.title?.includes("Ulasan") || emb.title?.includes("Feedback")) {
        const ratingStr = fields.get("rating") || "5";
        const ratingMatch = ratingStr.match(/[1-5]/);
        const rating = ratingMatch ? Number(ratingMatch[0]) : 5;
        const comment = sanitizeText(emb.description || fields.get("komentar") || "", 500);
        if (comment) {
          const item: FeedbackItem = {
            id: `fb_disc_${m.id}`,
            userId,
            username,
            rating,
            comment,
            date: new Date(m.timestamp).toLocaleDateString("id-ID", {
              day: "numeric",
              month: "short",
              year: "numeric",
            }),
            createdAt: m.timestamp,
            isModerated: true,
            discordMessageId: m.id,
          };
          if (!seenFeedbackUsers.has(userId)) {
            seenFeedbackUsers.add(userId);
            feedbacks.unshift(item);
          }
          history.unshift({
            id: `disc_${m.id}`,
            type: "comment",
            userId,
            username,
            detail: comment,
            rating,
            timeIso: m.timestamp,
            discordMessageId: m.id,
          });
        }
      }
    }

    return {
      likes: Array.from(likedSet),
      feedbacks: feedbacks.slice(0, MAX_FEEDBACKS),
      history: history.slice(0, MAX_HISTORY),
      updatedAt: new Date().toISOString(),
    };
  } catch {
    return null;
  }
}

async function loadState(): Promise<{
  state: CommunityState;
  persistenceMode: string;
}> {
  const redisState = await loadFromRedis();
  if (redisState) {
    setMemoryState(redisState);
    return { state: redisState, persistenceMode: "redis" };
  }

  const botState = await readChannelHistoryWithBotToken();
  if (botState) {
    setMemoryState(botState);
    return { state: botState, persistenceMode: "discord-bot" };
  }

  const msgState = await loadStateFromDiscordMessage();
  if (msgState) {
    setMemoryState(msgState);
    return { state: msgState, persistenceMode: "discord-message" };
  }

  return { state: getMemoryState(), persistenceMode: "memory+webhook" };
}

async function persistState(state: CommunityState): Promise<void> {
  state.updatedAt = new Date().toISOString();
  setMemoryState(state);
  await saveToRedis(state);
}

async function postToDiscordWebhook(payload: {
  title: string;
  description: string;
  color: number;
  fields: Array<{ name: string; value: string; inline?: boolean }>;
}): Promise<{ delivered: boolean; messageId?: string }> {
  try {
    const res = await fetch(`${WEBHOOK_URL}?wait=true`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        username: "Joverse Community Feed",
        embeds: [
          {
            title: payload.title,
            description: payload.description,
            color: payload.color,
            fields: payload.fields,
            footer: { text: "JOVERSE LIBRARY · Real-Time Web Interaction" },
            timestamp: new Date().toISOString(),
          },
        ],
      }),
    });

    if (!res.ok) {
      return { delivered: false };
    }
    const json = (await res.json()) as { id?: string };
    return { delivered: true, messageId: json.id };
  } catch {
    return { delivered: false };
  }
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET,POST,OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");
  res.setHeader("Cache-Control", "no-store, max-age=0");

  if (req.method === "OPTIONS") {
    return res.status(200).end();
  }

  if (req.method === "GET") {
    const { state, persistenceMode } = await loadState();
    return res.status(200).json({
      success: true,
      likes: state.likes,
      likeCount: state.likes.length,
      feedbacks: state.feedbacks,
      history: state.history,
      discordConnected: Boolean(WEBHOOK_URL),
      persistenceMode,
      updatedAt: state.updatedAt,
    });
  }

  if (req.method === "POST") {
    try {
      const body =
        typeof req.body === "string"
          ? JSON.parse(req.body)
          : (req.body as Record<string, unknown>) || {};
      const action = sanitizeText(body.action, 40);

      const { state } = await loadState();

      if (action === "toggle_like") {
        const userId = sanitizeUserId(body.userId);
        const username =
          sanitizeText(body.username, 40) || "Pengunjung Web";

        const alreadyLiked = state.likes.includes(userId);
        const nextLikes = alreadyLiked
          ? state.likes.filter((id) => id !== userId)
          : [...state.likes, userId];

        const nowIso = new Date().toISOString();
        const isAdded = !alreadyLiked;

        const discordResult = await postToDiscordWebhook({
          title: isAdded
            ? "👍 Like Baru di Website"
            : "↩️ Pembatalan Like di Website",
          description: isAdded
            ? `**${username}** menyukai website JOVERSE LIBRARY.`
            : `**${username}** membatalkan status suka website.`,
          color: isAdded ? 0x22c55e : 0xf59e0b,
          fields: [
            { name: "Pengguna", value: username, inline: true },
            { name: "Visitor ID", value: userId, inline: true },
            {
              name: "Total Like Sekarang",
              value: `${nextLikes.length}`,
              inline: true,
            },
          ],
        });

        const historyEntry: CommunityHistoryItem = {
          id: `hist_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
          type: isAdded ? "like" : "unlike",
          userId,
          username,
          detail: isAdded
            ? "Menyukai website Joverse Library"
            : "Membatalkan like website",
          timeIso: nowIso,
          discordMessageId: discordResult.messageId,
        };

        const nextState: CommunityState = {
          likes: nextLikes,
          feedbacks: state.feedbacks,
          history: [historyEntry, ...state.history].slice(0, MAX_HISTORY),
          updatedAt: nowIso,
        };
        await persistState(nextState);

        return res.status(200).json({
          success: true,
          liked: isAdded,
          likes: nextState.likes,
          likeCount: nextState.likes.length,
          feedbacks: nextState.feedbacks,
          history: nextState.history,
          webhookDelivered: discordResult.delivered,
          discordMessageId: discordResult.messageId,
        });
      }

      if (action === "add_feedback") {
        const fbInput = (body.feedback as Record<string, unknown>) || {};
        const userId = sanitizeUserId(fbInput.userId || body.userId);
        const username =
          sanitizeText(fbInput.username || body.username, 40) ||
          "Roblox Developer";
        const comment = sanitizeText(fbInput.comment, 500);
        const rawRating = Number(fbInput.rating);
        const rating = Number.isFinite(rawRating)
          ? Math.min(5, Math.max(1, Math.round(rawRating)))
          : 5;

        if (!comment) {
          return res.status(400).json({
            success: false,
            error: "Komentar tidak boleh kosong.",
          });
        }

        const nowIso = new Date().toISOString();
        const starsText = "★".repeat(rating) + "☆".repeat(5 - rating);

        const discordResult = await postToDiscordWebhook({
          title: "💬 Ulasan & Feedback Baru di Website",
          description: comment,
          color: 0x38bdf8,
          fields: [
            { name: "Reviewer", value: username, inline: true },
            {
              name: "Rating",
              value: `${starsText} (${rating}/5)`,
              inline: true,
            },
            { name: "Visitor ID", value: userId, inline: true },
          ],
        });

        const newFeedback: FeedbackItem = {
          id: sanitizeText(fbInput.id, 64) || `fb_${Date.now()}`,
          userId,
          username,
          rating,
          comment,
          date:
            sanitizeText(fbInput.date, 32) ||
            new Date().toLocaleDateString("id-ID", {
              day: "numeric",
              month: "short",
              year: "numeric",
            }),
          createdAt: nowIso,
          isModerated: true,
          discordMessageId: discordResult.messageId,
        };

        const filteredFeedbacks = state.feedbacks.filter(
          (f) => f.userId !== userId
        );
        const nextFeedbacks = [newFeedback, ...filteredFeedbacks].slice(
          0,
          MAX_FEEDBACKS
        );

        const historyEntry: CommunityHistoryItem = {
          id: `hist_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
          type: "comment",
          userId,
          username,
          detail: comment,
          rating,
          timeIso: nowIso,
          discordMessageId: discordResult.messageId,
        };

        const nextState: CommunityState = {
          likes: state.likes,
          feedbacks: nextFeedbacks,
          history: [historyEntry, ...state.history].slice(0, MAX_HISTORY),
          updatedAt: nowIso,
        };
        await persistState(nextState);

        return res.status(200).json({
          success: true,
          likes: nextState.likes,
          likeCount: nextState.likes.length,
          feedbacks: nextState.feedbacks,
          history: nextState.history,
          webhookDelivered: discordResult.delivered,
          discordMessageId: discordResult.messageId,
        });
      }

      if (action === "delete_feedback") {
        const targetId = sanitizeText(body.id, 64);
        const nextFeedbacks = state.feedbacks.filter((f) => f.id !== targetId);
        const nextState: CommunityState = {
          ...state,
          feedbacks: nextFeedbacks,
          updatedAt: new Date().toISOString(),
        };
        await persistState(nextState);
        return res.status(200).json({
          success: true,
          likes: nextState.likes,
          feedbacks: nextState.feedbacks,
          history: nextState.history,
        });
      }

      return res.status(400).json({
        success: false,
        error: "Action tidak dikenali.",
      });
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : "Invalid request payload";
      return res.status(400).json({
        success: false,
        error: message,
      });
    }
  }

  return res.status(405).json({ error: "Method not allowed" });
}
