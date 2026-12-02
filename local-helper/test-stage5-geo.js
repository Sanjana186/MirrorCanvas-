/**
 * MirrorCanvas Stage 5 — Geographic & Itinerary Intelligence Verification Suite
 */

const path = require("path");
const { execFileSync } = require("child_process");
const { haversineKm, computeTravelDistance } = require("./geoService");

let passed = 0;
let failed = 0;

async function check(name, fn) {
  try {
    await fn();
    console.log(`  PASS  ${name}`);
    passed += 1;
  } catch (err) {
    console.error(`  FAIL  ${name}\n        -> ${err.message}`);
    failed += 1;
  }
}

function assert(cond, msg) {
  if (!cond) throw new Error(msg || "Assertion failed");
}

async function main() {
  console.log("\n=== MirrorCanvas Stage 5: Geographic & Itinerary Intelligence Verification ===\n");

  await check("1. Syntax check: geoService.js, sourceDiscovery.js, server.js", () => {
    for (const f of ["geoService.js", "sourceDiscovery.js", "server.js"]) {
      execFileSync(process.execPath, ["--check", path.join(__dirname, f)], { stdio: "pipe" });
    }
  });

  await check("2. Haversine straight-line calculation accuracy (multi-city)", () => {
    // Baga (15.5553, 73.7517) to Palolem (15.0100, 74.0232) ~ 67.3 km
    const goaKm = haversineKm(15.5553, 73.7517, 15.01, 74.0232);
    assert(goaKm >= 64 && goaKm <= 71, `Unexpected Goa straight-line km: ${goaKm}`);

    // Shinjuku (35.6938, 139.7034) to Asakusa (35.7148, 139.7967) ~ 8.7 km
    const tokyoKm = haversineKm(35.6938, 139.7034, 35.7148, 139.7967);
    assert(tokyoKm >= 7.5 && tokyoKm <= 10.5, `Unexpected Tokyo straight-line km: ${tokyoKm}`);
  });

  await check("3. Verified driving_osrm returns road distance, duration, and straight-line distinctly", async () => {
    const mockFetch = async (url) => {
      if (url.includes("nominatim") && url.includes("Baga")) {
        return { ok: true, json: async () => [{ lat: "15.5553", lon: "73.7517", display_name: "Baga, North Goa" }] };
      }
      if (url.includes("nominatim") && url.includes("Palolem")) {
        return { ok: true, json: async () => [{ lat: "15.0100", lon: "74.0232", display_name: "Palolem, South Goa" }] };
      }
      if (url.includes("router.project-osrm.org")) {
        return { ok: true, json: async () => ({ routes: [{ distance: 84200, duration: 6420 }] }) };
      }
      return { ok: false, status: 404 };
    };

    const res = await computeTravelDistance("Baga", "Palolem", { contextHint: "Goa", bypassCache: true, fetchImpl: mockFetch });
    assert(res.ok && res.method === "driving_osrm", `Expected driving_osrm, got ${res.method}`);
    assert(res.distanceKm === 84.2, `Expected 84.2 km, got ${res.distanceKm}`);
    assert(res.durationMin === 107, `Expected 107 min, got ${res.durationMin}`);
    assert(res.straightLineKm >= 64 && res.straightLineKm <= 71, "Missing distinct straightLineKm");
  });

  await check("4. OSRM failure falls back to straight_line_haversine & NEVER fabricates drive time", async () => {
    const mockFetch = async (url) => {
      if (url.includes("nominatim") && url.includes("Baga")) {
        return { ok: true, json: async () => [{ lat: "15.5553", lon: "73.7517", display_name: "Baga" }] };
      }
      if (url.includes("nominatim") && url.includes("Palolem")) {
        return { ok: true, json: async () => [{ lat: "15.0100", lon: "74.0232", display_name: "Palolem" }] };
      }
      throw new Error("OSRM timeout");
    };

    const res = await computeTravelDistance("Baga", "Palolem", { contextHint: "Goa", bypassCache: true, fetchImpl: mockFetch });
    assert(res.ok && res.method === "straight_line_haversine", `Expected straight_line_haversine, got ${res.method}`);
    assert(res.distanceKm === null && res.durationMin === null, "Must NOT fabricate driving distance or duration!");
    assert(res.straightLineKm >= 64 && res.straightLineKm <= 71, "Expected valid straightLineKm");
  });

  await check("5. Offline/unknown place returns method=unverified & NEVER fabricates distance", async () => {
    const mockFetch = async () => ({ ok: true, json: async () => [] });
    const res = await computeTravelDistance("Atlantis Nonexistent", "Baga", { bypassCache: true, fetchImpl: mockFetch });
    assert(res.ok === false && res.method === "unverified", `Expected unverified, got ${res.method}`);
    assert(res.distanceKm === null && res.durationMin === null && res.straightLineKm === null, "Must not invent numbers");
  });

  console.log(`\n=== Stage 5 Summary: ${passed}/${passed + failed} passed ===\n`);
  if (failed > 0) process.exit(1);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});

