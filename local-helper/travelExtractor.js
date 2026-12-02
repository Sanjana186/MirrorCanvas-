/**
 * MirrorCanvas Stage 4 — Structured Travel Information Extractor & NL Shortlist/Selection Parser
 *
 * Extracts real flight options, hotel options, and attractions from open tile text/blocks
 * with strict source provenance (sourceId, sourceTitle, verbatim quote).
 * - NEVER fabricates prices, times, check-in policies, or locations.
 * - Unknown fields stay null/unverified.
 * - Generic across airlines, hotels, and destinations.
 */

const AIRLINE_RE = /\b(IndiGo|Air\s*India|Akasa\s*Air|SpiceJet|Vistara|AirAsia|Emirates|Etihad|Qatar\s*Airways|Singapore\s*Airlines|ANA|JAL|Japan\s*Airlines|Lufthansa|British\s*Airways|Delta|United|American\s*Airlines|KLM|Air\s*France|Thai\s*Airways)\b/i;
const FLIGHT_NUM_RE = /\b([A-Z0-9]{2}[-\s]?\d{2,4})\b/;
const PRICE_RE = /(?:₹|Rs\.?\s*|INR\s*|\$|€|£)\s*[\d,]+(?:\.\d{2})?/i;
const TIME_RE = /\b(\d{1,2}(?::\d{2})?\s*(?:AM|PM)|(?:[01]?\d|2[0-3]):[0-5]\d)\b/gi;
const DATE_RE = /\b(?:(?:Jan(?:uary)?|Feb(?:ruary)?|Mar(?:ch)?|Apr(?:il)?|May|Jun(?:e)?|Jul(?:y)?|Aug(?:ust)?|Sep(?:t|tember)?|Oct(?:ober)?|Nov(?:ember)?|Dec(?:ember)?)\s+\d{1,2}(?:st|nd|rd|th)?(?:,?\s*20\d{2})?|\d{1,2}\s+(?:Jan(?:uary)?|Feb(?:ruary)?|Mar(?:ch)?|Apr(?:il)?|May|Jun(?:e)?|Jul(?:y)?|Aug(?:ust)?|Sep(?:t|tember)?|Oct(?:ober)?|Nov(?:ember)?|Dec(?:ember)?)(?:,?\s*20\d{2})?|20\d{2}-\d{2}-\d{2})\b/i;

function getTileLines(tile) {
  const raw = [];
  if (Array.isArray(tile.blocks) && tile.blocks.length > 0) {
    for (const b of tile.blocks) {
      if (b && b.text) raw.push(...String(b.text).split(/\r?\n/));
    }
  } else if (tile.text) {
    raw.push(...String(tile.text).split(/\r?\n/));
  }
  return raw.map((l) => l.trim()).filter((l) => l.length >= 6);
}

function classifyTileDomain(tile) {
  const hay = `${tile.title || ""} ${tile.url || ""} ${(tile.text || "").slice(0, 600)}`.toLowerCase();
  const isFlight =
    /\b(makemytrip\.com\/flight|cleartrip\.com\/flight|goibibo\.com\/flight|goindigo\.in|airindia\.com|google\.com\/travel\/flights|outbound\s+flight|return\s+flight|nonstop|flight\s+results?)\b/i.test(hay) ||
    (AIRLINE_RE.test(hay) && /\b(depart|arrive|blr|goi|gox|del|bom|hyd|maa|nrt|lhr|dxb)\b/i.test(hay));
  const isHotel =
    /\b(booking\.com|agoda\.com|makemytrip\.com\/hotels|airbnb|check-?in\s*(?:time|from)|check-?out\s*(?:time|until|by)|resort|hotel|nights?)\b/i.test(hay) &&
    !isFlight;
  const isItinerary =
    /\b(wikivoyage|tripadvisor|lonelyplanet|things\s+to\s+do|attractions?|places\s+to\s+visit|visiting\s+hours?|fort|beach|temple|museum|palace|sanctuary|waterfall)\b/i.test(hay) &&
    !isFlight &&
    !isHotel;
  return { isFlight, isHotel, isItinerary };
}

function extractFlightsFromTile(tile) {
  const lines = getTileLines(tile);
  const flights = [];
  const seen = new Set();

  for (const line of lines) {
    const airlineM = line.match(AIRLINE_RE);
    const numM = line.match(/\b(6E|AI|QP|SG|UK|IX|NH|JL|EK|SQ|QR|BA|LH)[-\s]?(\d{2,4})\b/i);
    const times = line.match(TIME_RE) || [];
    if (!airlineM && !numM) continue;
    if (times.length === 0 && !numM) continue;

    const airline = airlineM ? airlineM[1].replace(/\s+/g, " ").trim() : numM ? numM[1].toUpperCase() : "Flight";
    const flightNumber = numM ? `${numM[1].toUpperCase()}-${numM[2]}` : null;
    const isReturn = /\b(return|returning|inbound)\b/i.test(line);

    const depMatch = line.match(/\b(?:depart|departs|dep)[^0-9]{0,28}(\d{1,2}(?::\d{2})?\s*(?:am|pm)|\d{2}:\d{2})\b/i);
    const arrMatch = line.match(/\b(?:arrive|arrives|arr|lands?)[^0-9]{0,28}(\d{1,2}(?::\d{2})?\s*(?:am|pm)|\d{2}:\d{2})\b/i);

    const departTime = depMatch ? depMatch[1].trim() : times[0] ? times[0].trim() : null;
    const arriveTime = arrMatch ? arrMatch[1].trim() : times[1] ? times[1].trim() : null;
    const dateM = line.match(DATE_RE);
    const priceM = line.match(PRICE_RE);
    const iatas = [...new Set((line.match(/\b(BLR|GOI|GOX|DEL|BOM|HYD|MAA|CCU|PNQ|JAI|COK|AMD|DXB|SIN|BKK|LHR|CDG|NRT|HND|TYO|NYC|SFO)\b/g) || []))];

    const label = [airline, flightNumber, arriveTime ? `arr ${arriveTime}` : departTime ? `dep ${departTime}` : null]
      .filter(Boolean)
      .join(" ");
    const sig = label.toLowerCase();
    if (seen.has(sig)) continue;
    seen.add(sig);

    flights.push({
      label,
      airline,
      flightNumber,
      isReturn,
      departAirport: iatas[0] || null,
      arriveAirport: iatas[1] || null,
      departDate: !isReturn && dateM ? dateM[0].trim() : null,
      departTime: !isReturn ? departTime : null,
      arriveDate: !isReturn && dateM ? dateM[0].trim() : null,
      arriveTime: !isReturn ? arriveTime : null,
      returnDate: isReturn && dateM ? dateM[0].trim() : null,
      returnDepartTime: isReturn ? departTime : null,
      price: priceM ? priceM[0].trim() : null,
      status: "inferred",
      sourceId: tile.tileId || tile.id || "board",
      sourceTitle: tile.title || tile.url || "Flight tile",
      quote: line.slice(0, 200)
    });
  }

  return flights.slice(0, 8);
}

function extractHotelsFromTile(tile) {
  const lines = getTileLines(tile);
  const fullText = lines.join("\n");
  if (!fullText) return [];

  // Derive hotel name from title or first strong property line
  const cleanTitle = String(tile.title || "")
    .replace(/\s*[—\-|:]\s*(Booking\.com|Agoda|MakeMyTrip|Hotels?|Goa|India).*$/i, "")
    .trim();
  const propLine = lines.find((l) => /\b(resort|hotel|villa|inn|suites|retreat|palace|lodge|residency|hostel|homestay)\b/i.test(l) && l.length <= 140);
  const nameFromLine = propLine ? propLine.split(/[—\-|(]/)[0].trim() : "";
  const name = (nameFromLine && nameFromLine.length >= 4 && nameFromLine.length <= 72)
    ? nameFromLine
    : (cleanTitle && !/search\s*results|hotels\s+in/i.test(cleanTitle) ? cleanTitle : null);

  if (!name) return [];

  const checkInM = fullText.match(/\bcheck-?in[^0-9\n]{0,24}(\d{1,2}(?::\d{2})?\s*(?:am|pm)|\d{2}:\d{2})/i);
  const checkOutM = fullText.match(/\bcheck-?out[^0-9\n]{0,24}(\d{1,2}(?::\d{2})?\s*(?:am|pm)|\d{2}:\d{2})/i);
  const areaM = fullText.match(/\b(?:location|area|located\s+in|near)[:\s]+([A-Za-z][A-Za-z0-9\s,.-]{3,60}?)(?:\n|\(|approx|$)/i) ||
    (propLine && propLine.match(/[—\-]\s*([A-Za-z][A-Za-z\s,]{3,40}?)(?:\(|$)/));
  const priceM = fullText.match(PRICE_RE);
  const has24hDesk = /\b(24[\s-]?hour\s*(?:front\s*desk|reception|check-?in)|late[\s-]?night\s*check-?in\s*(?:available|allowed|supported)|check-?in\s*(?:available\s*)?24\/7)\b/i.test(fullText);

  const quoteParts = [];
  if (propLine) quoteParts.push(propLine.slice(0, 100));
  const ciLine = lines.find((l) => /\bcheck-?in\b/i.test(l));
  if (ciLine && ciLine !== propLine) quoteParts.push(ciLine.slice(0, 80));

  return [
    {
      label: name,
      name,
      area: areaM ? areaM[1].trim().replace(/,\s*$/, "") : null,
      checkInTime: checkInM ? checkInM[1].trim() : null,
      checkOutTime: checkOutM ? checkOutM[1].trim() : null,
      lateCheckInConfirmed: has24hDesk ? true : null, // NEVER assume true unless explicitly stated!
      price: priceM ? priceM[0].trim() : null,
      status: "inferred",
      sourceId: tile.tileId || tile.id || "board",
      sourceTitle: tile.title || tile.url || "Hotel tile",
      quote: (quoteParts.join(" | ") || lines[0] || name).slice(0, 200)
    }
  ];
}

function extractAttractionsFromTile(tile) {
  const lines = getTileLines(tile);
  const attractions = [];
  const seen = new Set();

  for (const line of lines) {
    const placeM =
      line.match(
        /\b((?:Fort|Basilica\s+of|Church\s+of|Temple\s+of|Palace\s+of|Museum\s+of|Mount|Lake)\s+[A-Z][A-Za-z']+(?:\s+[A-Z][A-Za-z']+){0,3})\b/
      ) ||
      line.match(
        /\b([A-Z][A-Za-z']+(?:\s+[A-Z][A-Za-z']+){0,3}\s+(?:Fort|Beach|Temple|Church|Basilica|Palace|Museum|Falls|Waterfalls?|Sanctuary|Market|Island|Park|Lake|Garden|Tower|Shrine|Castle|Citadel|Chapel))\b/
      );
    if (!placeM) continue;
    const name = placeM[1].trim();
    const sig = name.toLowerCase();
    if (seen.has(sig)) continue;
    seen.add(sig);

    const hoursM = line.match(/\b(\d{1,2}(?::\d{2})?\s*(?:am|pm)\s*(?:to|-|–|—)\s*\d{1,2}(?::\d{2})?\s*(?:am|pm))\b/i);
    const closedM = line.match(/\bclosed\s+(?:on\s+)?(mondays?|tuesdays?|wednesdays?|thursdays?|fridays?|saturdays?|sundays?|weekends?)\b/i);
    const resM = /\b(advance\s+reservation|booking\s+required|tickets?\s+in\s+advance|prior\s+booking)\b/i.test(line);
    const areaM = line.match(/\b(?:in|at|near)\s+([A-Z][A-Za-z\s]{2,28}?)(?=[,.;(]|$)/);

    attractions.push({
      name,
      area: areaM ? areaM[1].trim() : null,
      visitingHours: hoursM ? hoursM[1].trim() : null,
      closedDays: closedM ? [closedM[1].trim()] : [],
      reservationRequired: resM ? true : null,
      status: "inferred",
      sourceId: tile.tileId || tile.id || "board",
      sourceTitle: tile.title || tile.url || "Travel guide",
      quote: line.slice(0, 200)
    });
    if (attractions.length >= 10) break;
  }

  return attractions;
}

function extractStructuredTravelItems(tiles = []) {
  const result = { flights: [], hotels: [], attractions: [] };
  for (const tile of Array.isArray(tiles) ? tiles : []) {
    if (!tile) continue;
    const kind = classifyTileDomain(tile);
    if (kind.isFlight) result.flights.push(...extractFlightsFromTile(tile));
    if (kind.isHotel) result.hotels.push(...extractHotelsFromTile(tile));
    if (kind.isItinerary) result.attractions.push(...extractAttractionsFromTile(tile));
  }
  return result;
}

function scoreCandidateMatch(msgLow, candidateText) {
  const tokens = String(candidateText || "")
    .toLowerCase()
    .replace(/[^a-z0-9:]+/g, " ")
    .split(/\s+/)
    .filter((w) => w.length >= 2);
  let hits = 0;
  for (const tok of new Set(tokens)) {
    if (msgLow.includes(tok)) hits += tok.length >= 4 || /\d/.test(tok) ? 2 : 1;
  }
  return hits;
}

/**
 * Parses natural-language shortlisting, selection, replacement, or itinerary-add commands from Side Chat:
 * - "Shortlist the 11 PM IndiGo flight"
 * - "Select Sea Breeze Resort"
 * - "Switch to the 2 PM Air India flight"
 * - "Add Fort Aguada to my itinerary"
 */
function parseShortlistOrSelectionCommand(userMsg = "", extracted = { flights: [], hotels: [], attractions: [] }) {
  const msg = String(userMsg || "").trim();
  if (!msg) return null;

  const isBookedStmt = /\b(i\s+booked|we\s+booked|already\s+booked|have\s+booked|reserved\s+(?:a\s+)?(?:hotel|flight|room))\b/i.test(msg);
  const isSelect =
    isBookedStmt ||
    /\b(select|pick|choose|go\s+with|lock\s+in|confirm|switch\s+(?:(?:my\s+)?(?:flight|hotel)\s+)?to|change\s+(?:my\s+)?(?:flight|hotel)\s+to|replace\s+(?:my\s+)?(?:flight|hotel)\s+with)\b/i.test(msg);
  const isShortlist = /\b(shortlist|save|bookmark|keep|add\s+.+\s+to\s+(?:my\s+)?(?:trip|shortlist|itinerary|plan))\b/i.test(msg);
  if (!isSelect && !isShortlist) return null;

  // Never confuse booking/payment requests with selection
  if (/\b(pay\s+now|complete\s+payment|checkout|enter\s+card)\b/i.test(msg)) return null;

  const low = msg.toLowerCase();
  const isFlightCmd = /\b(flight|indigo|air\s*india|akasa|spicejet|vistara|6e|ai-|qp-|am|pm)\b/i.test(msg) && !/\b(hotel|resort|villa|stay|itinerary|fort|beach|temple|museum)\b/i.test(msg);
  const isHotelCmd =
    (/\b(hotel|resort|villa|stay|inn|suites|retreat|palace|lodge|hostel|homestay|taj|itc|marriott|hilton|hyatt|oberoi|radisson|novotel|leela)\b/i.test(msg) ||
      (isBookedStmt && !isFlightCmd)) &&
    !/\b(itinerary|places\s+to\s+visit)\b/i.test(msg);
  const isItineraryCmd = /\b(itinerary|visit|attraction|fort|beach|temple|church|museum|waterfall|palace|sanctuary)\b/i.test(msg) && !isHotelCmd && !isFlightCmd;

  if (isFlightCmd) {
    // Try matching an actual extracted flight from open board tiles first!
    let best = null;
    let bestScore = 0;
    for (const f of extracted.flights || []) {
      const s = scoreCandidateMatch(low, `${f.airline} ${f.flightNumber || ""} ${f.departTime || ""} ${f.arriveTime || ""} ${f.price || ""}`);
      if (s > bestScore) {
        bestScore = s;
        best = f;
      }
    }

    if (best && bestScore >= 2) {
      return {
        matched: true,
        category: "flight",
        select: isSelect,
        isReplacement: /\b(switch|change|replace)\b/i.test(msg),
        option: { ...best, status: isSelect ? "confirmed" : "inferred" }
      };
    }

    // Fallback: user stated flight details directly in Side Chat (honest provenance = "user")
    const airlineM = msg.match(AIRLINE_RE);
    const numM = msg.match(/\b(6E|AI|QP|SG|UK|IX|NH|JL|EK|SQ)[-\s]?(\d{2,4})\b/i);
    const times = msg.match(TIME_RE) || [];
    const airline = airlineM ? airlineM[1].trim() : numM ? numM[1].toUpperCase() : "Selected Flight";
    const flightNumber = numM ? `${numM[1].toUpperCase()}-${numM[2]}` : null;
    const timeVal = times[0] ? times[0].trim() : null;
    const isArrive = /\b(arriv|land)/i.test(msg) || (!/\b(depart|leav)/i.test(msg) && Boolean(timeVal));

    return {
      matched: true,
      category: "flight",
      select: isSelect,
      isReplacement: /\b(switch|change|replace)\b/i.test(msg),
      option: {
        label: [airline, flightNumber, timeVal ? `(${isArrive ? "arr" : "dep"} ${timeVal})` : null].filter(Boolean).join(" "),
        airline,
        flightNumber,
        departTime: !isArrive ? timeVal : null,
        arriveTime: isArrive ? timeVal : null,
        status: isSelect ? "confirmed" : "inferred",
        sourceId: "user",
        sourceTitle: "User chat selection",
        quote: msg.slice(0, 180)
      }
    };
  }

  if (isHotelCmd) {
    let best = null;
    let bestScore = 0;
    for (const h of extracted.hotels || []) {
      const s = scoreCandidateMatch(low, `${h.name} ${h.area || ""} ${h.price || ""}`);
      if (s > bestScore) {
        bestScore = s;
        best = h;
      }
    }

    if (best && bestScore >= 2) {
      return {
        matched: true,
        category: "hotel",
        select: isSelect,
        isReplacement: /\b(switch|change|replace)\b/i.test(msg),
        option: { ...best, status: isSelect ? "confirmed" : "inferred" }
      };
    }

    // Fallback: user stated hotel name directly in Side Chat (honest provenance = "user")
    const nameM =
      msg.match(/\b(?:booked|reserved|select|pick|choose|shortlist|save|switch\s+to|change\s+(?:my\s+)?hotel\s+to|go\s+with)\s+(?:the\s+|a\s+)?([A-Za-z0-9'&\s-]{3,60}?)(?=\s+(?:in|at|near|for|on|,|\.|$))/i) ||
      msg.match(/\b([A-Z][A-Za-z']+(?:\s+[A-Z][A-Za-z']+){0,4}\s+(?:Resort|Hotel|Villa|Suites|Inn|Retreat|Palace|Lodge|Hostel|Homestay|Grand\s+[A-Za-z]+))\b/);
    const areaM = msg.match(/\b(?:in|at|near)\s+([A-Za-z][A-Za-z\s]{2,32}?)(?=\s+(?:for|from|on|,|\.|$))/i);
    const rawName = nameM ? nameM[1].trim() : null;
    const hotelName =
      rawName && !/^(hotel|room|stay)$/i.test(rawName)
        ? rawName
        : areaM
        ? `Hotel in ${areaM[1].trim()}`
        : rawName;
    if (!hotelName) return null;

    return {
      matched: true,
      category: "hotel",
      select: isSelect,
      booked: isBookedStmt,
      isReplacement: /\b(switch|change|replace)\b/i.test(msg),
      option: {
        label: hotelName,
        name: hotelName,
        area: areaM ? areaM[1].trim() : null,
        booked: isBookedStmt,
        checkInTime: null,
        checkOutTime: null,
        lateCheckInConfirmed: null,
        status: isSelect ? "confirmed" : "inferred",
        sourceId: "user",
        sourceTitle: isBookedStmt ? "User confirmed booking" : "User chat selection",
        quote: msg.slice(0, 180)
      }
    };
  }

  if (isItineraryCmd) {
    let best = null;
    let bestScore = 0;
    for (const a of extracted.attractions || []) {
      const s = scoreCandidateMatch(low, `${a.name} ${a.area || ""}`);
      if (s > bestScore) {
        bestScore = s;
        best = a;
      }
    }
    if (best && bestScore >= 2) {
      const timeM = msg.match(TIME_RE);
      const dateM = msg.match(DATE_RE);
      return {
        matched: true,
        category: "itinerary",
        select: true,
        item: {
          ...best,
          plannedDate: dateM ? dateM[0].trim() : best.plannedDate || null,
          plannedTime: timeM ? timeM[0].trim() : best.plannedTime || null,
          status: "confirmed"
        }
      };
    }

    const addM = msg.match(/\b(?:add|include|plan\s+to\s+visit|shortlist|save)\s+(?:the\s+)?([A-Za-z0-9'\s-]{3,56}?)(?=\s+(?:to\s+(?:my\s+)?(?:itinerary|trip|plan)|on|at|for|,|\.|$))/i);
    if (!addM) return null;
    const timeM = msg.match(TIME_RE);
    const dateM = msg.match(DATE_RE);
    return {
      matched: true,
      category: "itinerary",
      select: true,
      item: {
        name: addM[1].trim(),
        plannedDate: dateM ? dateM[0].trim() : null,
        plannedTime: timeM ? timeM[0].trim() : null,
        status: "confirmed",
        sourceId: "user",
        sourceTitle: "User chat itinerary addition",
        quote: msg.slice(0, 180)
      }
    };
  }

  return null;
}

module.exports = {
  extractStructuredTravelItems,
  extractFlightsFromTile,
  extractHotelsFromTile,
  extractAttractionsFromTile,
  parseShortlistOrSelectionCommand
};
