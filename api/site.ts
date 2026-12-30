import { DEFAULT_MAPS, MAP_CATEGORIES, SERVICES } from "../shared/content.js";
import type { MapCategory, ServicePrice, StudioMap } from "../shared/content.js";
import { readDb, updateDb } from "./_db.js";
import type { PermanentDatabase } from "./_db.js";
import { api, cleanText, HttpError, readBody, requireSameOrigin } from "./_http.js";
import { readStaffSession } from "./_session.js";

const siteOf = (db: PermanentDatabase) => ({
  maps: db.site.maps ?? DEFAULT_MAPS,
  services: SERVICES.map((s) => ({ ...s, ...db.site.prices[s.id] })),
});

/** Konten yang bisa diubah staf: daftar map portofolio dan harga layanan. */
export default api(async (req, res) => {
  if (req.method === "GET") return res.status(200).json(siteOf(await readDb()));
  if (req.method !== "POST") throw new HttpError(405, "Metode tidak didukung.");
  requireSameOrigin(req);
  if (!readStaffSession(req)) {
    throw new HttpError(403, "Khusus Owner atau Admin. Silakan login ulang.");
  }
  const body = readBody(req);

  if (body.action === "save_map") {
    const placeId = cleanText(body.placeId, 20);
    const map: StudioMap = {
      id: `map_${placeId}`,
      placeId,
      title: cleanText(body.title, 100),
      category: body.category as MapCategory,
      description: cleanText(body.description, 400),
      status: body.status === "private" ? "private" : "published",
    };
    if (!/^\d{5,20}$/.test(placeId)) throw new HttpError(400, "Link atau Place ID Roblox tidak valid.");
    if (!map.title) throw new HttpError(400, "Judul map wajib diisi.");
    if (!MAP_CATEGORIES.includes(map.category)) throw new HttpError(400, "Kategori tidak dikenal.");

    const site = await updateDb((db) => {
      const maps = [...(db.site.maps ?? DEFAULT_MAPS)];
      const index = maps.findIndex((m) => m.placeId === placeId);
      if (index >= 0) maps[index] = { ...map, id: maps[index].id };
      else maps.unshift(map);
      if (maps.length > 50) throw new HttpError(400, "Maksimal 50 map.");
      db.site.maps = maps;
      return siteOf(db);
    });
    return res.status(200).json(site);
  }

  if (body.action === "delete_map") {
    const placeId = cleanText(body.placeId, 20);
    const site = await updateDb((db) => {
      db.site.maps = (db.site.maps ?? DEFAULT_MAPS).filter((m) => m.placeId !== placeId);
      return siteOf(db);
    });
    return res.status(200).json(site);
  }

  if (body.action === "save_price") {
    const service = SERVICES.find((s) => s.id === body.serviceId);
    if (!service) throw new HttpError(400, "Layanan tidak ditemukan.");
    const price: ServicePrice = { fullRange: cleanText(body.fullRange, 60) };
    if (!price.fullRange) throw new HttpError(400, "Rentang harga wajib diisi.");
    if (service.freeAssetTier) price.freeAssetTier = cleanText(body.freeAssetTier, 60);
    if (service.premiumAssetTier) price.premiumAssetTier = cleanText(body.premiumAssetTier, 60);

    const site = await updateDb((db) => {
      db.site.prices[service.id] = price;
      return siteOf(db);
    });
    return res.status(200).json(site);
  }

  throw new HttpError(400, "Aksi tidak dikenal.");
});
