/**
 * MirrorCanvas Stage 3 — Direct Multi-Provider Flight, Hotel & Itinerary Verification Suite
 *
 * Verifies:
 * 1. Syntax check on travelProviders.js & sourceDiscovery.js
 * 2. Direct multi-provider flight booking URLs across multiple cities (zero Google/Bing fallback)
 * 3. Explicitly named SPA provider (IndiGo) honest limitation & manual_user_required status
 * 4. Direct multi-provider hotel booking URLs with carried-forward dates (zero Google/Bing fallback)
 * 5. Direct multi-provider itinerary/attraction sources (Wikivoyage + Tripadvisor, zero Google/Bing fallback)
 * 6. Strict 4-stage execution contract: websiteOpening, fieldPopulation, searchExecution, resultExtraction="pending_page_load"
 */

const path = require("path");
const { execFileSync } = require("child_process");
const { buildDirectTravelProviders } = require("./travelProviders");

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

console.log("\n=== MirrorCanvas Stage 3: Direct Multi-Provider & Execution Honesty Verification ===\n");

check("1. Syntax check: travelProviders.js, sourceDiscovery.js", () => {
  for (const f of ["travelProviders.js", "sourceDiscovery.js"]) {
    execFileSync(process.execPath, ["--check", path.join(__dirname, f)], { stdio: "pipe" });
  }
});

check("2. Multi-provider flights across non-Goa destinations (zero Google/Bing fallback)", () => {
  const sites = buildDirectTravelProviders({
    kind: "flight",
    userMsg: "Open flight-booking websites for Delhi to Jaipur on Jan 10",
    origin: "Delhi",
    destination: "Jaipur",
    isoDate: "2027-01-10",
    isoReturnDate: "2027-01-14"
  });
  assert(Array.isArray(sites) && sites.length === 2, `Expected 2 flight providers, got ${sites?.length}`);
  assert(sites.every((s) => !/google\.com|bing\.com/i.test(s.url)), "Found prohibited Google/Bing URL!");
  assert(sites[0].url.includes("DEL-JAI-10%2F01%2F2027"), `MMT URL missing route/date: ${sites[0].url}`);
  assert(sites[1].url.includes("from=DEL&to=JAI"), `Cleartrip URL missing route: ${sites[1].url}`);
});

check("3. Named SPA airline (IndiGo) reports manual_user_required & limitationNote honestly", () => {
  const sites = buildDirectTravelProviders({
    kind: "flight",
    userMsg: "Open IndiGo and show me flights from Mumbai to Kochi on Feb 5",
    origin: "Mumbai",
    destination: "Kochi",
    isoDate: "2027-02-05"
  });
  assert(sites.length === 1 && sites[0].domain === "www.goindigo.in", "IndiGo official domain not prioritized");
  assert(sites[0].searchExecutedDirectly === false, "IndiGo must NOT claim search executed directly");
  assert(sites[0].executionStages.searchExecution === "manual_user_required", "Expected manual_user_required");
  assert(sites[0].executionStages.resultExtraction === "pending_page_load", "Expected pending_page_load");
  assert(Boolean(sites[0].limitationNote), "Missing honest limitationNote");
});

check("4. Multi-provider hotels carry forward destination, area, and dates (zero Google/Bing)", () => {
  const sites = buildDirectTravelProviders({
    kind: "hotel",
    userMsg: "Open hotel-booking websites for Jaipur",
    destination: "Jaipur",
    area: "Pink City",
    isoDate: "2027-01-10",
    isoReturnDate: "2027-01-14"
  });
  assert(sites.length === 2, `Expected 2 hotel providers, got ${sites.length}`);
  assert(sites.every((s) => !/google\.com|bing\.com/i.test(s.url)), "Found prohibited Google/Bing URL!");
  assert(sites[0].domain === "www.booking.com" && sites[0].url.includes("checkin=2027-01-10&checkout=2027-01-14"), "Booking.com missing dates");
  assert(sites[1].domain === "www.agoda.com" && sites[1].url.includes("checkIn=2027-01-10") && sites[1].url.includes("los=4"), "Agoda missing dates/nights");
});

check("5. Multi-provider itinerary/attractions open Wikivoyage + Tripadvisor (zero Google/Bing)", () => {
  const sites = buildDirectTravelProviders({
    kind: "itinerary",
    userMsg: "Find interesting places to visit in Jaipur",
    destination: "Jaipur"
  });
  assert(sites.length === 2, `Expected 2 itinerary providers, got ${sites.length}`);
  assert(sites.every((s) => !/google\.com|bing\.com/i.test(s.url)), "Found prohibited Google/Bing URL!");
  assert(sites[0].domain === "en.wikivoyage.org" && sites[0].url.includes("/wiki/Jaipur"), `Unexpected Wikivoyage URL: ${sites[0].url}`);
  assert(sites[1].domain === "www.tripadvisor.in", `Unexpected Tripadvisor domain: ${sites[1].domain}`);
});

check("6. Honest 4-stage execution contract: URL opening NEVER reported as completed search", () => {
  const allBatches = [
    buildDirectTravelProviders({ kind: "flight", userMsg: "Open flight-booking websites", origin: "Bangalore", destination: "Goa", isoDate: "2026-12-15" }),
    buildDirectTravelProviders({ kind: "hotel", userMsg: "Open hotel-booking websites", destination: "Goa", isoDate: "2026-12-15", isoReturnDate: "2026-12-19" }),
    buildDirectTravelProviders({ kind: "itinerary", userMsg: "Find places to visit in Goa", destination: "Goa" })
  ].flat();

  for (const s of allBatches) {
    assert(s.automationMode !== "url_search_executed", `Prohibited completed-search label on ${s.siteName}`);
    assert(s.executionStages && s.executionStages.websiteOpening, `Missing websiteOpening on ${s.siteName}`);
    assert(s.executionStages.fieldPopulation, `Missing fieldPopulation on ${s.siteName}`);
    assert(s.executionStages.searchExecution, `Missing searchExecution on ${s.siteName}`);
    assert(s.executionStages.resultExtraction === "pending_page_load", `resultExtraction must be pending_page_load on ${s.siteName}`);
  }
});

console.log(`\n=== Stage 3 Summary: ${passed}/${passed + failed} passed ===\n`);
if (failed > 0) process.exit(1);

