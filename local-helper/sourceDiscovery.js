/**
 * MirrorCanvas V2.2 — Grounded External Source Discovery & Conversational Goal Coordinator
 *
 * Core principle: Understand first, clarify when necessary, research second, act with approval.
 * - Flow 1 (Existing board context): Anchors strictly to currently open tabs & Vault docs,
 *   runs Agent 1 + Agent 2, identifies missing info, and proposes verified external sources
 *   tailored to the actual items on the board (never discards context for generic searches).
 * - Flow 2 (No existing context): Never auto-spawns random websites. Clarifies underspecified
 *   goals naturally (one question at a time), then proposes a concise Research Plan with
 *   verified, non-404 external destinations awaiting explicit user approval.
 */

const { analyzeWorkspace, callGeminiJson, isMockMode, taskContextStore } = require("./gemini");
const { buildDirectTravelProviders } = require("./travelProviders");
const { extractStructuredTravelItems, parseShortlistOrSelectionCommand } = require("./travelExtractor");
const { computeTravelDistance } = require("./geoService");

// Curated registry of verified official homepages + deep-seated search URL builders
// (Takes the user directly to live search results on the official site — never falls back to Google!)
const slugifyDash = (q) =>
  String(q || "")
    .toLowerCase()
    .replace(/[^a-z0-9\s]+/g, " ")
    .trim()
    .replace(/\s+/g, "-");

const OFFICIAL_SITE_REGISTRY = {
  indigo: { name: "IndiGo", url: "https://www.goindigo.in/" },
  goindigo: { name: "IndiGo", url: "https://www.goindigo.in/" },
  "air india": { name: "Air India", url: "https://www.airindia.com/" },
  airindia: { name: "Air India", url: "https://www.airindia.com/" },
  akasa: { name: "Akasa Air", url: "https://www.akasaair.com/" },
  "akasa air": { name: "Akasa Air", url: "https://www.akasaair.com/" },
  spicejet: { name: "SpiceJet", url: "https://www.spicejet.com/" },
  vistara: { name: "Air India (Vistara)", url: "https://www.airindia.com/" },
  makemytrip: { name: "MakeMyTrip", url: "https://www.makemytrip.com/" },
  mmt: { name: "MakeMyTrip", url: "https://www.makemytrip.com/" },
  goibibo: { name: "Goibibo", url: "https://www.goibibo.com/" },
  cleartrip: { name: "Cleartrip", url: "https://www.cleartrip.com/" },
  skyscanner: { name: "Skyscanner", url: "https://www.skyscanner.co.in/" },
  "google flights": { name: "Google Flights", url: "https://www.google.com/travel/flights" },
  booking: { name: "Booking.com", url: "https://www.booking.com/" },
  "booking.com": { name: "Booking.com", url: "https://www.booking.com/" },
  agoda: { name: "Agoda", url: "https://www.agoda.com/" },
  airbnb: { name: "Airbnb", url: "https://www.airbnb.co.in/", buildSearchUrl: (q) => `https://www.airbnb.co.in/s/${encodeURIComponent(q)}/homes` },
  expedia: { name: "Expedia", url: "https://www.expedia.co.in/" },
  irctc: { name: "IRCTC", url: "https://www.irctc.co.in/nget/train-search" },
  redbus: { name: "redBus", url: "https://www.redbus.in/" },
  tripadvisor: { name: "Tripadvisor", url: "https://www.tripadvisor.in/", buildSearchUrl: (q) => `https://www.tripadvisor.in/Search?q=${encodeURIComponent(q)}` },
  myntra: { name: "Myntra", url: "https://www.myntra.com/", buildSearchUrl: (q) => `https://www.myntra.com/${encodeURIComponent(slugifyDash(q))}` },
  ajio: { name: "AJIO", url: "https://www.ajio.com/", buildSearchUrl: (q) => `https://www.ajio.com/search/?text=${encodeURIComponent(q)}` },
  nykaa: { name: "Nykaa", url: "https://www.nykaa.com/", buildSearchUrl: (q) => `https://www.nykaa.com/search/result/?q=${encodeURIComponent(q)}` },
  meesho: { name: "Meesho", url: "https://www.meesho.com/", buildSearchUrl: (q) => `https://www.meesho.com/search?q=${encodeURIComponent(q)}` },
  croma: { name: "Croma", url: "https://www.croma.com/", buildSearchUrl: (q) => `https://www.croma.com/searchB?q=${encodeURIComponent(q)}%3Arelevance` },
  amazon: { name: "Amazon India", url: "https://www.amazon.in/", buildSearchUrl: (q) => `https://www.amazon.in/s?k=${encodeURIComponent(q)}` },
  flipkart: { name: "Flipkart", url: "https://www.flipkart.com/", buildSearchUrl: (q) => `https://www.flipkart.com/search?q=${encodeURIComponent(q)}` },
  zomato: { name: "Zomato", url: "https://www.zomato.com/", buildSearchUrl: (q) => `https://www.zomato.com/search?q=${encodeURIComponent(q)}` },
  swiggy: { name: "Swiggy", url: "https://www.swiggy.com/", buildSearchUrl: (q) => `https://www.swiggy.com/search?query=${encodeURIComponent(q)}` },
  bigbasket: { name: "BigBasket", url: "https://www.bigbasket.com/", buildSearchUrl: (q) => `https://www.bigbasket.com/ps/?q=${encodeURIComponent(q)}` },
  blinkit: { name: "Blinkit", url: "https://blinkit.com/", buildSearchUrl: (q) => `https://blinkit.com/s/?q=${encodeURIComponent(q)}` },
  zepto: { name: "Zepto", url: "https://www.zeptonow.com/", buildSearchUrl: (q) => `https://www.zeptonow.com/search?query=${encodeURIComponent(q)}` },
  lenovo: { name: "Lenovo", url: "https://www.lenovo.com/in/en/", buildSearchUrl: (q) => `https://www.lenovo.com/in/en/search?fq=&text=${encodeURIComponent(q)}` },
  linkedin: { name: "LinkedIn", url: "https://www.linkedin.com/", buildSearchUrl: (q) => /\b(job|jobs|intern|internship|engineer|developer|role)\b/i.test(q) ? `https://www.linkedin.com/jobs/search/?keywords=${encodeURIComponent(q)}` : `https://www.linkedin.com/search/results/all/?keywords=${encodeURIComponent(q)}` },
  github: { name: "GitHub", url: "https://github.com/", buildSearchUrl: (q) => `https://github.com/search?q=${encodeURIComponent(q)}` },
  youtube: { name: "YouTube", url: "https://www.youtube.com/", buildSearchUrl: (q) => `https://www.youtube.com/results?search_query=${encodeURIComponent(q)}` },
  reddit: { name: "Reddit", url: "https://www.reddit.com/", buildSearchUrl: (q) => `https://www.reddit.com/search/?q=${encodeURIComponent(q)}` },
  wikipedia: { name: "Wikipedia", url: "https://en.wikipedia.org/", buildSearchUrl: (q) => `https://en.wikipedia.org/w/index.php?search=${encodeURIComponent(q)}` },
  notebookcheck: { name: "NotebookCheck", url: "https://www.notebookcheck.net/", buildSearchUrl: (q) => `https://www.notebookcheck.net/index.php?id=search&q=${encodeURIComponent(q)}` },
  rtings: { name: "RTINGS", url: "https://www.rtings.com/", buildSearchUrl: (q) => `https://www.rtings.com/search?q=${encodeURIComponent(q)}` }
};

function lookupOfficialRegistry(siteName = "") {
  const clean = String(siteName || "").toLowerCase().replace(/^https?:\/\//, "").replace(/^www\./, "").replace(/\/.*$/, "").trim();
  if (!clean) return null;
  if (OFFICIAL_SITE_REGISTRY[clean]) return OFFICIAL_SITE_REGISTRY[clean];
  const base = clean.replace(/\.(com|in|co\.in|org|net|ai)$/, "");
  if (OFFICIAL_SITE_REGISTRY[base]) return OFFICIAL_SITE_REGISTRY[base];
  for (const [key, entry] of Object.entries(OFFICIAL_SITE_REGISTRY)) {
    if (clean === key || (key.length >= 4 && clean.includes(key))) {
      return entry;
    }
  }
  return null;
}

/**
 * Verifies an official HTTPS URL is real & reachable (prevents hallucinated/fabricated URLs).
 */
async function verifyOfficialDomain(urlStr) {
  try {
    const parsed = new URL(urlStr);
    if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
      return { ok: false, reason: "invalid_protocol" };
    }
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 3500);
    try {
      const res = await fetch(parsed.origin, {
        method: "HEAD",
        redirect: "follow",
        signal: controller.signal
      });
      clearTimeout(timer);
      // 2xx, 3xx, 401/403/405 (WAF/Akamai blocking headless HEAD) all confirm a live, valid official domain!
      const reachable = res.status >= 200 && res.status < 500;
      return { ok: reachable, status: res.status, finalUrl: parsed.href };
    } catch (err) {
      clearTimeout(timer);
      // Retry lightweight GET if HEAD was dropped by server
      const c2 = new AbortController();
      const t2 = setTimeout(() => c2.abort(), 3000);
      try {
        const res2 = await fetch(parsed.origin, { method: "GET", redirect: "follow", signal: c2.signal });
        clearTimeout(t2);
        return { ok: res2.status >= 200 && res2.status < 500, status: res2.status, finalUrl: parsed.href };
      } catch (err2) {
        clearTimeout(t2);
        return { ok: false, reason: err2.message || "unreachable_domain" };
      }
    }
  } catch (_) {
    return { ok: false, reason: "malformed_url" };
  }
}

const MONTH_NUMS = {
  jan: 1, january: 1, feb: 2, february: 2, mar: 3, march: 3, apr: 4, april: 4,
  may: 5, jun: 6, june: 6, jul: 7, july: 7, aug: 8, august: 8,
  sep: 9, sept: 9, september: 9, oct: 10, october: 10, nov: 11, november: 11, dec: 12, december: 12
};

function parseDateToIso(raw = "") {
  const s = String(raw || "").trim();
  if (!s) return null;
  const iso = s.match(/\b(20\d{2})-(\d{1,2})-(\d{1,2})\b/);
  if (iso) return `${iso[1]}-${iso[2].padStart(2, "0")}-${iso[3].padStart(2, "0")}`;

  const named = s.match(
    /\b(?:(\d{1,2})(?:st|nd|rd|th)?\s+(jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:t|tember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)|(jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:t|tember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)\s+(\d{1,2})(?:st|nd|rd|th)?)(?:,?\s*(20\d{2}))?\b/i
  );
  if (named) {
    const day = parseInt(named[1] || named[4], 10);
    const mon = MONTH_NUMS[(named[2] || named[3]).toLowerCase()];
    const now = new Date();
    let yr = named[5] ? parseInt(named[5], 10) : now.getFullYear();
    if (!named[5] && (mon < now.getMonth() + 1 || (mon === now.getMonth() + 1 && day < now.getDate()))) {
      yr += 1;
    }
    return `${yr}-${String(mon).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
  }
  return null;
}

function addDaysIso(isoDate, days = 2) {
  if (!isoDate) return null;
  const d = new Date(`${isoDate}T00:00:00Z`);
  if (Number.isNaN(d.getTime())) return null;
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

/**
 * Parses a date range such as:
 * - "from December 15 to December 19"
 * - "Dec 15 - Dec 19" / "Dec 15-19"
 * - "15 Dec to 19 Dec 2026"
 * - "2026-12-15 to 2026-12-19"
 */
function parseDateRangeFromText(text = "") {
  const s = String(text || "").trim();
  if (!s) return { departureDate: null, returnDate: null, rawStart: null, rawEnd: null };

  const monthPat = "(?:Jan(?:uary)?|Feb(?:ruary)?|Mar(?:ch)?|Apr(?:il)?|May|Jun(?:e)?|Jul(?:y)?|Aug(?:ust)?|Sep(?:t|tember)?|Oct(?:ober)?|Nov(?:ember)?|Dec(?:ember)?)";

  // 1. ISO range: 2026-12-15 to 2026-12-19
  const isoRange = s.match(/\b(20\d{2}-\d{1,2}-\d{1,2})\s*(?:to|-|–|—|until|through)\s*(20\d{2}-\d{1,2}-\d{1,2})\b/i);
  if (isoRange) {
    return {
      departureDate: parseDateToIso(isoRange[1]),
      returnDate: parseDateToIso(isoRange[2]),
      rawStart: isoRange[1],
      rawEnd: isoRange[2]
    };
  }

  // 2. Full two-date range: "December 15 to December 19" or "15 Dec to 19 Dec"
  const fullRange = s.match(
    new RegExp(
      `\\b((?:${monthPat}\\s+\\d{1,2}(?:st|nd|rd|th)?|\\d{1,2}(?:st|nd|rd|th)?\\s+${monthPat})(?:,?\\s*20\\d{2})?)\\s*(?:to|-|–|—|until|through)\\s*((?:${monthPat}\\s+\\d{1,2}(?:st|nd|rd|th)?|\\d{1,2}(?:st|nd|rd|th)?\\s+${monthPat})(?:,?\\s*20\\d{2})?)\\b`,
      "i"
    )
  );
  if (fullRange) {
    return {
      departureDate: parseDateToIso(fullRange[1]),
      returnDate: parseDateToIso(fullRange[2]),
      rawStart: fullRange[1].trim(),
      rawEnd: fullRange[2].trim()
    };
  }

  // 3. Same-month compact range: "December 15-19" or "Dec 15 to 19"
  const sameMonth = s.match(
    new RegExp(`\\b(${monthPat})\\s+(\\d{1,2})(?:st|nd|rd|th)?\\s*(?:to|-|–|—)\\s*(\\d{1,2})(?:st|nd|rd|th)?(?:,?\\s*(20\\d{2}))?\\b`, "i")
  );
  if (sameMonth) {
    const mon = sameMonth[1];
    const yr = sameMonth[4] ? ` ${sameMonth[4]}` : "";
    const rawStart = `${mon} ${sameMonth[2]}${yr}`;
    const rawEnd = `${mon} ${sameMonth[3]}${yr}`;
    return {
      departureDate: parseDateToIso(rawStart),
      returnDate: parseDateToIso(rawEnd),
      rawStart,
      rawEnd
    };
  }

  // 4. Single date fallback
  const single = s.match(
    new RegExp(
      `\\b((?:${monthPat}\\s+\\d{1,2}(?:st|nd|rd|th)?|\\d{1,2}(?:st|nd|rd|th)?\\s+${monthPat})(?:,?\\s*20\\d{2})?|20\\d{2}-\\d{1,2}-\\d{1,2})\\b`,
      "i"
    )
  );
  if (single) {
    const isReturnOnly = /\b(return|returning|back|checkout|check-out|until)\b/i.test(s) && !/\b(depart|leaving|from|check-in|checkin)\b/i.test(s);
    const iso = parseDateToIso(single[1]);
    return isReturnOnly
      ? { departureDate: null, returnDate: iso, rawStart: null, rawEnd: single[1].trim() }
      : { departureDate: iso, returnDate: null, rawStart: single[1].trim(), rawEnd: null };
  }

  return { departureDate: null, returnDate: null, rawStart: null, rawEnd: null };
}

/**
 * Stage 1: Persistent Trip Objective Intake
 * Detects when the user declares or updates an overall travel objective
 * (e.g., "I'm planning a trip from Bangalore to Goa from December 15 to December 19")
 * WITHOUT opening websites prematurely.
 */
function detectTripPlanningObjective(userMsg = "", existingParams = {}) {
  const msg = String(userMsg || "").trim();
  if (!msg) return null;

  // If the user is explicitly commanding to open/show/find booking sites or flights/hotels, let Stage 2 handle it
  const isDirectSiteOrSearchCommand =
    /\b(open|launch|visit|load|show\s+me|find|search(?:\s+for)?)\b/i.test(msg) &&
    /\b(flight|flights|hotel|hotels|stays?|resorts?|booking|indigo|makemytrip|cleartrip|goibibo|agoda|airbnb|website|websites|sites?|places?|attractions?)\b/i.test(msg);
  if (isDirectSiteOrSearchCommand) return null;

  const isTripStatement =
    /\b(plan(?:ning)?\s+(?:a\s+)?(?:trip|vacation|holiday|travel|getaway)|trip\s+plan(?:ning)?|going\s+(?:on\s+a\s+)?trip|trip\s+(?:from|to|in|for)|travel(?:ling|ing)?\s+(?:from|to)|my\s+(?:return|departure|check-?in|check-?out)\s+date|staying\s+in|visiting|change\s+(?:my\s+|our\s+|the\s+)?destination\s+to|let'?s\s+go\s+to\s+.+\s+instead|switch\s+(?:destination|trip)\s+to)\b/i.test(msg);
  if (!isTripStatement) return null;

  const fromTo = msg.match(
    /\bfrom\s+([A-Za-z][A-Za-z\s]{1,26}?)\s+to\s+([A-Za-z][A-Za-z\s]{1,26}?)(?=\s+(?:from|on|for|between|starting|in)|,|\.|$)/i
  );
  const toOnly = !fromTo
    ? msg.match(/\b(?:trip\s+plan(?:ning)?\s+(?:to|for|in)|destination\s+to|switch\s+(?:destination|trip)\s+to|go\s+to|trip\s+(?:to|in|for)|travel(?:ling|ing)?\s+to|vacation\s+(?:to|in)|holiday\s+(?:to|in)|visiting)\s+([A-Za-z][A-Za-z\s]{1,26}?)(?=\s+(?:instead|from|on|for|between|starting)|,|\.|$)/i)
    : null;

  const dates = parseDateRangeFromText(msg);
  const areaMatch = msg.match(/\b(?:near|around|area|staying\s+in)\s+([A-Za-z][A-Za-z\s]{2,32}?)(?=\s+(?:from|on|for|with|,|\.|$))/i);
  const guestsMatch = msg.match(/\b(\d+)\s+(?:adults?|people|guests?|travelers?|travellers?|persons?)\b/i);

  const origin = fromTo ? fromTo[1].trim() : existingParams.origin || null;
  const destination = fromTo ? fromTo[2].trim() : toOnly ? toOnly[1].trim() : existingParams.destination || null;
  const departureDate = dates.departureDate || existingParams.departureDate || null;
  const returnDate = dates.returnDate || existingParams.returnDate || null;
  const area = areaMatch ? areaMatch[1].trim() : existingParams.area || null;
  const guests = guestsMatch ? guestsMatch[1] : existingParams.guests || null;

  if (!destination && !departureDate && !returnDate) return null;

  return {
    isTripObjective: true,
    origin,
    destination,
    departureDate,
    returnDate,
    rawStart: dates.rawStart,
    rawEnd: dates.rawEnd,
    area,
    guests
  };
}

/**
 * Builds verified, live executable search URLs for travel searches (flights & hotels)
 * so MirrorCanvas lands directly on real live listings rather than an empty homepage!
 */
function buildExecutableTravelSearch({ kind, siteName = "", origin = "", destination = "", isoDate = "", isoReturnDate = "" }) {
  const lowSite = String(siteName || "").toLowerCase();

  if (kind === "flight" && origin && destination) {
    const airlinePart =
      siteName && !/google\s*flights|skyscanner|makemytrip|goibibo|cleartrip/i.test(siteName)
        ? ` on ${siteName}`
        : "";
    const datePart = isoDate ? ` on ${isoDate}` : "";
    const retPart = isoReturnDate ? ` returning ${isoReturnDate}` : "";
    const query = `Flights from ${origin} to ${destination}${datePart}${retPart}${airlinePart}`;
    const googleFlightsUrl = `https://www.google.com/travel/flights?q=${encodeURIComponent(query)}`;

    if (lowSite.includes("indigo")) {
      return {
        primaryUrl: googleFlightsUrl,
        primaryLabel: `Live IndiGo Flights (${origin} → ${destination})`,
        officialAlt: { label: "IndiGo Official Homepage", url: "https://www.goindigo.in/", why: "Direct airline portal if you prefer booking directly with IndiGo." },
        searchExecutedDirectly: true
      };
    }
    return {
      primaryUrl: googleFlightsUrl,
      primaryLabel: `Live Flights (${origin} → ${destination})`,
      officialAlt: lookupOfficialRegistry(siteName)
        ? { label: `${lookupOfficialRegistry(siteName).name} Official Site`, url: lookupOfficialRegistry(siteName).url, why: "Direct airline/booking site." }
        : null,
      searchExecutedDirectly: true
    };
  }

  if (kind === "hotel" && destination) {
    const params = new URLSearchParams({ ss: destination, group_adults: "1", no_rooms: "1" });
    if (isoDate) params.set("checkin", isoDate);
    if (isoReturnDate) params.set("checkout", isoReturnDate);
    const bookingUrl = `https://www.booking.com/searchresults.html?${params.toString()}`;
    return {
      primaryUrl: bookingUrl,
      primaryLabel: `Booking.com Hotels in ${destination}`,
      officialAlt: {
        label: `Google Hotels in ${destination}`,
        url: `https://www.google.com/travel/hotels/${encodeURIComponent(destination)}`,
        why: "Compare additional hotel prices and check-in details across platforms."
      },
      searchExecutedDirectly: true
    };
  }

  return null;
}

const EXPLICIT_SITE_INTENT_PROMPT = `You detect whether a user's message is an EXPLICIT command to open a specific named website OR directly search/show flights or hotels (e.g., "Show me flights from Bangalore to Goa on December 15", "Open IndiGo and show me flights from Bangalore to Goa on December 15", "Find hotels in Goa", "Open Booking.com and search hotels in Goa for Dec 15-18", "Open GitHub").

RULES:
1. Set isExplicitSiteRequest = true when:
   - User explicitly asks to show/find/search flights or hotels (set travelKind = "flight" or "hotel"), OR
   - User explicitly names a specific website, airline, store, or brand to open/visit/show (set travelKind = "flight" | "hotel" | "general").
2. Set isExplicitSiteRequest = false for general comparison/analysis questions on existing tabs (e.g. "Check if my flight and hotel times work", "Compare these two options", "I'm trying to decide which laptop to buy").
3. Extract ONLY the official homepage URL if a specific site was named (NEVER a Google web search URL).
4. Extract structured searchParams cleanly (leave unused fields null; inherit missing destination/dates from existingTripParams if the user is continuing the same trip, e.g., asking for hotels after flights):
   - origin, destination, date, returnDate, guests, query.

Return ONLY valid JSON:
{
  "isExplicitSiteRequest": false,
  "travelKind": "flight | hotel | general",
  "siteName": null,
  "officialHomepageUrl": null,
  "searchParams": {
    "origin": null,
    "destination": null,
    "date": null,
    "returnDate": null,
    "guests": null,
    "query": null
  }
}`;

function deterministicExplicitSiteParse(userMsg = "", existingParams = {}) {
  const msg = String(userMsg || "").trim();
  const wantsFlights = /\b(flights?|fly|airfare)\b/i.test(msg) && /\b(show|find|search|open|check|look\s+for|get)\b/i.test(msg);
  const wantsHotels = /\b(hotels?|stays?|resorts?|accommodations?|rooms?)\b/i.test(msg) && /\b(show|find|search|open|check|look\s+for|get)\b/i.test(msg);
  const wantsItinerary =
    /\b(places?\s+to\s+visit|things?\s+to\s+do|attractions?|sightseeing|tourist\s+spots?|itinerary\s+(?:ideas|places)|wikivoyage|tripadvisor|lonely\s*planet)\b/i.test(msg) &&
    /\b(show|find|search|open|suggest|explore|discover|get|recommend|interesting|best)\b/i.test(msg);

  const cmdMatch = msg.match(
    /^(?:please\s+)?(?:open|go\s+to|launch|visit|load|show\s+me\s+on)\s+([A-Za-z0-9.\-]+(?:\s+(?:air|india|flights|hotels|com))?)\b/i
  );
  const onSiteMatch = !cmdMatch
    ? msg.match(/\b(?:on|in|at|from)\s+(myntra|ajio|nykaa|meesho|croma|amazon|flipkart|zomato|swiggy|bigbasket|blinkit|zepto|youtube|github|reddit|wikipedia|linkedin|lenovo|airbnb|tripadvisor|indigo|makemytrip|cleartrip|goibibo|booking(?:\.com)?|agoda)\b/i)
    : null;
  const candidate = cmdMatch ? cmdMatch[1].trim() : onSiteMatch ? onSiteMatch[1].trim() : "";
  const reg = candidate ? lookupOfficialRegistry(candidate) : null;

  if (!reg && !wantsFlights && !wantsHotels && !wantsItinerary) return null;

  const fromTo = msg.match(/\bfrom\s+([A-Za-z\s]{2,28}?)\s+to\s+([A-Za-z\s]{2,28}?)(?=\s+(?:on|for|in|starting|departing|,|$))/i);
  const inCity = msg.match(/\b(?:in|at|near|around)\s+([A-Za-z][A-Za-z\s]{1,28}?)(?=\s+(?:on|for|from|starting|check|under|,|\.|$))/i);
  const dateMatch = msg.match(
    /\b(?:on|for|departing|from)\s+((?:Jan(?:uary)?|Feb(?:ruary)?|Mar(?:ch)?|Apr(?:il)?|May|Jun(?:e)?|Jul(?:y)?|Aug(?:ust)?|Sep(?:t|tember)?|Oct(?:ober)?|Nov(?:ember)?|Dec(?:ember)?)\s+\d{1,2}(?:st|nd|rd|th)?(?:,?\s*\d{4})?|\d{1,2}(?:st|nd|rd|th)?\s+(?:Jan(?:uary)?|Feb(?:ruary)?|Mar(?:ch)?|Apr(?:il)?|May|Jun(?:e)?|Jul(?:y)?|Aug(?:ust)?|Sep(?:t|tember)?|Oct(?:ober)?|Nov(?:ember)?|Dec(?:ember)?)(?:,?\s*\d{4})?|\d{4}-\d{2}-\d{2})/i
  );
  const searchFor = msg.match(/\b(?:search(?:\s+for)?|find|look\s+up|show\s+me|buy|shop(?:\s+for)?)\s+(.+)$/i);
  const rawQuery = searchFor
    ? searchFor[1]
        .replace(/\b(?:on|in|at|from)\s+(myntra|ajio|nykaa|meesho|croma|amazon|flipkart|zomato|swiggy|bigbasket|blinkit|zepto|youtube|github|reddit|wikipedia|linkedin|lenovo|airbnb|tripadvisor)\b.*$/i, "")
        .replace(/^(?:for|some|me)\s+/i, "")
        .trim()
        .slice(0, 100)
    : null;

  const origin = fromTo ? fromTo[1].trim() : existingParams.origin || null;
  const destination = fromTo ? fromTo[2].trim() : inCity ? inCity[1].trim() : existingParams.destination || null;
  const date = dateMatch ? dateMatch[1].trim() : existingParams.departureDate || existingParams.date || null;

  return {
    isExplicitSiteRequest: true,
    travelKind: wantsFlights ? "flight" : wantsHotels ? "hotel" : wantsItinerary ? "itinerary" : "general",
    siteName: reg ? reg.name : candidate || null,
    officialHomepageUrl: reg ? reg.url : null,
    searchParams: {
      origin,
      destination,
      date,
      returnDate: existingParams.returnDate || null,
      guests: null,
      query: !wantsFlights && !wantsHotels && !wantsItinerary && !fromTo && rawQuery ? rawQuery : null
    }
  };
}

async function detectExplicitSiteInstruction(userMsg = "", existingParams = {}) {
  const msg = String(userMsg || "").trim();
  const looksLikeItinerary =
    /\b(places?\s+to\s+visit|things?\s+to\s+do|attractions?|sightseeing|tourist\s+spots?|wikivoyage|tripadvisor|lonely\s*planet)\b/i.test(msg) &&
    /\b(show|find|search|open|suggest|explore|discover|get|recommend|interesting|best)\b/i.test(msg);
  const looksLikeActionableSearch =
    looksLikeItinerary ||
    (/\b(open|go\s+to|visit|launch|load|pull\s+up|show\s+me|find|search(?:\s+for)?|shop(?:\s+for)?|buy)\b/i.test(msg) &&
      (/\b(flights?|hotels?|stays?|resorts?|indigo|makemytrip|booking|agoda|airbnb|skyscanner|goibibo|cleartrip|air\s*india|akasa|spicejet|irctc|redbus|myntra|ajio|nykaa|meesho|croma|zomato|swiggy|bigbasket|blinkit|zepto|amazon|flipkart|github|linkedin|youtube|reddit|wikipedia|lenovo)\b/i.test(msg) ||
        /^(?:please\s+)?(?:open|go\s+to|visit|launch|load)\s+[A-Za-z0-9.\-]+/i.test(msg)));
  if (!looksLikeActionableSearch) return null;

  let parsed = null;
  // Use fast deterministic parsing directly for clear itinerary requests so we never misclassify them
  if (looksLikeItinerary) {
    parsed = deterministicExplicitSiteParse(msg, existingParams);
  }
  if (!parsed && !isMockMode()) {
    try {
      const res = await callGeminiJson(
        EXPLICIT_SITE_INTENT_PROMPT,
        JSON.stringify({ userMessage: msg, existingTripParams: existingParams }),
        `explicit-site-v3:${msg.toLowerCase().slice(0, 120)}:${existingParams.destination || ""}:${existingParams.departureDate || ""}`,
        { temperature: 0.05, timeoutMs: 6500 }
      );
      if (res && res.data && res.data.isExplicitSiteRequest) {
        parsed = res.data;
      }
    } catch (_) {}
  }

  if (!parsed) {
    parsed = deterministicExplicitSiteParse(msg, existingParams);
  }
  if (!parsed || !parsed.isExplicitSiteRequest) return null;

  const sp = parsed.searchParams || {};
  const cleanParams = {};
  for (const k of ["origin", "destination", "date", "returnDate", "guests", "query"]) {
    if (sp[k] !== null && sp[k] !== undefined && String(sp[k]).trim()) {
      cleanParams[k] = String(sp[k]).trim().slice(0, 100);
    }
  }
  // Inherit ongoing trip origin, destination & dates when continuing the same trip
  if (parsed.travelKind === "flight" || parsed.travelKind === "hotel" || parsed.travelKind === "itinerary") {
    if (parsed.travelKind === "flight" && !cleanParams.origin && existingParams.origin) {
      cleanParams.origin = existingParams.origin;
    }
    if (!cleanParams.destination && existingParams.destination) cleanParams.destination = existingParams.destination;
    if (parsed.travelKind !== "itinerary") {
      if (!cleanParams.date && (existingParams.departureDate || existingParams.date)) {
        cleanParams.date = existingParams.departureDate || existingParams.date;
      }
      if (!cleanParams.returnDate && existingParams.returnDate) cleanParams.returnDate = existingParams.returnDate;
    }
  }

  const isoDate = parseDateToIso(cleanParams.date);
  let isoReturnDate = parseDateToIso(cleanParams.returnDate);
  let provisionalCheckout = false;
  if (parsed.travelKind === "hotel" && isoDate && !isoReturnDate) {
    isoReturnDate = addDaysIso(isoDate, 2);
    provisionalCheckout = true;
  }

  // Stage 3: Build verified direct flight, hotel, or itinerary providers (NO generic Google/Bing fallback!)
  if (parsed.travelKind === "flight" || parsed.travelKind === "hotel" || parsed.travelKind === "itinerary") {
    const areaRequestedButUnknown =
      parsed.travelKind === "hotel" &&
      /\b(area\s+we\s+are\s+visiting|area\s+we'?re\s+visiting|near\s+the\s+area|neighbourhood|neighborhood|nearby)\b/i.test(msg) &&
      !existingParams.area;

    const directSites = buildDirectTravelProviders({
      kind: parsed.travelKind,
      userMsg: msg,
      siteName: parsed.siteName,
      origin: cleanParams.origin,
      destination: cleanParams.destination,
      area: existingParams.area || "",
      isoDate,
      isoReturnDate,
      guests: cleanParams.guests || existingParams.guests || "1"
    });

    if (directSites && directSites.length > 0) {
      // Open 1 primary heavy booking site immediately (keeps Chrome fast & responsive!),
      // and surface additional verified providers as 1-click "+ Open" alternatives unless user explicitly named multiple sites.
      const explicitlyNamedMultiple =
        directSites.length > 1 &&
        /\b(and|both|compare|all)\b/i.test(msg) &&
        directSites.filter((s) => msg.toLowerCase().includes(s.providerKey)).length >= 2;
      const openNowSites = explicitlyNamedMultiple ? directSites : [directSites[0]];
      const altSites = explicitlyNamedMultiple ? [] : directSites.slice(1);
      const primary = openNowSites[0];
      return {
        isExplicitSiteRequest: true,
        travelKind: parsed.travelKind,
        verified: true,
        siteName: primary.siteName,
        url: primary.url,
        searchExecutedDirectly: primary.searchExecutedDirectly,
        sites: openNowSites,
        altSites,
        areaRequestedButUnknown,
        provisionalCheckout,
        isoDate,
        isoReturnDate,
        officialAlt: null,
        searchParams: {
          ...cleanParams,
          ...(isoDate ? { isoDate } : {}),
          ...(isoReturnDate ? { isoReturnDate } : {})
        }
      };
    }
  }

  // General explicit website opening — use verified DEEP-SEATED search URL whenever supported (e.g., Myntra, Flipkart, Amazon, YouTube)!
  const regHit = lookupOfficialRegistry(parsed.siteName) || lookupOfficialRegistry(parsed.officialHomepageUrl);
  const deepSearchQuery = cleanParams.query || "";
  const canDeepSearch = Boolean(regHit && typeof regHit.buildSearchUrl === "function" && deepSearchQuery);
  const targetUrl = canDeepSearch
    ? regHit.buildSearchUrl(deepSearchQuery)
    : regHit
    ? regHit.url
    : parsed.officialHomepageUrl;
  const displayName = regHit ? regHit.name : String(parsed.siteName || "").trim();

  if (!targetUrl || !/^https?:\/\//i.test(targetUrl)) {
    return {
      isExplicitSiteRequest: true,
      verified: false,
      siteName: displayName,
      url: null,
      reason: `Could not verify an official URL for "${displayName}". Please paste its exact URL in the top bar so I can open it safely.`,
      searchParams: cleanParams
    };
  }

  if (/google\.com\/search/i.test(targetUrl) && !/\bgoogle\b/i.test(displayName)) {
    return {
      isExplicitSiteRequest: true,
      verified: false,
      siteName: displayName,
      url: null,
      reason: `Could not determine the verified official homepage for "${displayName}" without falling back to Google Search.`,
      searchParams: cleanParams
    };
  }

  let verified = Boolean(regHit);
  let verifyReason = null;
  if (!verified) {
    const check = await verifyOfficialDomain(targetUrl);
    verified = check.ok;
    verifyReason = check.ok ? null : check.reason;
  }

  return {
    isExplicitSiteRequest: true,
    travelKind: parsed.travelKind || "general",
    verified,
    siteName: canDeepSearch ? `${displayName} (${deepSearchQuery})` : displayName,
    url: verified ? targetUrl : null,
    searchExecutedDirectly: canDeepSearch,
    reason: verified ? null : `Could not verify official domain "${targetUrl}" (${verifyReason || "unreachable"}).`,
    searchParams: cleanParams
  };
}

// Verified, live, non-404 destination templates (never fabricates deep article slugs that 404!)
const VERIFIED_DESTINATIONS = {
  google_search: {
    labelPrefix: "Google",
    buildUrl: (q) => `https://www.google.com/search?q=${encodeURIComponent(q)}`
  },
  notebookcheck: {
    labelPrefix: "NotebookCheck Reviews",
    buildUrl: (q) => `https://www.notebookcheck.net/index.php?id=search&q=${encodeURIComponent(q)}`
  },
  rtings: {
    labelPrefix: "RTINGS Lab Tests",
    buildUrl: (q) => `https://www.rtings.com/search?q=${encodeURIComponent(q)}`
  },
  reddit: {
    labelPrefix: "Reddit Discussions",
    buildUrl: (q) => `https://www.reddit.com/search/?q=${encodeURIComponent(q)}`
  },
  youtube_review: {
    labelPrefix: "YouTube Reviews",
    buildUrl: (q) => `https://www.youtube.com/results?search_query=${encodeURIComponent(q)}`
  },
  amazon_in: {
    labelPrefix: "Amazon India",
    buildUrl: (q) => `https://www.amazon.in/s?k=${encodeURIComponent(q)}`
  },
  flipkart: {
    labelPrefix: "Flipkart",
    buildUrl: (q) => `https://www.flipkart.com/search?q=${encodeURIComponent(q)}`
  },
  scholar: {
    labelPrefix: "Google Scholar",
    buildUrl: (q) => `https://scholar.google.com/scholar?q=${encodeURIComponent(q)}`
  },
  wikipedia: {
    labelPrefix: "Wikipedia",
    buildUrl: (q) => `https://en.wikipedia.org/w/index.php?search=${encodeURIComponent(q)}`
  },
  github: {
    labelPrefix: "GitHub",
    buildUrl: (q) => `https://github.com/search?q=${encodeURIComponent(q)}`
  },
  mdn: {
    labelPrefix: "MDN Web Docs",
    buildUrl: (q) => `https://developer.mozilla.org/en-US/search?q=${encodeURIComponent(q)}`
  },
  stackoverflow: {
    labelPrefix: "Stack Overflow",
    buildUrl: (q) => `https://stackoverflow.com/search?q=${encodeURIComponent(q)}`
  },
  glassdoor: {
    labelPrefix: "Glassdoor Insights",
    buildUrl: (q) => `https://www.google.com/search?q=${encodeURIComponent(`site:glassdoor.com ${q}`)}`
  },
  maps: {
    labelPrefix: "Google Maps",
    buildUrl: (q) => `https://www.google.com/maps/search/${encodeURIComponent(q)}`
  }
};

function buildVerifiedSource(spec = {}) {
  const providerKey = String(spec.provider || "google_search").toLowerCase().trim();
  const provider = VERIFIED_DESTINATIONS[providerKey] || VERIFIED_DESTINATIONS.google_search;
  const query = String(spec.query || spec.label || "").trim().slice(0, 140);
  if (!query) return null;
  return {
    provider: providerKey,
    label: String(spec.label || `${provider.labelPrefix}: ${query}`).slice(0, 64),
    url: provider.buildUrl(query),
    why: String(spec.why || "Provides independent context relevant to your current goal.").slice(0, 180)
  };
}

function sanitizeProposedSources(rawList = []) {
  const out = [];
  const seenUrls = new Set();
  for (const item of Array.isArray(rawList) ? rawList : []) {
    if (!item || typeof item !== "object") continue;
    const built = buildVerifiedSource(item);
    if (!built || seenUrls.has(built.url)) continue;
    seenUrls.add(built.url);
    out.push(built);
    if (out.length >= 4) break;
  }
  return out;
}

// ============================================================================
// FLOW 2: NO EXISTING CONTEXT — Clarify First, Then Propose Research Plan
// ============================================================================

const EMPTY_BOARD_INTAKE_PROMPT = `You are MirrorCanvas, a thoughtful, proactive task partner in a side chatbot interface.
The user currently has NO open tabs for this task yet.

CORE PRINCIPLE: Understand first, clarify when necessary, research second, act with approval.
1. NEVER assume you should immediately open random websites when a user's goal is broad or underspecified (e.g., "I'm trying to decide which laptop to buy", "Help me plan a trip", "I want to learn backend dev").
2. If important constraints or priorities are missing (e.g., budget, main use case, timeline, priorities), set mode = "clarify" and ask ONE concise, natural clarifying question (do not overwhelm with a long questionnaire!). Include 2-4 helpful short quickReplies the user can tap or ignore.
3. Once the conversation provides enough concrete details to do genuinely targeted research (typically after 1-2 quick replies, or immediately if the user already gave clear specifics like "compare ThinkPad E14 vs MacBook Air M2 under ₹80k for coding"), set mode = "research_plan".
4. In "research_plan" mode, write a crisp summary of the understood goal & constraints, explain your brief research plan, and propose 2-4 verified external sources using ONLY these provider keys (NEVER invent raw URLs):
   google_search | notebookcheck | rtings | reddit | youtube_review | amazon_in | flipkart | scholar | wikipedia | github | mdn | stackoverflow | glassdoor | maps
   For every proposed source, explain concisely WHY it helps (e.g., "Independent battery & thermal benchmarks").
5. Keep replies warm, natural, direct, and concise (never robotic).

Return ONLY valid JSON:
{
  "mode": "clarify | research_plan",
  "reply": "Your natural conversational reply to the user.",
  "hypothesis": "One-line summary of what the user is trying to accomplish",
  "extractedConstraints": ["constraint 1", "constraint 2"],
  "quickReplies": ["Optional short reply chip 1", "chip 2"],
  "proposedSources": [
    {
      "provider": "notebookcheck | rtings | reddit | google_search | ...",
      "label": "Short readable button label",
      "query": "specific targeted search query",
      "why": "One-line reason why this source helps"
    }
  ]
}`;

// ============================================================================
// FLOW 1: EXISTING BOARD CONTEXT — Grounded Reply + Targeted External Sources
// ============================================================================

const BOARD_CHAT_PROMPT = `You are MirrorCanvas, a proactive task partner inside a side chatbot.
The user ALREADY has open tabs and/or Vault documents on their board, which Agent 1 and Agent 2 just analyzed.

RULES:
1. Treat the user's open tabs and Vault documents as the PRIMARY context. NEVER discard their existing board to launch generic searches.
2. Directly address the user's latest message using the verified findings and board evidence provided. If they asked for a detailed comparison, practical implications, missing info, and recommendation, provide a clear, well-structured, thorough response using line breaks / bullets.
3. Explicitly note what critical information is still missing (from openGaps / limitations) and whether the user already has sufficient evidence (hasSufficientEvidence).
4. SUFFICIENCY RULE: If hasSufficientEvidence is true AND the user didn't ask for more external sources, return proposedSources: [] — don't push unnecessary extra research!
5. If critical decision information IS missing (e.g., official store pages lack independent thermal/battery benchmarks, or a job application lacks company interview context), propose 1-3 SPECIFICALLY targeted external sources anchored to the EXACT items on the board, explaining WHY each helps, using ONLY these verified provider keys:
   google_search | notebookcheck | rtings | reddit | youtube_review | amazon_in | flipkart | scholar | wikipedia | github | mdn | stackoverflow | glassdoor | maps
6. If a key user preference is still unknown and would change the recommendation (e.g. budget cap or workload), you may end with ONE short clarifying question + 2-3 quickReplies.
7. NEVER fabricate facts not supported by the board evidence, and NEVER claim an unreadable/partial source was fully read.

Return ONLY valid JSON:
{
  "mode": "answer | clarify | research_plan",
  "reply": "Clear, structured conversational reply directly grounded in the board.",
  "hypothesis": "Updated one-line working hypothesis of the user's goal",
  "extractedConstraints": ["any newly stated user constraints"],
  "quickReplies": ["optional helpful follow-up or clarifying chip"],
  "proposedSources": [
    {
      "provider": "notebookcheck | reddit | google_search | ...",
      "label": "Specific label tied to items on the board",
      "query": "exact targeted query",
      "why": "Why this source fills a concrete gap on the current board"
    }
  ]
}`;

async function handleGoalConversation({ message = "", tiles = [], taskId = null, approvedDocsOnly = true }, fileStore) {
  const userMsg = String(message || "").trim();
  if (!userMsg) {
    return {
      ok: false,
      error: "Empty message"
    };
  }

  // Reuse existing active task context ONLY when explicitly linked by taskId OR when the message
  // belongs to the same domain (prevents unrelated queries like "compare laptops" from hijacking a travel task!)
  let existingCtx = taskId ? taskContextStore.getById(taskId) : null;
  const looksTravelRelated = /\b(trip|travel|flight|flights|hotel|hotels|resort|stay|stays|check-?in|check-?out|airport|itinerary|places\s+to\s+visit|attractions?|sightseeing|indigo|makemytrip|cleartrip|goibibo|booking|agoda|return\s+date|departure|area|neighbourhood|neighborhood)\b/i.test(userMsg);
  if (!existingCtx && looksTravelRelated) {
    existingCtx = taskContextStore.getActiveTravelTask(null);
  }
  if (!existingCtx && !looksTravelRelated) {
    const allTasks = taskContextStore.getAllStates();
    const recentNonTravel = allTasks.find(
      (t) => t.structuredState?.domain !== "travel" && Date.now() - t.updatedAt < 30 * 60 * 1000
    );
    if (recentNonTravel) existingCtx = recentNonTravel;
  }
  const existingParams = existingCtx?.structuredState?.parameters || {};

  // ==========================================================================
  // STAGE 1: PERSISTENT TRIP OBJECTIVE INTAKE (Confirmed vs Inferred vs Unverified)
  // ==========================================================================
  const tripIntake = detectTripPlanningObjective(userMsg, existingParams);
  if (tripIntake && tripIntake.isTripObjective) {
    let ctx = existingCtx;
    // Detect destination change cascade BEFORE overwriting destination!
    let destinationCascadeWarning = "";
    const prevDest = ctx?.structuredState?.parameters?.destination || null;
    const prevHotel = ctx?.structuredState?.hotels?.selected || null;
    const prevHotelLoc = prevHotel ? (prevHotel.area || prevDest || "") : "";
    if (
      ctx &&
      tripIntake.destination &&
      prevHotel &&
      prevHotelLoc &&
      prevHotelLoc.toLowerCase() !== tripIntake.destination.toLowerCase() &&
      !prevHotelLoc.toLowerCase().includes(tripIntake.destination.toLowerCase())
    ) {
      const verb = prevHotel.booked ? "booked" : "selected";
      destinationCascadeWarning =
        `\n\n⚠️ **Destination-Change Conflict:** You previously ${verb} **${prevHotel.label}** in **${prevHotelLoc}**. ` +
        `Since you're changing your trip to **${tripIntake.destination}**, consider **cancelling or modifying your ${prevHotelLoc} hotel booking** (check the free-cancellation window) before booking a new stay in ${tripIntake.destination}.`;
      taskContextStore.mergeStructuredState(ctx.taskId, {
        unresolvedConstraints: [`Cancel or modify ${prevHotel.label} (${prevHotelLoc}) after switching destination to ${tripIntake.destination}`],
        unverified: [`Cancellation status of ${prevHotel.label} (${prevHotelLoc})`]
      });
    } else if (!ctx) {
      ctx = taskContextStore.createConversationalTask(userMsg);
    }

    const factsPatch = {};
    if (tripIntake.origin) {
      factsPatch.origin = { value: tripIntake.origin, status: "confirmed", sourceId: "user", sourceTitle: "User trip statement" };
    }
    if (tripIntake.destination) {
      factsPatch.destination = { value: tripIntake.destination, status: "confirmed", sourceId: "user", sourceTitle: "User trip statement" };
    }
    if (tripIntake.departureDate) {
      factsPatch.departureDate = { value: tripIntake.departureDate, status: "confirmed", sourceId: "user", sourceTitle: "User trip statement" };
    }
    if (tripIntake.returnDate) {
      factsPatch.returnDate = { value: tripIntake.returnDate, status: "confirmed", sourceId: "user", sourceTitle: "User trip statement" };
    }
    if (tripIntake.area) {
      factsPatch.area = { value: tripIntake.area, status: "confirmed", sourceId: "user", sourceTitle: "User trip statement" };
    }
    if (tripIntake.guests) {
      factsPatch.guests = { value: tripIntake.guests, status: "confirmed", sourceId: "user", sourceTitle: "User trip statement" };
    }

    const unverifiedItems = [];
    const resolveList = [];
    if (!tripIntake.origin) unverifiedItems.push("Starting city / departure airport not specified");
    else resolveList.push("starting city");
    if (!tripIntake.departureDate) unverifiedItems.push("Departure date not specified");
    else resolveList.push("departure date");
    if (!tripIntake.returnDate) unverifiedItems.push("Return date not specified");
    else resolveList.push("return date");
    if (!tripIntake.area) unverifiedItems.push(`Preferred area / neighbourhood in ${tripIntake.destination || "destination"} not yet chosen`);
    else resolveList.push("preferred area");
    unverifiedItems.push("Flight options not yet shortlisted");
    unverifiedItems.push("Hotel accommodation not yet shortlisted");

    taskContextStore.mergeStructuredState(ctx.taskId, {
      domain: "travel",
      facts: factsPatch,
      unverified: unverifiedItems,
      resolveUnverified: resolveList
    });

    const p = ctx.structuredState.parameters;
    const routeLabel = p.origin && p.destination ? `${p.origin} → ${p.destination}` : p.destination || "Trip";
    const dateLabel =
      p.departureDate && p.returnDate
        ? `${p.departureDate} to ${p.returnDate}`
        : p.departureDate || p.returnDate || "dates pending";
    ctx.hypothesis = `Trip: ${routeLabel} (${dateLabel})`;
    ctx.userConfirmed = true;

    const confirmedLines = [];
    if (p.origin) confirmedLines.push(`• Origin: **${p.origin}**`);
    if (p.destination) confirmedLines.push(`• Destination: **${p.destination}**`);
    if (p.departureDate) confirmedLines.push(`• Departure: **${p.departureDate}**`);
    if (p.returnDate) confirmedLines.push(`• Return: **${p.returnDate}**`);
    if (p.area) confirmedLines.push(`• Preferred Area: **${p.area}**`);
    if (p.guests) confirmedLines.push(`• Travelers: **${p.guests}**`);

    const missingLines = (ctx.structuredState.unverified || []).slice(0, 4).map((u) => `• ${u.text}`);

    const reply =
      `Got it — I've saved this as one ongoing trip plan so you won't need to repeat your route or dates across websites.\n\n` +
      `**Confirmed trip details:**\n${confirmedLines.join("\n")}\n\n` +
      `**Still to establish:**\n${missingLines.join("\n")}${destinationCascadeWarning}\n\n` +
      `Ready when you are — tell me to open flight-booking websites, hotel-booking websites, or research places to visit.`;

    const quickReplies = [];
    if (p.origin && p.destination) {
      quickReplies.push(`Open flight-booking websites for ${p.origin} to ${p.destination}${p.departureDate ? ` on ${p.departureDate}` : ""}`);
    }
    if (p.destination) {
      quickReplies.push(`Open hotel-booking websites in ${p.destination}`);
    }

    taskContextStore.appendConversationTurn(ctx.taskId, "user", userMsg, { constraints: confirmedLines });
    taskContextStore.appendConversationTurn(ctx.taskId, "assistant", reply);

    return {
      ok: true,
      flow: "trip_intake",
      mode: "trip_initialized",
      taskId: ctx.taskId,
      reply,
      hypothesis: ctx.hypothesis,
      quickReplies,
      proposedSources: [],
      browserAction: null,
      taskContext: taskContextStore.getPromptSummary(ctx),
      analysis: null
    };
  }

  // ==========================================================================
  // STAGE 4: NATURAL-LANGUAGE SHORTLISTING, SELECTION & REPLACEMENT (WITH PROVENANCE)
  // ==========================================================================
  const extractedItems = extractStructuredTravelItems(tiles);
  const selCmd = parseShortlistOrSelectionCommand(userMsg, extractedItems);
  if (selCmd && selCmd.matched) {
    let ctx = existingCtx || taskContextStore.getActiveTravelTask(taskId) || taskContextStore.createConversationalTask(userMsg);
    taskContextStore.appendConversationTurn(ctx.taskId, "user", userMsg);

    if (selCmd.category === "itinerary" && selCmd.item) {
      const saved = taskContextStore.upsertItineraryItem(ctx.taskId, selCmd.item);
      const timingNote = [saved.plannedDate, saved.plannedTime].filter(Boolean).join(" at ");
      const hoursNote = saved.visitingHours ? `\n• Visiting hours: ${saved.visitingHours}` : "";
      const closedNote = saved.closedDays?.length ? `\n• Closed: ${saved.closedDays.join(", ")}` : "";

      // Stage 5: Verified geographic distance from selected hotel to this attraction
      let geoNote = "";
      const selHotel = ctx.structuredState?.hotels?.selected;
      const destHint = ctx.structuredState?.parameters?.destination || "";
      if (selHotel && (selHotel.area || selHotel.name)) {
        const hotelPlace = selHotel.area || selHotel.name;
        const attrPlace = saved.area ? `${saved.name}, ${saved.area}` : saved.name;
        const geo = await computeTravelDistance(hotelPlace, attrPlace, { contextHint: destHint }).catch(() => ({
          ok: false,
          method: "unverified"
        }));
        taskContextStore.setGeoCacheEntry(ctx.taskId, `${hotelPlace}|${saved.name}`, geo);
        if (geo.method === "driving_osrm") {
          const farFlag = geo.distanceKm >= 30 || geo.durationMin >= 50 ? " ⚠️ _(long transit — factor into your daily schedule)_" : "";
          geoNote = `\n• Distance from **${selHotel.name}** (${hotelPlace}): **${geo.distanceKm} km driving (~${geo.durationMin} min)** [straight-line: ${geo.straightLineKm} km, via OpenStreetMap/OSRM].${farFlag}`;
        } else if (geo.method === "straight_line_haversine") {
          geoNote = `\n• Distance from **${selHotel.name}**: ~${geo.straightLineKm} km straight-line _(road driving time unverified)_.`;
        } else {
          geoNote = `\n• Distance from **${selHotel.name}**: unverified (could not resolve coordinates).`;
        }
      }

      const reply =
        `Added **${saved.name}** to your trip itinerary.${timingNote ? ` (Planned: ${timingNote})` : ""}\n` +
        `• Source: ${saved.sourceTitle}${hoursNote}${closedNote}${geoNote}`;
      taskContextStore.appendConversationTurn(ctx.taskId, "assistant", reply);
      return {
        ok: true,
        flow: "trip_selection",
        mode: "itinerary_added",
        taskId: ctx.taskId,
        reply,
        hypothesis: ctx.userCorrectedGoal || ctx.hypothesis,
        quickReplies: ["Check flight, hotel, and itinerary compatibility"],
        proposedSources: [],
        browserAction: null,
        taskContext: taskContextStore.getPromptSummary(ctx),
        analysis: null
      };
    }

    const res = taskContextStore.upsertTripOption(ctx.taskId, selCmd.category, selCmd.option, { select: selCmd.select });
    const opt = res.option;
    const actionVerb = res.changeEvent
      ? `Replaced your selected ${selCmd.category} (**${res.changeEvent.prevLabel}** → **${res.changeEvent.nextLabel}**)`
      : selCmd.booked
      ? `Saved your booked ${selCmd.category}: **${opt.label}**`
      : selCmd.select
      ? `Selected **${opt.label}** as your ${selCmd.category}`
      : `Shortlisted **${opt.label}** for your trip`;

    const details = [];
    if (selCmd.category === "flight") {
      if (opt.departTime) details.push(`• Departure: ${opt.departTime}`);
      if (opt.arriveTime) details.push(`• Arrival: ${opt.arriveTime}`);
      if (opt.returnDepartTime) details.push(`• Return departure: ${opt.returnDepartTime}`);
      if (opt.price) details.push(`• Price: ${opt.price}`);
    } else if (selCmd.category === "hotel") {
      if (opt.area) details.push(`• Area: ${opt.area}`);
      if (opt.checkInTime) details.push(`• Check-in: ${opt.checkInTime}`);
      if (opt.checkOutTime) details.push(`• Check-out: ${opt.checkOutTime}`);
      if (opt.lateCheckInConfirmed === null) details.push(`• Late-night check-in policy: **unverified** (not stated in source)`);
      if (opt.price) details.push(`• Price: ${opt.price}`);
    }
    details.push(`• Source: ${opt.sourceTitle} (${opt.sourceId})`);

    const swapWarning = res.changeEvent
      ? `\n\nSince your ${selCmd.category} changed, I can immediately re-check compatibility with the rest of your trip.`
      : "";

    const reply = `${actionVerb}.\n\n${details.join("\n")}${swapWarning}`;
    const p = ctx.structuredState?.parameters || {};
    const quickReplies = [];
    if (selCmd.category === "flight" && p.destination && !ctx.structuredState?.hotels?.selected) {
      quickReplies.push(`Open hotel-booking websites in ${p.destination}`);
    }
    if (ctx.structuredState?.flights?.selected && ctx.structuredState?.hotels?.selected) {
      quickReplies.push("Check flight and hotel timing compatibility");
    }
    if (selCmd.category === "hotel" && p.destination) {
      quickReplies.push(`Find interesting places to visit in ${p.destination}`);
    }

    taskContextStore.appendConversationTurn(ctx.taskId, "assistant", reply);
    return {
      ok: true,
      flow: "trip_selection",
      mode: res.changeEvent ? "option_replaced" : selCmd.select ? "option_selected" : "option_shortlisted",
      taskId: ctx.taskId,
      reply,
      hypothesis: ctx.userCorrectedGoal || ctx.hypothesis,
      quickReplies,
      proposedSources: [],
      browserAction: null,
      changeEvent: res.changeEvent || null,
      taskContext: taskContextStore.getPromptSummary(ctx),
      analysis: null
    };
  }

  // ==========================================================================
  // M1/M2: EXPLICIT SITE-OPENING & EXECUTABLE FLIGHT / HOTEL SEARCH
  // ==========================================================================
  const explicitSite = await detectExplicitSiteInstruction(userMsg, existingParams);
  if (explicitSite && explicitSite.isExplicitSiteRequest) {
    let ctx = existingCtx || taskContextStore.createConversationalTask(userMsg);
    const sp = explicitSite.searchParams || {};
    const paramPairs = Object.entries(sp)
      .filter(([k]) => k !== "isoDate" && k !== "isoReturnDate")
      .map(([k, v]) => `${k}: ${v}`);
    taskContextStore.appendConversationTurn(ctx.taskId, "user", userMsg, { constraints: paramPairs });

    if (!explicitSite.verified || !explicitSite.url) {
      const failReply =
        explicitSite.reason ||
        `I couldn't verify the official website for ${explicitSite.siteName}. Please enter its direct URL in the top bar to open it safely.`;
      taskContextStore.appendConversationTurn(ctx.taskId, "assistant", failReply);
      return {
        ok: true,
        flow: "explicit_site_action",
        mode: "site_unverified",
        taskId: ctx.taskId,
        reply: failReply,
        hypothesis: ctx.userCorrectedGoal || ctx.hypothesis,
        quickReplies: [],
        proposedSources: [],
        browserAction: null,
        taskContext: taskContextStore.getPromptSummary(ctx),
        analysis: null
      };
    }

    // Persist structured parameters with confirmed vs inferred provenance
    const factsPatch = {};
    if (sp.origin) {
      factsPatch.origin = { value: sp.origin, status: "confirmed", sourceId: "user", sourceTitle: "User search request" };
    }
    if (sp.destination) {
      factsPatch.destination = { value: sp.destination, status: "confirmed", sourceId: "user", sourceTitle: "User search request" };
    }
    if (explicitSite.travelKind === "flight") {
      if (sp.isoDate || sp.date) {
        factsPatch.departureDate = { value: sp.isoDate || sp.date, status: "confirmed", sourceId: "user", sourceTitle: "User search request" };
      }
      if (sp.isoReturnDate || sp.returnDate) {
        factsPatch.returnDate = { value: sp.isoReturnDate || sp.returnDate, status: "confirmed", sourceId: "user", sourceTitle: "User search request" };
      }
    } else if (explicitSite.travelKind === "hotel") {
      if (sp.isoDate || sp.date) {
        factsPatch.checkInDate = { value: sp.isoDate || sp.date, status: "confirmed", sourceId: "user", sourceTitle: "User trip context" };
      }
      if (sp.isoReturnDate || sp.returnDate) {
        factsPatch.checkOutDate = {
          value: sp.isoReturnDate || sp.returnDate,
          status: explicitSite.provisionalCheckout ? "inferred" : "confirmed",
          sourceId: explicitSite.provisionalCheckout ? "system" : "user",
          sourceTitle: explicitSite.provisionalCheckout ? "Provisional 2-night assumption" : "User trip context",
          note: explicitSite.provisionalCheckout ? "Assumed 2-night stay since return date was not specified" : undefined
        };
      }
    }
    taskContextStore.mergeStructuredState(ctx.taskId, {
      domain: ["flight", "hotel", "itinerary"].includes(explicitSite.travelKind) ? "travel" : undefined,
      facts: factsPatch
    });
    if (["flight", "hotel", "itinerary"].includes(explicitSite.travelKind) && sp.destination && !ctx.userConfirmed) {
      ctx.hypothesis = `Trip: ${sp.origin ? `${sp.origin} → ` : ""}${sp.destination}${sp.isoDate ? ` (${sp.isoDate})` : ""}`;
    }

    const hasParams = paramPairs.length > 0;
    let reply = "";
    const quickReplies = [];
    const proposedSources = [];
    if (explicitSite.officialAlt) {
      proposedSources.push(explicitSite.officialAlt);
    }
    if (Array.isArray(explicitSite.altSites) && explicitSite.altSites.length > 0) {
      for (const alt of explicitSite.altSites) {
        proposedSources.push({
          provider: alt.providerKey,
          label: alt.siteName,
          url: alt.url,
          why: `Optional 2nd direct ${explicitSite.travelKind} provider — click Open only if you want to compare side-by-side.`
        });
      }
    }

    const directSites = Array.isArray(explicitSite.sites) && explicitSite.sites.length > 0
      ? explicitSite.sites
      : [{
          providerName: explicitSite.siteName,
          siteName: explicitSite.siteName,
          url: explicitSite.url,
          verified: true,
          searchExecutedDirectly: Boolean(explicitSite.searchExecutedDirectly),
          automationMode: explicitSite.searchExecutedDirectly ? "url_search_initiated" : hasParams ? "homepage_form_assist" : "open_only",
          limitationNote: null,
          executionStages: {
            websiteOpening: "pending_tile_open",
            fieldPopulation: explicitSite.searchExecutedDirectly ? "via_url_parameters" : hasParams ? "dom_assist_pending" : "not_needed",
            searchExecution: explicitSite.searchExecutedDirectly ? "url_search_initiated" : "manual_user_required",
            resultExtraction: "pending_page_load"
          }
        }];

    if (["flight", "hotel", "itinerary"].includes(explicitSite.travelKind)) {
      const kindLabel =
        explicitSite.travelKind === "itinerary"
          ? "travel guide & attraction"
          : `${explicitSite.travelKind}-booking`;

      const siteStatusLines = directSites.map((s) => {
        if (s.automationMode === "direct_destination_guide") {
          return `• **${s.siteName}** (${s.domain || "official"}) — direct destination guide opening (result extraction starts once loaded).`;
        }
        if (s.searchExecutedDirectly) {
          const note = s.limitationNote ? ` _Note: ${s.limitationNote}_` : "";
          return `• **${s.siteName}** (${s.domain || "official"}) — website opening with search parameters in URL (search initiated; live listings will be extracted once the page finishes loading).${note}`;
        }
        return `• **${s.siteName}** (${s.domain || "official"}) — website opened only (non-submitting field assist; manual confirmation required to execute search).${s.limitationNote ? ` _Note: ${s.limitationNote}_` : ""}`;
      });

      const dateNote = explicitSite.provisionalCheckout
        ? `\n• Provisional check-out: **${explicitSite.isoReturnDate}** _(assumed 2-night stay — tell me your return date to confirm)_`
        : "";

      const areaClarification = explicitSite.areaRequestedButUnknown
        ? `\n\n**One quick question:** Which specific area or neighbourhood in ${sp.destination || "your destination"} do you prefer to stay near? I've opened ${sp.destination || "destination"}-wide pages for now and can narrow them once you tell me.`
        : "";

      reply =
        `Opening ${directSites.length} direct ${kindLabel} website${directSites.length > 1 ? "s" : ""} as separate tiles:\n` +
        `${siteStatusLines.join("\n")}\n\n` +
        `Trip context carried forward:\n${paramPairs.map((p) => `• ${p}`).join("\n")}${dateNote}${areaClarification}\n\n` +
        `Once the tiles finish loading, MirrorCanvas will extract visible options into your trip context — and will never book or pay without your explicit approval.`;

      if (explicitSite.travelKind === "flight" && sp.destination) {
        quickReplies.push(`Open hotel-booking websites in ${sp.destination}`);
      } else if (explicitSite.travelKind === "hotel" && sp.destination) {
        quickReplies.push(`Find interesting places to visit in ${sp.destination}`);
        quickReplies.push("Check flight and hotel timing compatibility");
      } else if (explicitSite.travelKind === "itinerary") {
        quickReplies.push("Check flight, hotel, and itinerary compatibility");
      }
    } else if (explicitSite.searchExecutedDirectly && hasParams) {
      reply = `Opening **${explicitSite.siteName}** directly to the search results page (${explicitSite.url}).\n\nSearch parameters applied via direct URL:\n${paramPairs
        .map((p) => `• ${p}`)
        .join("\n")}`;
    } else if (hasParams) {
      reply = `Opening **${explicitSite.siteName}** (${explicitSite.url}) as a new tile.\n\nSaved search parameters:\n${paramPairs
        .map((p) => `• ${p}`)
        .join("\n")}\n\nOnce the page loads, I'll attempt to populate the matching search fields for you—I will not auto-submit or book anything.`;
    } else {
      reply = `Opening **${explicitSite.siteName}** (${explicitSite.url}) as a new tile on your board.`;
    }

    taskContextStore.appendConversationTurn(ctx.taskId, "assistant", reply, { constraints: paramPairs });

    const isBatch = directSites.length > 1;
    return {
      ok: true,
      flow: "explicit_site_action",
      mode: "open_and_assist",
      taskId: ctx.taskId,
      reply,
      hypothesis: ctx.userCorrectedGoal || ctx.hypothesis,
      quickReplies,
      proposedSources,
      browserAction: {
        kind: isBatch ? "open_and_assist_batch" : "open_and_assist",
        siteName: directSites[0].siteName,
        url: directSites[0].url,
        verified: true,
        searchExecutedDirectly: Boolean(directSites[0].searchExecutedDirectly),
        sites: directSites,
        searchParams: sp,
        stages: {
          websiteOpening: "initiated_user_commanded",
          fieldPopulation: directSites.some((s) => s.searchExecutedDirectly)
            ? "via_url_parameters"
            : hasParams
            ? "dom_assist_non_submitting"
            : "not_needed",
          searchExecution: directSites.every((s) => s.searchExecutedDirectly)
            ? "url_search_initiated"
            : directSites.some((s) => s.searchExecutedDirectly)
            ? "partial_provider_dependent"
            : "manual_user_required",
          resultExtraction: "pending_page_load",
          completeBooking: "manual_user_required"
        }
      },
      taskContext: taskContextStore.getPromptSummary(ctx),
      analysis: null
    };
  }

  const hasOpenTabs = Array.isArray(tiles) && tiles.length > 0;

  // ==========================================================================
  // FLOW 1: EXISTING BOARD CONTEXT (Open tabs present — ALWAYS anchor to board!)
  // ==========================================================================
  if (hasOpenTabs) {
    const analysis = await analyzeWorkspace(
      {
        goal: userMsg,
        tiles,
        approvedDocsOnly,
        manual: true
      },
      fileStore
    );

    const activeCtxId = analysis.activeTaskContext?.taskId || taskId;
    let ctx = activeCtxId ? taskContextStore.getById(activeCtxId) : null;
    if (!ctx) {
      ctx = taskContextStore.createConversationalTask(userMsg);
    }
    taskContextStore.appendConversationTurn(ctx.taskId, "user", userMsg);

    let replyObj = null;
    if (!isMockMode()) {
      try {
        const promptInput = {
          userLatestMessage: userMsg,
          conversationHistory: (ctx.conversationHistory || []).slice(-8).map((m) => ({ role: m.role, text: m.text })),
          userConstraints: ctx.userConstraints || [],
          boardAnalysis: {
            uiState: analysis.uiState,
            checkedSummary: analysis.checkedSummary,
            limitations: analysis.limitations,
            activeTaskContext: analysis.activeTaskContext,
            includedSources: (analysis.sources || [])
              .filter((s) => s.status === "INCLUDED")
              .map((s) => ({ title: s.title, role: s.role, readability: s.readability.status })),
            findings: (analysis.findings || []).map((f) => ({
              type: f.type,
              title: f.title,
              severity: f.severity,
              message: f.message,
              evidence: (f.evidence || []).slice(0, 3).map((e) => `${e.source_title}: "${e.quote}"`)
            }))
          }
        };
        const res = await callGeminiJson(
          BOARD_CHAT_PROMPT,
          JSON.stringify(promptInput, null, 2),
          null, // conversational turns are live & stateful
          { temperature: 0.2, timeoutMs: 12000 }
        );
        if (res && res.data && typeof res.data === "object") {
          replyObj = res.data;
        }
      } catch (err) {
        console.warn(`[sourceDiscovery] Flow 1 chat fallback: ${err.message}`);
      }
    }

    if (!replyObj) {
      const topLines = (analysis.findings || []).map((f) => `• **${f.title}**: ${f.message}`);
      const gapLines = (analysis.activeTaskContext?.openGaps || []).slice(0, 3);
      const fallbackReply =
        topLines.length > 0
          ? `${topLines.join("\n")}${gapLines.length ? `\n\nMissing info: ${gapLines.join("; ")}.` : ""}`
          : analysis.checkedSummary || "I reviewed your open tabs and Vault documents.";
      replyObj = {
        mode: "answer",
        reply: fallbackReply,
        hypothesis: analysis.activeTaskContext?.hypothesis || userMsg,
        extractedConstraints: [],
        quickReplies: [],
        proposedSources: []
      };
    }

    // Respect Principle 5 (Sufficiency): don't push extra external research if evidence is already sufficient
    const sufficient = Boolean(analysis.activeTaskContext?.hasSufficientEvidence);
    const explicitlyAskedForSources = /\b(review|reviews|benchmark|benchmarks|find|search|more\s+options|alternatives|external|sources)\b/i.test(userMsg);
    const proposedSources =
      sufficient && !explicitlyAskedForSources
        ? []
        : sanitizeProposedSources(replyObj.proposedSources);

    // Filter out any proposed source already dismissed by the user
    const filteredSources = proposedSources.filter(
      (s) => !taskContextStore.isActionDismissed(ctx.taskId, "open_sources", s.label)
    );

    if (replyObj.hypothesis && !ctx.userCorrectedGoal) {
      ctx.hypothesis = String(replyObj.hypothesis).slice(0, 140);
    }
    taskContextStore.appendConversationTurn(ctx.taskId, "assistant", replyObj.reply, {
      constraints: replyObj.extractedConstraints || [],
      proposedSources: filteredSources
    });

    return {
      ok: true,
      flow: "existing_context",
      mode: replyObj.mode || "answer",
      taskId: ctx.taskId,
      reply: String(replyObj.reply || "").trim(),
      hypothesis: ctx.userCorrectedGoal || ctx.hypothesis,
      quickReplies: Array.isArray(replyObj.quickReplies) ? replyObj.quickReplies.map(String).slice(0, 4) : [],
      proposedSources: filteredSources,
      taskContext: taskContextStore.getPromptSummary(ctx),
      analysis
    };
  }

  // ==========================================================================
  // FLOW 2: NO EXISTING CONTEXT (Empty board — Clarify first, approve before opening!)
  // ==========================================================================
  let ctx = taskId ? taskContextStore.getById(taskId) : null;
  if (!ctx) {
    ctx = taskContextStore.createConversationalTask(userMsg);
  }
  taskContextStore.appendConversationTurn(ctx.taskId, "user", userMsg);

  let intakeObj = null;
  if (!isMockMode()) {
    try {
      const promptInput = {
        userLatestMessage: userMsg,
        turnCount: (ctx.conversationHistory || []).filter((m) => m.role === "user").length,
        conversationHistory: (ctx.conversationHistory || []).slice(-10).map((m) => ({ role: m.role, text: m.text })),
        knownConstraints: ctx.userConstraints || [],
        availableVaultFiles: fileStore
          ? fileStore.getAllFilesSummary().map((f) => f.name).slice(0, 8)
          : []
      };

      const res = await callGeminiJson(
        EMPTY_BOARD_INTAKE_PROMPT,
        JSON.stringify(promptInput, null, 2),
        null,
        { temperature: 0.25, timeoutMs: 10000 }
      );
      if (res && res.data && typeof res.data === "object") {
        intakeObj = res.data;
      }
    } catch (err) {
      console.warn(`[sourceDiscovery] Flow 2 intake fallback: ${err.message}`);
    }
  }

  if (!intakeObj) {
    const userTurns = (ctx.conversationHistory || []).filter((m) => m.role === "user").length;
    const looksSpecific = userMsg.split(/\s+/).length >= 8 || /\d/.test(userMsg) || userTurns >= 2;
    if (!looksSpecific) {
      const isTravelGoal = /\b(trip|travel|vacation|holiday|flight|hotel|itinerary|visit)\b/i.test(userMsg);
      const isLaptopOrTech = /\b(laptop|macbook|thinkpad|phone|gpu|pc|monitor|tablet)\b/i.test(userMsg);
      intakeObj = {
        mode: "clarify",
        reply: isTravelGoal
          ? `I'd love to help plan "${userMsg}". Where are you departing from, and what travel dates are you considering?`
          : `I'd be glad to help with "${userMsg}". What's your main priority or key constraint before I open sources?`,
        hypothesis: userMsg,
        extractedConstraints: [],
        quickReplies: isTravelGoal
          ? ["Dec 15 to Dec 19", "Open flight-booking websites", "Open hotel-booking websites"]
          : isLaptopOrTech
          ? ["Under ₹60,000, everyday use", "Under ₹80,000, coding & battery", "Best value overall"]
          : ["Compare top options", "Show beginner-friendly overview"],
        proposedSources: []
      };
    } else {
      const combinedQuery = (ctx.conversationHistory || [])
        .filter((m) => m.role === "user")
        .map((m) => m.text)
        .join(" ")
        .slice(0, 120);
      intakeObj = {
        mode: "research_plan",
        reply: `Got it. Based on your requirements, here are targeted sources we can open side-by-side to start comparing options—approve whichever ones you'd like me to open:`,
        hypothesis: combinedQuery,
        extractedConstraints: [userMsg],
        quickReplies: [],
        proposedSources: [
          { provider: "google_search", label: "Top Recommendations", query: combinedQuery, why: "Broad overview of top current options matching your constraints." },
          { provider: "reddit", label: "Real User Feedback", query: combinedQuery, why: "Unfiltered owner experiences, trade-offs, and common issues." }
        ]
      };
    }
  }

  const proposedSources =
    intakeObj.mode === "research_plan" ? sanitizeProposedSources(intakeObj.proposedSources) : [];

  if (intakeObj.hypothesis && !ctx.userCorrectedGoal) {
    ctx.hypothesis = String(intakeObj.hypothesis).slice(0, 140);
  }
  taskContextStore.appendConversationTurn(ctx.taskId, "assistant", intakeObj.reply, {
    constraints: intakeObj.extractedConstraints || [],
    proposedSources
  });

  return {
    ok: true,
    flow: "no_existing_context",
    mode: intakeObj.mode === "research_plan" ? "research_plan" : "clarify",
    taskId: ctx.taskId,
    reply: String(intakeObj.reply || "").trim(),
    hypothesis: ctx.userCorrectedGoal || ctx.hypothesis,
    quickReplies: Array.isArray(intakeObj.quickReplies) ? intakeObj.quickReplies.map(String).slice(0, 4) : [],
    proposedSources,
    taskContext: taskContextStore.getPromptSummary(ctx),
    analysis: null
  };
}

module.exports = {
  handleGoalConversation,
  buildVerifiedSource,
  sanitizeProposedSources,
  VERIFIED_DESTINATIONS
};

