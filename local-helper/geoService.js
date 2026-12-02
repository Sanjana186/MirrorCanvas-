/**
 * MirrorCanvas Stage 5 — Verified Geographic Distance & Transit Intelligence
 *
 * Principles:
 * - Uses OpenStreetMap Nominatim (geocoding) + OSRM (road driving distance & duration).
 * - Clearly distinguishes:
 *     - "driving_osrm": verified road driving distance (km) + estimated driving duration (min) + straight-line (km)
 *     - "straight_line_haversine": straight-line distance only (when OSRM routing is unavailable; NEVER invents drive time!)
 *     - "unverified": returned honestly whenever geocoding fails or offline
 * - Caches results in memory + local-helper/.cache/geo-cache.json to stay fast and polite.
 */

const fs = require("fs");
const path = require("path");

const CACHE_PATH = path.join(__dirname, ".cache", "geo-cache.json");
const USER_AGENT = "MirrorCanvas-LocalHelper/2.2 (local-travel-workspace)";

let memCache = { places: {}, routes: {} };
let cacheLoaded = false;
let saveTimer = null;

function loadCache() {
  if (cacheLoaded) return;
  cacheLoaded = true;
  try {
    if (fs.existsSync(CACHE_PATH)) {
      const parsed = JSON.parse(fs.readFileSync(CACHE_PATH, "utf8"));
      if (parsed && typeof parsed === "object") {
        memCache.places = parsed.places || {};
        memCache.routes = parsed.routes || {};
      }
    }
  } catch (_) {}
}

function scheduleCacheSave() {
  if (process.env.MC_DISABLE_GEO_CACHE === "1") return;
  if (saveTimer) clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    saveTimer = null;
    fs.promises
      .mkdir(path.dirname(CACHE_PATH), { recursive: true })
      .then(() => fs.promises.writeFile(CACHE_PATH, JSON.stringify(memCache, null, 2), "utf8"))
      .catch(() => {});
  }, 300);
}

function haversineKm(lat1, lon1, lat2, lon2) {
  const toRad = (deg) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Number((R * c).toFixed(1));
}

async function fetchJsonWithTimeout(url, timeoutMs = 4000, fetchImpl = fetch) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetchImpl(url, {
      headers: { "User-Agent": USER_AGENT, Accept: "application/json" },
      signal: controller.signal
    });
    clearTimeout(timer);
    if (!res.ok) return { ok: false, status: res.status };
    return { ok: true, data: await res.json() };
  } catch (err) {
    clearTimeout(timer);
    return { ok: false, reason: err.message || "network_error" };
  }
}

async function geocodePlace(placeName = "", contextHint = "", opts = {}) {
  loadCache();
  const raw = String(placeName || "").trim();
  if (!raw) return { ok: false, status: "unverified", reason: "empty_place" };

  const fullQuery =
    contextHint && !raw.toLowerCase().includes(String(contextHint).toLowerCase())
      ? `${raw}, ${contextHint}`
      : raw;
  const key = fullQuery.toLowerCase();

  if (!opts.bypassCache && memCache.places[key]) {
    return memCache.places[key];
  }

  const fetchImpl = opts.fetchImpl || fetch;
  const url = `https://nominatim.openstreetmap.org/search?format=json&limit=1&q=${encodeURIComponent(fullQuery)}`;
  const res = await fetchJsonWithTimeout(url, opts.timeoutMs || 4000, fetchImpl);
  if (!res.ok || !Array.isArray(res.data) || res.data.length === 0) {
    return {
      ok: false,
      status: "unverified",
      query: fullQuery,
      reason: res.reason || "place_not_found"
    };
  }

  const hit = res.data[0];
  const lat = Number(hit.lat);
  const lon = Number(hit.lon);
  if (!Number.isFinite(lat) || !Number.isFinite(lon)) {
    return { ok: false, status: "unverified", query: fullQuery, reason: "invalid_coordinates" };
  }

  const result = {
    ok: true,
    status: "verified",
    query: fullQuery,
    lat,
    lon,
    displayName: String(hit.display_name || fullQuery).slice(0, 180),
    source: "openstreetmap_nominatim"
  };

  if (!opts.bypassCache) {
    memCache.places[key] = result;
    scheduleCacheSave();
  }
  return result;
}

/**
 * Computes verified road driving distance & duration (via OSRM) with labeled Haversine straight-line fallback.
 * Never fabricates drive time when routing is unavailable.
 */
async function computeTravelDistance(placeA, placeB, opts = {}) {
  loadCache();
  const aName = String(placeA || "").trim();
  const bName = String(placeB || "").trim();
  const hint = String(opts.contextHint || "").trim();
  if (!aName || !bName) {
    return { ok: false, method: "unverified", distanceKm: null, durationMin: null, straightLineKm: null, reason: "missing_place" };
  }

  const routeKey = `${aName.toLowerCase()}|${bName.toLowerCase()}|${hint.toLowerCase()}`;
  if (!opts.bypassCache && memCache.routes[routeKey]) {
    return memCache.routes[routeKey];
  }

  const [geoA, geoB] = await Promise.all([
    geocodePlace(aName, hint, opts),
    geocodePlace(bName, hint, opts)
  ]);

  if (!geoA.ok || !geoB.ok) {
    return {
      ok: false,
      method: "unverified",
      placeA: aName,
      placeB: bName,
      distanceKm: null,
      durationMin: null,
      straightLineKm: null,
      reason: !geoA.ok ? `Could not geocode "${aName}" (${geoA.reason})` : `Could not geocode "${bName}" (${geoB.reason})`
    };
  }

  const straightLineKm = haversineKm(geoA.lat, geoA.lon, geoB.lat, geoB.lon);
  const fetchImpl = opts.fetchImpl || fetch;
  const osrmUrl = `https://router.project-osrm.org/route/v1/driving/${geoA.lon},${geoA.lat};${geoB.lon},${geoB.lat}?overview=false`;
  const routeRes = await fetchJsonWithTimeout(osrmUrl, opts.timeoutMs || 4000, fetchImpl);

  if (routeRes.ok && routeRes.data && Array.isArray(routeRes.data.routes) && routeRes.data.routes[0]) {
    const r0 = routeRes.data.routes[0];
    const distanceKm = Number((r0.distance / 1000).toFixed(1));
    const durationMin = Math.max(1, Math.round(r0.duration / 60));
    const verified = {
      ok: true,
      method: "driving_osrm",
      placeA: aName,
      placeB: bName,
      coordsA: { lat: geoA.lat, lon: geoA.lon },
      coordsB: { lat: geoB.lat, lon: geoB.lon },
      distanceKm,
      durationMin,
      straightLineKm,
      source: "osrm_driving"
    };
    if (!opts.bypassCache) {
      memCache.routes[routeKey] = verified;
      scheduleCacheSave();
    }
    return verified;
  }

  // OSRM unavailable -> return straight-line distance ONLY, never invent driving duration!
  return {
    ok: true,
    method: "straight_line_haversine",
    placeA: aName,
    placeB: bName,
    coordsA: { lat: geoA.lat, lon: geoA.lon },
    coordsB: { lat: geoB.lat, lon: geoB.lon },
    distanceKm: null,
    durationMin: null,
    straightLineKm,
    source: "haversine_straight_line",
    note: "Road driving distance and travel time are unverified (routing service unavailable); showing straight-line distance only."
  };
}

module.exports = {
  haversineKm,
  geocodePlace,
  computeTravelDistance
};

