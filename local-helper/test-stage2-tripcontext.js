/**
 * MirrorCanvas Stage 2 — Automated Unified TaskContext / TripContext Verification Suite
 */

const fs = require("fs");
const os = require("os");
const path = require("path");
const { execFileSync } = require("child_process");
const { TaskContextStore } = require("./taskContext");

let passed = 0;
let failed = 0;

function check(name, fn) {
  try {
    fn();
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

console.log("\n=== MirrorCanvas Stage 2: Unified TaskContext / TripContext Verification ===\n");

check("1. Syntax check: taskContext.js, server.js, sourceDiscovery.js", () => {
  for (const f of ["taskContext.js", "server.js", "sourceDiscovery.js"]) {
    execFileSync(process.execPath, ["--check", path.join(__dirname, f)], { stdio: "pipe" });
  }
});

check("2. Confirmed facts are NEVER overwritten by inferred/unverified guesses", () => {
  const store = new TaskContextStore({ persist: false });
  const ctx = store.createConversationalTask("Planning a trip from Delhi to Jaipur from Jan 10 to Jan 14");

  store.mergeStructuredState(ctx.taskId, {
    domain: "travel",
    facts: {
      origin: { value: "Delhi", status: "confirmed", sourceId: "user", sourceTitle: "User statement" },
      destination: { value: "Jaipur", status: "confirmed", sourceId: "user", sourceTitle: "User statement" },
      departureDate: { value: "2027-01-10", status: "confirmed", sourceId: "user", sourceTitle: "User statement" },
      returnDate: { value: "2027-01-14", status: "confirmed", sourceId: "user", sourceTitle: "User statement" }
    }
  });

  // Attempt to overwrite confirmed returnDate with an inferred 2-night guess
  store.mergeStructuredState(ctx.taskId, {
    facts: {
      returnDate: { value: "2027-01-12", status: "inferred", sourceId: "system", sourceTitle: "Provisional guess" }
    }
  });

  const summary = store.getPromptSummary(ctx);
  assert(summary.structuredState.parameters.returnDate === "2027-01-14", "Confirmed returnDate was overwritten!");
  assert(summary.structuredState.facts.returnDate.status === "confirmed", "Status degraded from confirmed!");
  assert(summary.structuredState.inferred.length === 0, "Spurious inferred entry added");
});

check("3. Flight & hotel shortlisting, selection, provenance, and changeHistory diff", () => {
  const store = new TaskContextStore({ persist: false });
  const ctx = store.createConversationalTask("Trip from Mumbai to Tokyo May 2 to May 8");
  store.mergeStructuredState(ctx.taskId, {
    domain: "travel",
    unverified: ["Flight options not yet shortlisted", "Hotel accommodation not yet shortlisted"]
  });

  const f1 = store.upsertTripOption(
    ctx.taskId,
    "flight",
    {
      airline: "ANA",
      flightNumber: "NH-830",
      departAirport: "BOM",
      arriveAirport: "NRT",
      arriveTime: "11:15 PM",
      sourceId: "tile_ana",
      sourceTitle: "MakeMyTrip Flights",
      quote: "ANA NH-830 Arrive NRT 11:15 PM"
    },
    { select: true }
  );
  assert(f1.selected.label === "ANA NH-830", "First flight not selected");
  assert(f1.selected.sourceId === "tile_ana", "Provenance sourceId lost");
  assert(f1.changeEvent === null, "First selection should not emit a replacement changeEvent");

  // Replace selected flight -> must record changeHistory diff
  const f2 = store.upsertTripOption(
    ctx.taskId,
    "flight",
    {
      airline: "JAL",
      flightNumber: "JL-740",
      departAirport: "BOM",
      arriveAirport: "NRT",
      arriveTime: "2:30 PM",
      sourceId: "tile_jal",
      sourceTitle: "Cleartrip Flights",
      quote: "JAL JL-740 Arrive NRT 2:30 PM"
    },
    { select: true }
  );
  assert(f2.selected.label === "JAL JL-740", "Second flight not selected");
  assert(f2.changeEvent && f2.changeEvent.prevLabel === "ANA NH-830" && f2.changeEvent.nextLabel === "JAL JL-740", "Missing changeHistory diff");

  const st = store.getPromptSummary(ctx).structuredState;
  assert(st.flights.shortlisted.length === 2, "Both flights should remain shortlisted");
  assert(st.changeHistory.length === 1, "changeHistory should have 1 swap event");
  assert(!st.unverified.some((u) => u.text.toLowerCase().includes("flight options")), "Flight unverified gap should auto-resolve");
});

check("4. Itinerary items & geoCache storage with provenance", () => {
  const store = new TaskContextStore({ persist: false });
  const ctx = store.createConversationalTask("Trip to Tokyo");
  store.upsertItineraryItem(ctx.taskId, {
    name: "Senso-ji Temple",
    area: "Asakusa",
    visitingHours: "6:00 AM - 5:00 PM",
    status: "confirmed",
    sourceId: "tile_wiki",
    sourceTitle: "Wikivoyage Tokyo",
    quote: "Senso-ji main hall open 6:00 AM - 5:00 PM"
  });
  store.setGeoCacheEntry(ctx.taskId, "shinjuku|asakusa", {
    method: "driving_osrm",
    distanceKm: 11.4,
    durationMin: 28
  });

  const st = store.getPromptSummary(ctx).structuredState;
  assert(st.itinerary.length === 1 && st.itinerary[0].name === "Senso-ji Temple", "Itinerary item not persisted");
  assert(st.geoCache["shinjuku|asakusa"].distanceKm === 11.4, "Geo cache entry missing");
});

check("5. Disk persistence round-trip preserves full TripContext across restarts", () => {
  const tmpFile = path.join(os.tmpdir(), `mc-test-ctx-${Date.now()}.json`);
  try {
    const store1 = new TaskContextStore({ persist: true, persistPath: tmpFile });
    const ctx = store1.createConversationalTask("Bangalore to Goa Dec 15-19");
    store1.mergeStructuredState(ctx.taskId, {
      domain: "travel",
      facts: {
        origin: { value: "Bangalore", status: "confirmed", sourceId: "user", sourceTitle: "User" },
        destination: { value: "Goa", status: "confirmed", sourceId: "user", sourceTitle: "User" }
      }
    });
    // Flush synchronously for deterministic test
    fs.writeFileSync(tmpFile, JSON.stringify([...store1.contexts.values()], null, 2), "utf8");

    const store2 = new TaskContextStore({ persist: true, persistPath: tmpFile });
    const reloaded = store2.getActiveTravelTask(ctx.taskId);
    assert(reloaded && reloaded.structuredState.parameters.destination === "Goa", "Reloaded store missing Goa TripContext");
    assert(reloaded.structuredState.facts.origin.status === "confirmed", "Reloaded provenance lost");
  } finally {
    try { fs.unlinkSync(tmpFile); } catch (_) {}
  }
});

check("6. Unrelated non-travel tasks remain isolated from active travel task", () => {
  const store = new TaskContextStore({ persist: false });
  const travel = store.createConversationalTask("Trip to Goa");
  store.mergeStructuredState(travel.taskId, { domain: "travel", parameters: { destination: "Goa" } });

  const laptop = store.createConversationalTask("Compare MacBook Air vs ThinkPad");
  assert(laptop.structuredState.domain === null, "Laptop task should not inherit travel domain");
  assert(store.getActiveTravelTask(null).taskId === travel.taskId, "getActiveTravelTask should return travel task, not laptop task");
});

console.log(`\n=== Stage 2 Summary: ${passed}/${passed + failed} passed ===\n`);
if (failed > 0) process.exit(1);

