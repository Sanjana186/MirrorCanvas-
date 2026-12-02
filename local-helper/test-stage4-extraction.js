/**
 * MirrorCanvas Stage 4 — Structured Extraction, Provenance & NL Shortlist/Selection Verification
 */

const path = require("path");
const { execFileSync } = require("child_process");
const { extractStructuredTravelItems, parseShortlistOrSelectionCommand } = require("./travelExtractor");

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

console.log("\n=== MirrorCanvas Stage 4: Extraction, Provenance & NL Selection Verification ===\n");

check("1. Syntax check: travelExtractor.js, sourceDiscovery.js, canvas.js", () => {
  execFileSync(process.execPath, ["--check", path.join(__dirname, "travelExtractor.js")], { stdio: "pipe" });
  execFileSync(process.execPath, ["--check", path.join(__dirname, "sourceDiscovery.js")], { stdio: "pipe" });
  execFileSync(process.execPath, ["--check", path.resolve(__dirname, "..", "canvas.js")], { stdio: "pipe" });
});

const SAMPLE_TILES = [
  {
    tileId: "tile_mmt",
    title: "MakeMyTrip Flights BLR to GOI",
    url: "https://www.makemytrip.com/flight/search",
    text: [
      "IndiGo 6E-412 | Dec 15, 2026 | Depart BLR 9:45 PM -> Arrive GOX 11:00 PM | ₹4,450",
      "Air India AI-503 | Dec 15, 2026 | Depart BLR 1:15 PM -> Arrive GOI 2:30 PM | ₹5,200"
    ].join("\n")
  },
  {
    tileId: "tile_booking",
    title: "Sea Breeze Resort — Booking.com",
    url: "https://www.booking.com/hotel/in/sea-breeze.html",
    text: [
      "Sea Breeze Resort — Baga, North Goa",
      "Check-in time: from 2:00 PM",
      "Check-out time: until 11:00 AM",
      "Price: INR 14,200 total"
    ].join("\n")
  },
  {
    tileId: "tile_wiki",
    title: "Wikivoyage: Goa",
    url: "https://en.wikivoyage.org/wiki/Goa",
    text: [
      "Fort Aguada in Sinquerim, open 9:30 AM - 6:00 PM daily.",
      "Basilica of Bom Jesus in Old Goa, 9:00 AM - 6:30 PM, closed Mondays."
    ].join("\n")
  }
];

check("2. Extracts flights, hotels, and attractions with exact source provenance & no fabricated policies", () => {
  const ext = extractStructuredTravelItems(SAMPLE_TILES);
  assert(ext.flights.length === 2, `Expected 2 flights, got ${ext.flights.length}`);
  assert(ext.flights[0].airline === "IndiGo" && ext.flights[0].flightNumber === "6E-412", "Flight 1 mismatch");
  assert(ext.flights[0].arriveTime === "11:00 PM" && ext.flights[0].sourceId === "tile_mmt", "Flight 1 provenance/time mismatch");

  assert(ext.hotels.length === 1, `Expected 1 hotel, got ${ext.hotels.length}`);
  assert(ext.hotels[0].name === "Sea Breeze Resort", `Hotel name mismatch: ${ext.hotels[0].name}`);
  assert(ext.hotels[0].checkInTime === "2:00 PM" && ext.hotels[0].checkOutTime === "11:00 AM", "Hotel times mismatch");
  assert(ext.hotels[0].lateCheckInConfirmed === null, "Unstated late check-in MUST remain null/unverified!");

  assert(ext.attractions.length >= 1, "Expected attractions extracted");
  const fort = ext.attractions.find((a) => a.name.includes("Fort Aguada"));
  assert(fort && fort.visitingHours === "9:30 AM - 6:00 PM" && fort.sourceId === "tile_wiki", "Attraction extraction mismatch");
});

check("3. Natural-language flight shortlist, select, and replacement resolve to exact extracted tiles", () => {
  const ext = extractStructuredTravelItems(SAMPLE_TILES);

  const cmd1 = parseShortlistOrSelectionCommand("Shortlist the 11 PM IndiGo flight", ext);
  assert(cmd1 && cmd1.matched && cmd1.category === "flight" && cmd1.select === false, "Shortlist parse failed");
  assert(cmd1.option.flightNumber === "6E-412" && cmd1.option.sourceId === "tile_mmt", "Did not match tile IndiGo 6E-412");

  const cmd2 = parseShortlistOrSelectionCommand("Switch my flight to the 2:30 PM Air India flight", ext);
  assert(cmd2 && cmd2.matched && cmd2.select === true && cmd2.isReplacement === true, "Replacement parse failed");
  assert(cmd2.option.flightNumber === "AI-503" && cmd2.option.sourceId === "tile_mmt", "Did not match Air India AI-503");
});

check("4. Natural-language hotel selection and itinerary addition preserve provenance", () => {
  const ext = extractStructuredTravelItems(SAMPLE_TILES);

  const hCmd = parseShortlistOrSelectionCommand("Select Sea Breeze Resort", ext);
  assert(hCmd && hCmd.matched && hCmd.category === "hotel" && hCmd.select === true, "Hotel selection failed");
  assert(hCmd.option.name === "Sea Breeze Resort" && hCmd.option.sourceId === "tile_booking", "Hotel provenance mismatch");
  assert(hCmd.option.lateCheckInConfirmed === null, "Late check-in must remain unverified");

  const iCmd = parseShortlistOrSelectionCommand("Add Fort Aguada to my itinerary on Dec 16 at 10:00 AM", ext);
  assert(iCmd && iCmd.matched && iCmd.category === "itinerary", "Itinerary add failed");
  assert(iCmd.item.name.includes("Fort Aguada") && iCmd.item.plannedTime === "10:00 AM" && iCmd.item.sourceId === "tile_wiki", "Itinerary provenance mismatch");
});

check("5. Booking/payment commands are NEVER misclassified as selection", () => {
  const ext = extractStructuredTravelItems(SAMPLE_TILES);
  const payCmd = parseShortlistOrSelectionCommand("Select IndiGo and pay now at checkout", ext);
  assert(payCmd === null, "Payment command must be rejected by selection parser");
});

console.log(`\n=== Stage 4 Summary: ${passed}/${passed + failed} passed ===\n`);
if (failed > 0) process.exit(1);

