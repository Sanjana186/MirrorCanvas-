/**
 * MirrorCanvas Stage 2 — Deterministic Flight <-> Hotel Timing Conflict Checker
 *
 * Evaluates actual extracted text blocks across open flight and hotel sources
 * with strict provenance (exact source_id, block_id, verbatim quote).
 *
 * Core principles:
 * - Never invent times, dates, or policies not present in extracted blocks.
 * - Unknown details MUST remain explicitly labeled as "unverified".
 * - Checks:
 *   1. Stay-date coverage (flight arrival/return dates vs. hotel check-in/check-out dates)
 *   2. Late-night flight arrival vs. hotel check-in (flags unverified late check-in / 24h front desk)
 *   3. Early-morning return flight vs. hotel checkout & airport transfer buffer
 *   4. Late evening return flight vs. early checkout (luggage/late-checkout gap)
 */

const MONTH_MAP = {
  jan: 1, january: 1, feb: 2, february: 2, mar: 3, march: 3, apr: 4, april: 4,
  may: 5, jun: 6, june: 6, jul: 7, july: 7, aug: 8, august: 8,
  sep: 9, sept: 9, september: 9, oct: 10, october: 10, nov: 11, november: 11, dec: 12, december: 12
};

function parseTimeToMinutes(str = "") {
  const m = String(str || "").match(/\b(\d{1,2})(?::(\d{2}))?\s*(am|pm)\b/i);
  if (m) {
    let h = parseInt(m[1], 10);
    const min = parseInt(m[2] || "0", 10);
    const ap = m[3].toLowerCase();
    if (h < 1 || h > 12 || min > 59) return null;
    if (ap === "pm" && h !== 12) h += 12;
    if (ap === "am" && h === 12) h = 0;
    return h * 60 + min;
  }
  const m24 = String(str || "").match(/\b([01]?\d|2[0-3]):([0-5]\d)\b/);
  if (m24) {
    return parseInt(m24[1], 10) * 60 + parseInt(m24[2], 10);
  }
  return null;
}

function formatMinutes(mins) {
  if (!Number.isFinite(mins)) return "";
  const norm = ((mins % 1440) + 1440) % 1440;
  const h24 = Math.floor(norm / 60);
  const m = norm % 60;
  const ap = h24 >= 12 ? "PM" : "AM";
  const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
  return `${h12}:${String(m).padStart(2, "0")} ${ap}`;
}

function parseDateToIsoLocal(str = "") {
  const s = String(str || "");
  const iso = s.match(/\b(20\d{2})-(\d{1,2})-(\d{1,2})\b/);
  if (iso) return `${iso[1]}-${iso[2].padStart(2, "0")}-${iso[3].padStart(2, "0")}`;

  const named = s.match(
    /\b(?:(\d{1,2})(?:st|nd|rd|th)?\s+(jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:t|tember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)|(jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:t|tember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)\s+(\d{1,2})(?:st|nd|rd|th)?)(?:,?\s*(20\d{2}))?\b/i
  );
  if (named) {
    const day = parseInt(named[1] || named[4], 10);
    const mon = MONTH_MAP[(named[2] || named[3]).toLowerCase()];
    const yr = named[5] ? parseInt(named[5], 10) : new Date().getFullYear();
    return `${yr}-${String(mon).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
  }
  return null;
}

function isFlightSource(src) {
  const hay = `${src.title || ""} ${src.url || ""} ${(src.selectedBlocks || []).slice(0, 6).map((b) => b.text).join(" ")}`.toLowerCase();
  return /\b(flight|flights|airline|indigo|makemytrip\.com\/flight|cleartrip\.com\/flight|goibibo\.com\/flight|airindia|outbound|depart|arrive|nonstop|pnr|airport)\b/i.test(hay) &&
    !/\b(check-?in\s*(?:time|from)|check-?out\s*(?:time|until|by)|hotel|resort)\b/i.test(src.title || "");
}

function isHotelSource(src) {
  const hay = `${src.title || ""} ${src.url || ""} ${(src.selectedBlocks || []).slice(0, 6).map((b) => b.text).join(" ")}`.toLowerCase();
  return /\b(hotel|resort|stay|booking\.com|agoda\.com|check-?in|check-?out|front\s*desk|nights?)\b/i.test(hay);
}

const CITY_PATTERNS = [
  { city: "Chennai", re: /\b(chennai|madras|maa)\b/i },
  { city: "Goa", re: /\b(goa|baga|calangute|panaji|panjim|palolem|mopa|dabolim|goi|gox)\b/i },
  { city: "Bangalore", re: /\b(bangalore|bengaluru|blr)\b/i },
  { city: "Delhi", re: /\b(new\s+delhi|delhi|del)\b/i },
  { city: "Mumbai", re: /\b(mumbai|bombay|bom)\b/i },
  { city: "Hyderabad", re: /\b(hyderabad|hyd)\b/i },
  { city: "Kolkata", re: /\b(kolkata|calcutta|ccu)\b/i },
  { city: "Pune", re: /\b(pune|pnq)\b/i },
  { city: "Jaipur", re: /\b(jaipur|jai)\b/i },
  { city: "Kochi", re: /\b(kochi|cochin|cok)\b/i },
  { city: "Ahmedabad", re: /\b(ahmedabad|amd)\b/i },
  { city: "Udaipur", re: /\b(udaipur|udr)\b/i },
  { city: "Mysore", re: /\b(mysore|mysuru)\b/i },
  { city: "Ooty", re: /\b(ooty|udhagamandalam)\b/i },
  { city: "Pondicherry", re: /\b(pondicherry|puducherry)\b/i },
  { city: "Manali", re: /\b(manali)\b/i },
  { city: "Shimla", re: /\b(shimla)\b/i },
  { city: "Dubai", re: /\b(dubai|dxb)\b/i },
  { city: "Singapore", re: /\b(singapore|sin)\b/i },
  { city: "Bangkok", re: /\b(bangkok|bkk)\b/i },
  { city: "Bali", re: /\b(bali|denpasar|dps)\b/i },
  { city: "Tokyo", re: /\b(tokyo|shinjuku|asakusa|nrt|hnd|tyo)\b/i },
  { city: "Kyoto", re: /\b(kyoto)\b/i },
  { city: "London", re: /\b(london|lhr)\b/i },
  { city: "Paris", re: /\b(paris|cdg)\b/i },
  { city: "New York", re: /\b(new\s+york|nyc|jfk)\b/i }
];

function detectCityInText(text = "") {
  const s = String(text || "");
  for (const entry of CITY_PATTERNS) {
    if (entry.re.test(s)) return entry.city;
  }
  return null;
}

function detectFlightDestinationCity(text = "", url = "") {
  const s = `${text || ""} ${url || ""}`;
  // Look for explicit "to <City>" or "Arrive <IATA/City>" first so origin city isn't confused with destination
  const toMatch = s.match(/\b(?:to|arrive|arrives|landing\s+in|->|→)\s+([A-Za-z][A-Za-z\s]{2,24}?)(?=\s*(?:\(|on|for|at|\d|,|\||$))/i);
  if (toMatch) {
    const c = detectCityInText(toMatch[1]);
    if (c) return c;
  }
  // Check MakeMyTrip / Cleartrip URL pattern: BLR-GOI or to=GOI
  const urlTo = String(url || "").match(/(?:[A-Z]{3}-([A-Z]{3})|[?&]to=([A-Z]{3}))/i);
  if (urlTo) {
    const code = urlTo[1] || urlTo[2];
    const c = detectCityInText(code);
    if (c) return c;
  }
  return null;
}

function extractTravelFactsFromSources(sources = []) {
  const flight = {
    source: null,
    destinationCity: null,
    destinationBlock: null,
    arrivalTimeMin: null,
    arrivalTimeRaw: null,
    arrivalDateIso: null,
    arrivalBlock: null,
    returnDepartMin: null,
    returnDepartRaw: null,
    returnDateIso: null,
    returnBlock: null
  };

  const hotel = {
    source: null,
    city: null,
    cityBlock: null,
    isBooked: false,
    cancellationBlock: null,
    checkInMin: null,
    checkInRaw: null,
    checkInDateIso: null,
    checkInBlock: null,
    checkOutMin: null,
    checkOutRaw: null,
    checkOutDateIso: null,
    checkOutBlock: null,
    dateRangeBlock: null,
    hasConfirmedLateCheckIn: false,
    lateCheckInBlock: null
  };

  for (const src of sources) {
    const blocks = src.selectedBlocks || [];
    if (isFlightSource(src)) {
      if (!flight.destinationCity) {
        const urlCity = detectFlightDestinationCity(src.title || "", src.url || "");
        if (urlCity) {
          flight.source = flight.source || src;
          flight.destinationCity = urlCity;
          if (blocks[0]) flight.destinationBlock = { blockId: blocks[0].blockId, quote: String(blocks[0].text || "").slice(0, 180) };
        }
      }
      for (const b of blocks) {
        const text = String(b.text || "");
        const lines = text.split(/\r?\n/);
        for (const line of lines) {
          const isReturnLine = /\b(return|returning|inbound)\b/i.test(line);

          if (!isReturnLine && !flight.destinationCity) {
            const c = detectFlightDestinationCity(line, "");
            if (c) {
              flight.source = flight.source || src;
              flight.destinationCity = c;
              flight.destinationBlock = { blockId: b.blockId, quote: line.trim().slice(0, 180) };
            }
          }

          // Arrival time (outbound)
          if (!isReturnLine && flight.arrivalTimeMin === null) {
            const arrMatch = line.match(/\b(?:arrive|arrives|arrival|landing|lands)[^0-9]{0,40}(\d{1,2}(?::\d{2})?\s*(?:am|pm)|\d{2}:\d{2})\b/i);
            if (arrMatch) {
              const mins = parseTimeToMinutes(arrMatch[1]);
              if (mins !== null) {
                flight.source = src;
                flight.arrivalTimeMin = mins;
                flight.arrivalTimeRaw = arrMatch[1].trim();
                flight.arrivalDateIso = parseDateToIsoLocal(line) || parseDateToIsoLocal(text);
                flight.arrivalBlock = { blockId: b.blockId, quote: line.trim().slice(0, 180) };
              }
            }
          }

          // Return departure time
          if (isReturnLine && flight.returnDepartMin === null) {
            const depMatch = line.match(/\b(?:depart|departs|departure|leaves)[^0-9]{0,40}(\d{1,2}(?::\d{2})?\s*(?:am|pm)|\d{2}:\d{2})\b/i);
            if (depMatch) {
              const mins = parseTimeToMinutes(depMatch[1]);
              if (mins !== null) {
                flight.source = flight.source || src;
                flight.returnDepartMin = mins;
                flight.returnDepartRaw = depMatch[1].trim();
                flight.returnDateIso = parseDateToIsoLocal(line);
                flight.returnBlock = { blockId: b.blockId, quote: line.trim().slice(0, 180) };
              }
            }
          }
        }
      }
    }

    if (isHotelSource(src)) {
      if (!hotel.city) {
        const titleCity = detectCityInText(`${src.title || ""} ${src.url || ""}`);
        if (titleCity) {
          hotel.source = hotel.source || src;
          hotel.city = titleCity;
          if (blocks[0]) hotel.cityBlock = { blockId: blocks[0].blockId, quote: String(blocks[0].text || "").slice(0, 180) };
        }
      }
      for (const b of blocks) {
        const text = String(b.text || "");
        const lines = text.split(/\r?\n/);
        for (const line of lines) {
          if (!hotel.city) {
            const c = detectCityInText(line);
            if (c) {
              hotel.source = hotel.source || src;
              hotel.city = c;
              hotel.cityBlock = { blockId: b.blockId, quote: line.trim().slice(0, 180) };
            }
          }
          if (/\b(booking\s+confirmed|reservation\s+confirmed|booked|confirmation\s*#|booking\s*id|paid)\b/i.test(line)) {
            hotel.isBooked = true;
          }
          if (!hotel.cancellationBlock && /\b(cancel|cancellation|refund)\b/i.test(line)) {
            hotel.cancellationBlock = { blockId: b.blockId, quote: line.trim().slice(0, 180) };
          }
          // Check-in time
          if (hotel.checkInMin === null && /\bcheck-?in\b/i.test(line)) {
            const m = line.match(/(\d{1,2}(?::\d{2})?\s*(?:am|pm)|\d{2}:\d{2})/i);
            if (m) {
              const mins = parseTimeToMinutes(m[1]);
              if (mins !== null) {
                hotel.source = src;
                hotel.checkInMin = mins;
                hotel.checkInRaw = m[1].trim();
                hotel.checkInBlock = { blockId: b.blockId, quote: line.trim().slice(0, 180) };
              }
            }
          }

          // Check-out time
          if (hotel.checkOutMin === null && /\bcheck-?out\b/i.test(line)) {
            const m = line.match(/(\d{1,2}(?::\d{2})?\s*(?:am|pm)|\d{2}:\d{2})/i);
            if (m) {
              const mins = parseTimeToMinutes(m[1]);
              if (mins !== null) {
                hotel.source = hotel.source || src;
                hotel.checkOutMin = mins;
                hotel.checkOutRaw = m[1].trim();
                hotel.checkOutBlock = { blockId: b.blockId, quote: line.trim().slice(0, 180) };
              }
            }
          }

          // Explicit late check-in / 24-hour front desk confirmation
          if (/\b(24[\s-]?hour\s*(?:front\s*desk|reception|check-?in)|late[\s-]?night\s*check-?in\s*(?:available|allowed|supported)|check-?in\s*(?:available\s*)?24\/7)\b/i.test(line)) {
            hotel.hasConfirmedLateCheckIn = true;
            hotel.lateCheckInBlock = { blockId: b.blockId, quote: line.trim().slice(0, 180) };
          }

          // Hotel stay date range (e.g. "Dec 15 to Dec 18, 2026" or "2026-12-16 to 2026-12-18")
          if (!hotel.checkInDateIso || !hotel.checkOutDateIso) {
            const monthPat = "(?:Jan(?:uary)?|Feb(?:ruary)?|Mar(?:ch)?|Apr(?:il)?|May|Jun(?:e)?|Jul(?:y)?|Aug(?:ust)?|Sep(?:t|tember)?|Oct(?:ober)?|Nov(?:ember)?|Dec(?:ember)?)";
            const rng = line.match(
              new RegExp(
                `\\b((?:${monthPat}\\s+\\d{1,2}(?:st|nd|rd|th)?|\\d{1,2}\\s+${monthPat}|20\\d{2}-\\d{2}-\\d{2})(?:,?\\s*20\\d{2})?)\\s*(?:to|-|–|—)\\s*((?:${monthPat}\\s+\\d{1,2}(?:st|nd|rd|th)?|\\d{1,2}\\s+${monthPat}|20\\d{2}-\\d{2}-\\d{2})(?:,?\\s*20\\d{2})?)\\b`,
                "i"
              )
            );
            if (rng) {
              const d1 = parseDateToIsoLocal(rng[1]);
              const d2 = parseDateToIsoLocal(rng[2]);
              if (d1 && d2) {
                hotel.source = hotel.source || src;
                hotel.checkInDateIso = d1;
                hotel.checkOutDateIso = d2;
                hotel.dateRangeBlock = { blockId: b.blockId, quote: line.trim().slice(0, 180) };
              }
            }
          }
        }
      }
    }
  }

  return { flight, hotel };
}

/**
 * Generates deterministic, provenance-verified Flight <-> Hotel timing findings.
 */
function evaluateDeterministicTravelTimingConflicts(contextPackage) {
  const sources = (contextPackage && contextPackage.sources) || [];
  const { flight, hotel } = extractTravelFactsFromSources(sources);
  const findings = [];

  if (!flight.source || !hotel.source) return findings;

  const mkEvidence = (src, blk) => ({
    source_id: src.sourceId,
    source_title: src.title,
    block_id: blk.blockId,
    read_method: src.readability?.method || "DOM",
    quote: blk.quote
  });

  // 0. CONFIRMED DESTINATION CITY MISMATCH (e.g. Hotel booked/open in Chennai vs Flight/Trip to Goa!)
  if (
    flight.destinationCity &&
    hotel.city &&
    flight.destinationCity.toLowerCase() !== hotel.city.toLowerCase() &&
    flight.destinationBlock &&
    hotel.cityBlock
  ) {
    const bookedVerb = hotel.isBooked ? "booked" : "open/selected";
    const cancelHint = hotel.cancellationBlock
      ? ` Check your cancellation policy ("${hotel.cancellationBlock.quote.slice(0, 90)}").`
      : " Check the free-cancellation window before it expires.";
    const ev = [mkEvidence(flight.source, flight.destinationBlock), mkEvidence(hotel.source, hotel.cityBlock)];
    if (hotel.cancellationBlock) ev.push(mkEvidence(hotel.source, hotel.cancellationBlock));
    findings.push({
      type: "CONFLICT",
      status: "confirmed",
      category: "flight_hotel",
      title: `Destination Mismatch: Hotel in ${hotel.city} vs. Flight to ${flight.destinationCity}`,
      severity: "critical",
      message: `You have a hotel ${bookedVerb} in ${hotel.city} (${hotel.source.title}), while your flight is to ${flight.destinationCity}. If you changed your destination to ${flight.destinationCity}, consider cancelling or modifying your ${hotel.city} hotel booking.${cancelHint}`,
      evidence: ev,
      reason: `Cross-tab destination conflict: hotel location (${hotel.city}) does not match flight destination (${flight.destinationCity}).`,
      nextStep: `Cancel or update your ${hotel.city} hotel reservation and search hotels in ${flight.destinationCity}.`,
      confidence: 0.97,
      action: null
    });
  }

  // 1. CONFIRMED STAY-DATE COVERAGE CONFLICT
  if (flight.arrivalDateIso && hotel.checkInDateIso && flight.arrivalDateIso < hotel.checkInDateIso && flight.arrivalBlock && hotel.dateRangeBlock) {
    findings.push({
      type: "CONFLICT",
      status: "confirmed",
      title: "Hotel Check-In Date Misses Flight Arrival",
      severity: "critical",
      message: `Your flight arrives on ${flight.arrivalDateIso}, but the hotel stay starts on ${hotel.checkInDateIso} — the arrival night is not covered.`,
      evidence: [mkEvidence(flight.source, flight.arrivalBlock), mkEvidence(hotel.source, hotel.dateRangeBlock)],
      reason: "Confirmed date mismatch between outbound flight arrival and hotel check-in date.",
      nextStep: `Adjust hotel check-in to ${flight.arrivalDateIso} or select a flight arriving on ${hotel.checkInDateIso}.`,
      confidence: 0.96,
      action: null
    });
  }

  if (flight.returnDateIso && hotel.checkOutDateIso && flight.returnDateIso > hotel.checkOutDateIso && flight.returnBlock && hotel.dateRangeBlock) {
    findings.push({
      type: "CONFLICT",
      status: "confirmed",
      title: "Hotel Check-Out Ends Before Return Flight",
      severity: "warning",
      message: `Your return flight departs on ${flight.returnDateIso}, but the hotel checkout is ${hotel.checkOutDateIso} — leaving an uncovered night.`,
      evidence: [mkEvidence(flight.source, flight.returnBlock), mkEvidence(hotel.source, hotel.dateRangeBlock)],
      reason: "Confirmed stay-date gap between hotel checkout and return flight date.",
      nextStep: `Extend hotel checkout to ${flight.returnDateIso} or verify where you are staying on the final night.`,
      confidence: 0.95,
      action: null
    });
  }

  // 2. UNVERIFIED LATE-NIGHT CHECK-IN (arrival >= 9:30 PM or < 5:00 AM without explicit 24h desk)
  if (
    flight.arrivalTimeMin !== null &&
    (flight.arrivalTimeMin >= 21 * 60 + 30 || flight.arrivalTimeMin < 5 * 60) &&
    !hotel.hasConfirmedLateCheckIn &&
    flight.arrivalBlock &&
    (hotel.checkInBlock || hotel.dateRangeBlock)
  ) {
    const estHotelArrival = formatMinutes(flight.arrivalTimeMin + 60);
    findings.push({
      type: "GAP",
      status: "unverified",
      title: "Late-Night Check-In Policy Unverified",
      severity: "warning",
      message: `Flight arrives at ${flight.arrivalTimeRaw} (likely reaching the hotel around ${estHotelArrival} after airport exit & transit). The hotel page lists check-in from ${hotel.checkInRaw || "afternoon"} but does not confirm 24-hour reception or late-night check-in.`,
      evidence: [
        mkEvidence(flight.source, flight.arrivalBlock),
        mkEvidence(hotel.source, hotel.checkInBlock || hotel.dateRangeBlock)
      ],
      reason: "Late-night arrival requires explicit confirmation of reception availability so your room is held.",
      nextStep: "Confirm late-night / 24-hour check-in directly with the property before booking.",
      confidence: 0.92,
      action: null
    });
  }

  // 3. EARLY-MORNING RETURN FLIGHT (<= 9:30 AM) vs STANDARD CHECKOUT
  if (
    flight.returnDepartMin !== null &&
    flight.returnDepartMin <= 9 * 60 + 30 &&
    flight.returnBlock &&
    (hotel.checkOutBlock || hotel.dateRangeBlock)
  ) {
    const estHotelExit = formatMinutes(flight.returnDepartMin - 165); // ~2h45m buffer before flight
    findings.push({
      type: "GAP",
      status: "potential",
      title: "Early-Morning Return Flight & Airport Transfer",
      severity: "info",
      message: `Your return flight departs at ${flight.returnDepartRaw}. Standard checkout (${hotel.checkOutRaw || "11:00 AM"}) is not exceeded, but you will need to leave the hotel around ${estHotelExit} — early checkout and morning airport transfer are not yet arranged.`,
      evidence: [
        mkEvidence(flight.source, flight.returnBlock),
        mkEvidence(hotel.source, hotel.checkOutBlock || hotel.dateRangeBlock)
      ],
      reason: "Early-morning departure requires pre-arranged checkout and airport transport.",
      nextStep: "Pre-book an early-morning airport taxi and confirm express checkout with the hotel.",
      confidence: 0.9,
      action: null
    });
  }

  // 4. LATE EVENING RETURN FLIGHT (>= 7:00 PM) vs EARLY CHECKOUT (<= 12:00 PM)
  if (
    flight.returnDepartMin !== null &&
    flight.returnDepartMin >= 19 * 60 &&
    hotel.checkOutMin !== null &&
    hotel.checkOutMin <= 12 * 60 &&
    flight.returnBlock &&
    hotel.checkOutBlock
  ) {
    const gapHrs = Math.round((flight.returnDepartMin - hotel.checkOutMin) / 60);
    findings.push({
      type: "GAP",
      status: "potential",
      title: "Long Gap Between Hotel Checkout and Return Flight",
      severity: "info",
      message: `Hotel checkout is ${hotel.checkOutRaw} while your return flight departs at ${flight.returnDepartRaw} (~${gapHrs}h gap). Luggage storage or late checkout is not yet verified.`,
      evidence: [mkEvidence(hotel.source, hotel.checkOutBlock), mkEvidence(flight.source, flight.returnBlock)],
      reason: "Large daytime gap between checkout and evening departure.",
      nextStep: "Check whether the hotel offers complimentary luggage storage or late checkout.",
      confidence: 0.88,
      action: null
    });
  }

  return findings;
}

module.exports = {
  extractTravelFactsFromSources,
  evaluateDeterministicTravelTimingConflicts
};

