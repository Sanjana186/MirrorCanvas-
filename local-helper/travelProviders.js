/**
 * MirrorCanvas Stage 2 — Verified Direct Flight & Hotel Booking Providers
 *
 * Rules:
 * - Open actual official booking websites directly as individual tiles.
 * - ZERO generic Google Search / Bing Search fallback when booking sites are requested.
 * - Clearly distinguish:
 *     - "url_search_executed": Provider accepts official parameterized search URLs (populates + executes search directly).
 *     - "homepage_form_assist": Provider uses custom SPA widgets; opens official homepage + runs non-submitting DOM assist
 *       and honestly reports what may require manual selection.
 * - Reusable across destinations (generic IATA city map + clean fallbacks).
 */

const CITY_TO_IATA = {
  bangalore: "BLR",
  bengaluru: "BLR",
  blr: "BLR",
  goa: "GOI",
  "north goa": "GOX",
  "south goa": "GOI",
  goi: "GOI",
  gox: "GOX",
  mopa: "GOX",
  dabolim: "GOI",
  delhi: "DEL",
  "new delhi": "DEL",
  del: "DEL",
  mumbai: "BOM",
  bombay: "BOM",
  bom: "BOM",
  hyderabad: "HYD",
  hyd: "HYD",
  chennai: "MAA",
  madras: "MAA",
  maa: "MAA",
  kolkata: "CCU",
  calcutta: "CCU",
  ccu: "CCU",
  pune: "PNQ",
  pnq: "PNQ",
  jaipur: "JAI",
  jai: "JAI",
  kochi: "COK",
  cochin: "COK",
  cok: "COK",
  ahmedabad: "AMD",
  amd: "AMD",
  lucknow: "LKO",
  lko: "LKO",
  chandigarh: "IXC",
  ixc: "IXC",
  guwahati: "GAU",
  gau: "GAU",
  udaipur: "UDR",
  udr: "UDR",
  varanasi: "VNS",
  vns: "VNS",
  srinagar: "SXR",
  sxr: "SXR",
  leh: "IXL",
  ixl: "IXL",
  dubai: "DXB",
  dxb: "DXB",
  singapore: "SIN",
  sin: "SIN",
  bangkok: "BKK",
  bkk: "BKK",
  phuket: "HKT",
  hkt: "HKT",
  bali: "DPS",
  denpasar: "DPS",
  dps: "DPS",
  london: "LHR",
  lhr: "LHR",
  paris: "CDG",
  cdg: "CDG",
  tokyo: "TYO",
  tyo: "TYO",
  "new york": "NYC",
  nyc: "NYC",
  "san francisco": "SFO",
  sfo: "SFO"
};

function resolveIata(city = "") {
  const clean = String(city || "").toLowerCase().replace(/[^a-z\s]/g, " ").replace(/\s+/g, " ").trim();
  if (!clean) return null;
  if (CITY_TO_IATA[clean]) return CITY_TO_IATA[clean];
  if (/^[a-z]{3}$/.test(clean)) return clean.toUpperCase();
  return null;
}

function isoToDmySlash(iso = "") {
  const m = String(iso || "").match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!m) return null;
  return `${m[3]}/${m[2]}/${m[1]}`;
}

function diffNights(isoIn = "", isoOut = "") {
  if (!isoIn || !isoOut) return 2;
  const a = new Date(`${isoIn}T00:00:00Z`);
  const b = new Date(`${isoOut}T00:00:00Z`);
  if (Number.isNaN(a.getTime()) || Number.isNaN(b.getTime())) return 2;
  const diff = Math.round((b - a) / (24 * 60 * 60 * 1000));
  return diff >= 1 && diff <= 30 ? diff : 2;
}

const FLIGHT_PROVIDERS = {
  makemytrip: {
    key: "makemytrip",
    name: "MakeMyTrip Flights",
    domain: "www.makemytrip.com",
    homepage: "https://www.makemytrip.com/flights/",
    buildSearch({ origin, destination, isoDate, isoReturnDate, guests }) {
      const o = resolveIata(origin);
      const d = resolveIata(destination);
      const depDmy = isoToDmySlash(isoDate);
      const retDmy = isoToDmySlash(isoReturnDate);
      const adults = Math.max(1, parseInt(guests || "1", 10) || 1);

      if (o && d && depDmy) {
        const itinerary = retDmy
          ? `${o}-${d}-${depDmy}_${d}-${o}-${retDmy}`
          : `${o}-${d}-${depDmy}`;
        const tripType = retDmy ? "R" : "O";
        return {
          siteName: `MakeMyTrip Flights (${o} → ${d})`,
          url: `https://www.makemytrip.com/flight/search?itinerary=${encodeURIComponent(itinerary)}&tripType=${tripType}&paxType=A-${adults}_C-0_I-0&intl=false&cabinClass=E&lang=eng`,
          searchExecutedDirectly: true,
          automationMode: "url_search_executed",
          limitationNote: null
        };
      }
      return {
        siteName: "MakeMyTrip Flights",
        url: "https://www.makemytrip.com/flights/",
        searchExecutedDirectly: false,
        automationMode: "homepage_form_assist",
        limitationNote: "Airport code or departure date missing — opened MakeMyTrip Flights homepage for assisted entry."
      };
    }
  },
  cleartrip: {
    key: "cleartrip",
    name: "Cleartrip Flights",
    domain: "www.cleartrip.com",
    homepage: "https://www.cleartrip.com/flights",
    buildSearch({ origin, destination, isoDate, isoReturnDate, guests }) {
      const o = resolveIata(origin);
      const d = resolveIata(destination);
      const depDmy = isoToDmySlash(isoDate);
      const retDmy = isoToDmySlash(isoReturnDate);
      const adults = Math.max(1, parseInt(guests || "1", 10) || 1);

      if (o && d && depDmy) {
        const params = new URLSearchParams({
          adults: String(adults),
          childs: "0",
          infants: "0",
          class: "Economy",
          depart_date: depDmy,
          from: o,
          to: d,
          intl: "n"
        });
        if (retDmy) params.set("return_date", retDmy);
        return {
          siteName: `Cleartrip Flights (${o} → ${d})`,
          url: `https://www.cleartrip.com/flights/results?${params.toString()}`,
          searchExecutedDirectly: true,
          automationMode: "url_search_executed",
          limitationNote: null
        };
      }
      return {
        siteName: "Cleartrip Flights",
        url: "https://www.cleartrip.com/flights",
        searchExecutedDirectly: false,
        automationMode: "homepage_form_assist",
        limitationNote: "Airport code or departure date missing — opened Cleartrip Flights homepage for assisted entry."
      };
    }
  },
  indigo: {
    key: "indigo",
    name: "IndiGo",
    domain: "www.goindigo.in",
    homepage: "https://www.goindigo.in/",
    buildSearch() {
      return {
        siteName: "IndiGo Official",
        url: "https://www.goindigo.in/",
        searchExecutedDirectly: false,
        automationMode: "homepage_form_assist",
        limitationNote: "IndiGo uses custom interactive airport dropdowns and date pickers that block URL-only search execution; MirrorCanvas opens IndiGo directly and assists fields where possible, so confirm the date/city dropdown and click Search."
      };
    }
  },
  goibibo: {
    key: "goibibo",
    name: "Goibibo Flights",
    domain: "www.goibibo.com",
    homepage: "https://www.goibibo.com/flights/",
    buildSearch({ origin, destination, isoDate, isoReturnDate, guests }) {
      const o = resolveIata(origin);
      const d = resolveIata(destination);
      const depCompact = isoDate ? isoDate.replace(/-/g, "") : null;
      const retCompact = isoReturnDate ? isoReturnDate.replace(/-/g, "") : null;
      const adults = Math.max(1, parseInt(guests || "1", 10) || 1);
      if (o && d && depCompact) {
        const leg = retCompact
          ? `${o}-${d}-${depCompact}-${d}-${o}-${retCompact}`
          : `${o}-${d}-${depCompact}`;
        return {
          siteName: `Goibibo Flights (${o} → ${d})`,
          url: `https://www.goibibo.com/flights/air-${leg}--${adults}-0-0-E-D/`,
          searchExecutedDirectly: true,
          automationMode: "url_search_executed",
          limitationNote: null
        };
      }
      return {
        siteName: "Goibibo Flights",
        url: "https://www.goibibo.com/flights/",
        searchExecutedDirectly: false,
        automationMode: "homepage_form_assist",
        limitationNote: "Opened Goibibo Flights homepage for assisted entry."
      };
    }
  },
  airindia: {
    key: "airindia",
    name: "Air India",
    domain: "www.airindia.com",
    homepage: "https://www.airindia.com/",
    buildSearch() {
      return {
        siteName: "Air India Official",
        url: "https://www.airindia.com/",
        searchExecutedDirectly: false,
        automationMode: "homepage_form_assist",
        limitationNote: "Air India uses custom booking controls; confirm origin, destination, and date in the tile before searching."
      };
    }
  }
};

const HOTEL_PROVIDERS = {
  booking: {
    key: "booking",
    name: "Booking.com",
    domain: "www.booking.com",
    homepage: "https://www.booking.com/",
    buildSearch({ destination, area, isoDate, isoReturnDate, guests }) {
      const adults = Math.max(1, parseInt(guests || "1", 10) || 1);
      const loc = area && destination && !area.toLowerCase().includes(destination.toLowerCase())
        ? `${area}, ${destination}`
        : destination || area || "";
      if (loc) {
        const params = new URLSearchParams({
          ss: loc,
          group_adults: String(adults),
          no_rooms: "1"
        });
        if (isoDate) params.set("checkin", isoDate);
        if (isoReturnDate) params.set("checkout", isoReturnDate);
        return {
          siteName: `Booking.com (${loc})`,
          url: `https://www.booking.com/searchresults.html?${params.toString()}`,
          searchExecutedDirectly: true,
          automationMode: "url_search_executed",
          limitationNote: null
        };
      }
      return {
        siteName: "Booking.com",
        url: "https://www.booking.com/",
        searchExecutedDirectly: false,
        automationMode: "homepage_form_assist",
        limitationNote: "Destination missing — opened Booking.com homepage."
      };
    }
  },
  agoda: {
    key: "agoda",
    name: "Agoda",
    domain: "www.agoda.com",
    homepage: "https://www.agoda.com/",
    buildSearch({ destination, area, isoDate, isoReturnDate, guests }) {
      const adults = Math.max(1, parseInt(guests || "1", 10) || 1);
      const loc = area && destination && !area.toLowerCase().includes(destination.toLowerCase())
        ? `${area}, ${destination}`
        : destination || area || "";
      if (loc) {
        const params = new URLSearchParams({
          textToSearch: loc,
          rooms: "1",
          adults: String(adults),
          los: String(diffNights(isoDate, isoReturnDate))
        });
        if (isoDate) params.set("checkIn", isoDate);
        return {
          siteName: `Agoda Hotels (${loc})`,
          url: `https://www.agoda.com/search?${params.toString()}`,
          searchExecutedDirectly: true,
          automationMode: "url_search_executed",
          limitationNote: null
        };
      }
      return {
        siteName: "Agoda",
        url: "https://www.agoda.com/",
        searchExecutedDirectly: false,
        automationMode: "homepage_form_assist",
        limitationNote: "Destination missing — opened Agoda homepage."
      };
    }
  },
  makemytrip: {
    key: "makemytrip",
    name: "MakeMyTrip Hotels",
    domain: "www.makemytrip.com",
    homepage: "https://www.makemytrip.com/hotels/",
    buildSearch() {
      return {
        siteName: "MakeMyTrip Hotels",
        url: "https://www.makemytrip.com/hotels/",
        searchExecutedDirectly: false,
        automationMode: "homepage_form_assist",
        limitationNote: "MakeMyTrip Hotels requires selecting a city from its autocomplete widget; MirrorCanvas opens the official page and assists fields where supported."
      };
    }
  }
};

function toWikiTitle(place = "") {
  return String(place || "")
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase())
    .join("_");
}

const ITINERARY_PROVIDERS = {
  wikivoyage: {
    key: "wikivoyage",
    name: "Wikivoyage Travel Guide",
    domain: "en.wikivoyage.org",
    homepage: "https://en.wikivoyage.org/",
    buildSearch({ destination, area }) {
      const target = destination || area || "";
      if (target) {
        return {
          siteName: `Wikivoyage: ${target}`,
          url: `https://en.wikivoyage.org/wiki/${encodeURIComponent(toWikiTitle(target))}`,
          searchExecutedDirectly: true,
          automationMode: "direct_destination_guide",
          limitationNote: null
        };
      }
      return {
        siteName: "Wikivoyage",
        url: "https://en.wikivoyage.org/",
        searchExecutedDirectly: false,
        automationMode: "homepage_form_assist",
        limitationNote: "Destination missing — opened Wikivoyage homepage."
      };
    }
  },
  tripadvisor: {
    key: "tripadvisor",
    name: "Tripadvisor Attractions",
    domain: "www.tripadvisor.in",
    homepage: "https://www.tripadvisor.in/",
    buildSearch({ destination, area }) {
      const loc = area && destination && !area.toLowerCase().includes(destination.toLowerCase())
        ? `${area} ${destination}`
        : destination || area || "";
      if (loc) {
        return {
          siteName: `Tripadvisor Attractions (${loc})`,
          url: `https://www.tripadvisor.in/Search?q=${encodeURIComponent(`${loc} things to do attractions`)}`,
          searchExecutedDirectly: true,
          automationMode: "url_search_initiated",
          limitationNote: "Tripadvisor may show anti-bot verification on some networks; Wikivoyage is opened alongside as a reliable structured guide."
        };
      }
      return {
        siteName: "Tripadvisor",
        url: "https://www.tripadvisor.in/",
        searchExecutedDirectly: false,
        automationMode: "homepage_form_assist",
        limitationNote: "Destination missing — opened Tripadvisor homepage."
      };
    }
  },
  lonelyplanet: {
    key: "lonelyplanet",
    name: "Lonely Planet",
    domain: "www.lonelyplanet.com",
    homepage: "https://www.lonelyplanet.com/",
    buildSearch({ destination, area }) {
      const loc = destination || area || "";
      return {
        siteName: loc ? `Lonely Planet (${loc})` : "Lonely Planet",
        url: loc ? `https://www.lonelyplanet.com/search?q=${encodeURIComponent(loc)}` : "https://www.lonelyplanet.com/",
        searchExecutedDirectly: Boolean(loc),
        automationMode: loc ? "url_search_initiated" : "homepage_form_assist",
        limitationNote: null
      };
    }
  }
};

function detectNamedProviders(userMsg = "", kind = "flight") {
  const low = String(userMsg || "").toLowerCase();
  const matched = [];
  if (kind === "flight") {
    if (/\bindigo\b|goindigo/.test(low)) matched.push("indigo");
    if (/\bmakemytrip\b|\bmmt\b/.test(low)) matched.push("makemytrip");
    if (/\bcleartrip\b/.test(low)) matched.push("cleartrip");
    if (/\bgoibibo\b/.test(low)) matched.push("goibibo");
    if (/\bair\s*india\b/.test(low)) matched.push("airindia");
  } else if (kind === "hotel") {
    if (/\bbooking\.com\b|\b(?:on|open|visit|from|use)\s+booking\b/.test(low)) matched.push("booking");
    if (/\bagoda\b/.test(low)) matched.push("agoda");
    if (/\bmakemytrip\b|\bmmt\b/.test(low)) matched.push("makemytrip");
  } else if (kind === "itinerary") {
    if (/\bwikivoyage\b/.test(low)) matched.push("wikivoyage");
    if (/\btripadvisor\b/.test(low)) matched.push("tripadvisor");
    if (/\blonely\s*planet\b/.test(low)) matched.push("lonelyplanet");
  }
  return matched;
}

function buildExecutionStages(built) {
  const isGuide = built.automationMode === "direct_destination_guide";
  const isUrlInit = built.searchExecutedDirectly && !isGuide;
  return {
    websiteOpening: "pending_tile_open",
    fieldPopulation: isUrlInit ? "via_url_parameters" : isGuide ? "not_needed" : "dom_assist_pending",
    searchExecution: isUrlInit ? "url_search_initiated" : isGuide ? "direct_guide_requested" : "manual_user_required",
    resultExtraction: "pending_page_load"
  };
}

/**
 * Builds direct verified provider actions (1 or more tiles) for flight, hotel, or itinerary requests.
 * NEVER uses generic Google or Bing search!
 */
function buildDirectTravelProviders({ kind, userMsg = "", siteName = "", origin = "", destination = "", area = "", isoDate = "", isoReturnDate = "", guests = "" }) {
  const catalog =
    kind === "flight"
      ? FLIGHT_PROVIDERS
      : kind === "hotel"
      ? HOTEL_PROVIDERS
      : kind === "itinerary"
      ? ITINERARY_PROVIDERS
      : null;
  if (!catalog) return null;

  const named = detectNamedProviders(`${userMsg} ${siteName}`, kind);
  const wantsMultiple = /\b(websites|sites|providers|platforms|portals|options|guides|sources)\b/i.test(userMsg) || named.length > 1;

  let chosenKeys = [];
  if (named.length > 0) {
    chosenKeys = [...named];
    if (wantsMultiple && chosenKeys.length === 1 && kind === "flight") {
      chosenKeys.push(chosenKeys[0] === "makemytrip" ? "cleartrip" : "makemytrip");
    }
  } else if (kind === "flight") {
    chosenKeys = ["makemytrip", "cleartrip"];
  } else if (kind === "hotel") {
    chosenKeys = ["booking", "agoda"];
  } else if (kind === "itinerary") {
    chosenKeys = ["wikivoyage", "tripadvisor"];
  }

  const sites = [];
  for (const key of chosenKeys.slice(0, 3)) {
    const provider = catalog[key];
    if (!provider) continue;
    const built = provider.buildSearch({ origin, destination, area, isoDate, isoReturnDate, guests });
    const normalizedMode = built.automationMode === "url_search_executed" ? "url_search_initiated" : built.automationMode;
    sites.push({
      providerKey: provider.key,
      providerName: provider.name,
      domain: provider.domain,
      verified: true,
      ...built,
      automationMode: normalizedMode,
      executionStages: buildExecutionStages({ ...built, automationMode: normalizedMode })
    });
  }

  return sites.length > 0 ? sites : null;
}

module.exports = {
  CITY_TO_IATA,
  resolveIata,
  FLIGHT_PROVIDERS,
  HOTEL_PROVIDERS,
  ITINERARY_PROVIDERS,
  detectNamedProviders,
  buildDirectTravelProviders
};
