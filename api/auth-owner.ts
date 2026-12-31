import { hasDb } from "./_db.js";
import { api, cleanText, first, HttpError, rateLimit, readBody, requireSameOrigin } from "./_http.js";
import { changePassword, currentOwner, endSession, login, requireOwner, startSession } from "./_owner.js";

const password = (value: unknown) => (typeof value === "string" ? value.trim().slice(0, 200) : "");

export default api(async (req, res) => {
  const action = first(req.query.action) || "session";

  if (req.method === "GET" && action === "session") {
    const owner = await currentOwner(req);
    return res.status(200).json({ user: owner && { username: owner.username } });
  }
  if (req.method !== "POST") throw new HttpError(405, "Metode tidak didukung.");
  requireSameOrigin(req);

  if (action === "logout") {
    await endSession(req, res);
    return res.status(200).json({ success: true });
  }

  if (action === "login") {
    if (!hasDb()) throw new HttpError(503, "Database belum dihubungkan di server.");
    await rateLimit(req, "login", 6, 15 * 60);
    const body = readBody(req);
    const owner = await login(cleanText(body.username, 80), password(body.password));
    await startSession(req, res, owner);
    return res.status(200).json({ user: { username: owner.username } });
  }

  if (action === "password") {
    const owner = await requireOwner(req);
    await rateLimit(req, "password", 6, 15 * 60);
    const body = readBody(req);
    await changePassword(owner, password(body.current), password(body.next));
    // Semua perangkat lain keluar; perangkat ini mendapat sesi baru.
    await startSession(req, res, owner);
    return res.status(200).json({ success: true });
  }

  throw new HttpError(400, "Aksi tidak dikenal.");
});
