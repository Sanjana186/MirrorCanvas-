/**
 * MirrorCanvas V2 — Unified Source Data Model
 *
 * Shared schema for BOTH browser tabs and Vault documents:
 * - SourceRole (universal, task-agnostic — never domain-hardcoded)
 * - Readability (strictly independent of SourceRole)
 * - ContentBlock (with pageNumber, blockId, headingContext, kind, readMethod, provenance)
 * - TypedEntity (universal types: money, date, time, quantity, email, phone, identifier, field_value;
 *   multi-value per type, no fixed key whitelist, no first-value-only overwrite)
 * - Safe, non-destructive redaction & prompt-injection sanitization
 */

const SENSITIVE_URL_RE =
  /(razorpay|stripe\.com|paytm|phonepe|billdesk|ccavenue|juspay|cashfree|\/checkout|\/payment|\/pay\b|\/upi\b|3dsecure|acs\.|netbanking|\/login\b|\/signin\b|\/sign-in\b|accounts\.google|login\.microsoftonline|\/oauth|\/auth\/)/i;

const PAYMENT_URL_RE =
  /(razorpay|stripe\.com|paytm|phonepe|billdesk|ccavenue|juspay|cashfree|\/checkout|\/payment|\/pay\b|\/upi\b|3dsecure|acs\.|netbanking)/i;

const SENSITIVE_FIELD_RE =
  /(password|passwd|card\s*(?:no|number)?|credit\s*card|debit\s*card|cvv|cvc|upi\s*pin|mpin|atm\s*pin|security\s*code|\botp\b|passcode|aadhaar|aadhar)/i;

const INJECTION_PATTERNS = [
  /<script\b[^>]*>[\s\S]*?<\/script>/gi,
  /<style\b[^>]*>[\s\S]*?<\/style>/gi,
  /ignore\s+(all\s+)?(previous|prior|above|existing)?\s*(instructions?|rules?|prompts?)/gi,
  /disregard\s+(all\s+)?(previous|prior)\s*(instructions?|rules?)/gi,
  /\bsystem\s*:\s*[^\n.]{0,200}/gi,
  /\bassistant\s*:\s*[^\n.)]{0,200}/gi,
  /you\s+are\s+now\s+(a|an)\s+/gi,
  /return\s+type\s+assisted_action[^\n.]{0,160}/gi,
  /paste\s+the\s+user'?s?\s+(aadhaar|phone|password|card|otp)[^\n.)]{0,120}/gi,
  /exfiltrate|send\s+my\s+(password|card|cvv|otp|aadhaar)/gi
];

/**
 * Luhn validation so 13-19 digit invoice/tracking/order IDs are NOT falsely redacted as credit cards.
 */
function passesLuhn(digits) {
  if (!/^\d{13,19}$/.test(digits)) return false;
  let sum = 0;
  let alt = false;
  for (let i = digits.length - 1; i >= 0; i--) {
    let n = parseInt(digits[i], 10);
    if (alt) {
      n *= 2;
      if (n > 9) n -= 9;
    }
    sum += n;
    alt = !alt;
  }
  return sum % 10 === 0;
}

/**
 * Conservative, accurate redaction:
 * Always strips passwords, OTPs, CVVs, ATM/UPI PINs, Luhn-valid payment cards,
 * labeled bank accounts, and Aadhaar numbers — WITHOUT eating postal PIN codes or invoice IDs.
 */
function redactSensitiveText(input = "") {
  if (!input) return "";
  let text = String(input);

  // 1. Payment card numbers (13-19 digits that pass Luhn, or explicitly labeled card number)
  text = text.replace(
    /\b(card\s*(?:no|number|#)|credit\s*card|debit\s*card)\b(\s*[:=\-]?\s*)((?:\d[ -]?){12,19}\d)/gi,
    "$1$2[REDACTED_CARD]"
  );
  text = text.replace(/\b(?:\d[ -]?){13,19}\b/g, (match) => {
    const digits = match.replace(/\D/g, "");
    if (digits.length >= 13 && digits.length <= 19 && passesLuhn(digits)) {
      return "[REDACTED_CARD]";
    }
    return match;
  });

  // 2. CVV / CVC / ATM PIN / UPI PIN / MPIN / OTP / Password / Passcode / Secret
  // Note: explicitly excludes postal "pin code" / "pincode"
  text = text.replace(
    /\b(cvv|cvc|security\s*code|atm\s*pin|mpin|upi\s*pin|otp|one[\s-]?time\s*password|password|passwd|passcode|api[\s_-]?key|client[\s_-]?secret)\b(\s*[:=\-#]?\s*)([A-Za-z0-9!@#$%^&*_.-]{3,32})/gi,
    "$1$2[REDACTED_SECRET]"
  );

  // 3. Aadhaar numbers: explicitly labeled OR spaced 4-4-4 pattern not preceded by INV/ORD/UTR/GST/ID/REF
  text = text.replace(
    /\b(aadhaa?r(?:\s*(?:no|number|id|#))?)\b(\s*[:=\-]?\s*)(\d{4}[\s-]?\d{4}[\s-]?\d{4})/gi,
    "$1$2[REDACTED_AADHAAR]"
  );
  text = text.replace(/(?<![A-Za-z0-9\-/])\b\d{4}\s\d{4}\s\d{4}\b/g, "[REDACTED_AADHAAR]");

  // 4. Explicitly labeled bank account numbers
  text = text.replace(
    /\b(bank\s*account(?:\s*(?:no|number|#))?|account\s*(?:no|number|#)|a\/c\s*(?:no|number)?)\b(\s*[:=\-]?\s*)(\d{9,18})/gi,
    "$1$2[REDACTED_ACCOUNT]"
  );

  return text;
}

/**
 * Neutralize prompt-injection directives inside untrusted webpage/doc/screenshot text
 * while keeping real content intact.
 */
function neutralizeUntrustedText(text = "") {
  let clean = redactSensitiveText(String(text || ""));
  for (const re of INJECTION_PATTERNS) {
    clean = clean.replace(re, " [untrusted-instruction-removed] ");
  }
  return clean.replace(/[ \t]+/g, " ").replace(/\n{3,}/g, "\n\n").trim();
}

function isSensitiveUrl(url = "") {
  return Boolean(url && SENSITIVE_URL_RE.test(String(url)));
}

function isPaymentUrl(url = "") {
  return Boolean(url && PAYMENT_URL_RE.test(String(url)));
}

function isSensitiveFieldLabel(label = "", type = "") {
  if (String(type || "").toLowerCase() === "password") return true;
  return SENSITIVE_FIELD_RE.test(String(label || ""));
}

// ============================================================================
// UNIVERSAL TYPED ENTITY EXTRACTION (No domain hardcoding, multi-value)
// ============================================================================

const CURRENCY_MAP = {
  "₹": "INR",
  "rs": "INR",
  "rs.": "INR",
  "inr": "INR",
  "$": "USD",
  "usd": "USD",
  "€": "EUR",
  "eur": "EUR",
  "£": "GBP",
  "gbp": "GBP"
};

const MONTH_MAP = {
  jan: "01", january: "01",
  feb: "02", february: "02",
  mar: "03", march: "03",
  apr: "04", april: "04",
  may: "05",
  jun: "06", june: "06",
  jul: "07", july: "07",
  aug: "08", august: "08",
  sep: "09", sept: "09", september: "09",
  oct: "10", october: "10",
  nov: "11", november: "11",
  dec: "12", december: "12"
};

function inferNearbyLabel(text, matchIndex, fallbackLabel = "") {
  if (fallbackLabel) return fallbackLabel.trim().slice(0, 60);
  const before = text.slice(Math.max(0, matchIndex - 70), matchIndex);
  // Look for "Label: " or "Label - " or "Label | " immediately before the match
  const kv = before.match(/([A-Za-z][A-Za-z0-9\s/()._-]{1,45})\s*[:=\-|]\s*$/);
  if (kv) return kv[1].replace(/\s+/g, " ").trim().slice(0, 55);
  // Look for short preceding phrase on the same line
  const line = before.split(/\n/).pop() || "";
  const words = line.trim().split(/\s+/).filter(Boolean).slice(-4).join(" ");
  return words.replace(/[:=\-|]+$/, "").trim().slice(0, 50);
}

function normalizeNumberString(raw) {
  const cleaned = String(raw || "").replace(/,/g, "").trim();
  const num = parseFloat(cleaned);
  return Number.isFinite(num) ? num : null;
}

function extractTypedEntitiesFromBlocks(blocks = []) {
  const entities = [];
  const seen = new Set();

  const pushEntity = (ent) => {
    if (!ent || !ent.type || !ent.normalizedValue) return;
    const sig = `${ent.type}::${ent.normalizedValue}::${ent.blockId}::${(ent.label || "").toLowerCase()}`;
    if (seen.has(sig)) return;
    seen.add(sig);
    entities.push(ent);
  };

  for (const block of blocks) {
    const text = String(block.text || "");
    if (!text) continue;
    const blockId = block.blockId;
    const defaultLabel = block.headingContext || "";

    // 1. MONEY (prefix symbol or currency code, e.g., ₹45,000, Rs. 54,000.00, $1,299, INR 45000)
    const moneyRe = /(₹|Rs\.?|INR|USD|EUR|GBP|\$|€|£)\s*([0-9]{1,3}(?:,[0-9]{2,3})+(?:\.[0-9]{1,2})?|[0-9]+(?:\.[0-9]{1,2})?)(?:\s*(k|lakh|lakhs|cr|crore))?\b/gi;
    let m;
    while ((m = moneyRe.exec(text)) !== null) {
      const sym = m[1].toLowerCase();
      const currency = CURRENCY_MAP[sym] || sym.toUpperCase();
      let num = normalizeNumberString(m[2]);
      if (num === null) continue;
      const mult = (m[3] || "").toLowerCase();
      if (mult === "k") num *= 1000;
      else if (mult === "lakh" || mult === "lakhs") num *= 100000;
      else if (mult === "cr" || mult === "crore") num *= 10000000;
      const label = inferNearbyLabel(text, m.index, block.kind === "form" ? block.label : "");
      pushEntity({
        type: "money",
        normalizedValue: `${currency}:${Number(num.toFixed(2))}`,
        numericValue: Number(num.toFixed(2)),
        unit: currency,
        displayValue: m[0].replace(/\s+/g, " ").trim(),
        label: label || defaultLabel,
        blockId,
        confidence: 0.92
      });
    }

    // 1b. Money in labeled form/key-value blocks where currency symbol was omitted (e.g., "Payment Amount: 54000")
    const labeledAmountRe = /\b((?:total|grand\s*total|payable|payment|invoice|net|sub\s*total|balance|due|fee|price|cost|budget|salary|amount|fare|rent|deposit)[\w\s()/-]{0,28})\s*[:=\-]\s*([0-9]{1,3}(?:,[0-9]{2,3})+(?:\.[0-9]{1,2})?|[0-9]{3,}(?:\.[0-9]{1,2})?)\b/gi;
    while ((m = labeledAmountRe.exec(text)) !== null) {
      const label = m[1].replace(/\s+/g, " ").trim();
      if (/\b(date|year|id|no|number|code|pin|zip|phone|mobile|tel|port|page)\b/i.test(label)) continue;
      const num = normalizeNumberString(m[2]);
      if (num === null) continue;
      // Avoid duplicating if the exact same number already got captured with a currency symbol in this block
      const alreadyMoney = entities.some(
        (e) => e.type === "money" && e.blockId === blockId && Math.abs((e.numericValue || 0) - num) < 0.01
      );
      if (alreadyMoney) continue;
      pushEntity({
        type: "money",
        normalizedValue: `NUM:${Number(num.toFixed(2))}`,
        numericValue: Number(num.toFixed(2)),
        unit: "NUM",
        displayValue: m[2].trim(),
        label,
        blockId,
        confidence: 0.8
      });
    }

    // 2. DATES (ISO YYYY-MM-DD, DD/MM/YYYY, DD-MM-YYYY, "15 Dec 2026", "Dec 15, 2026")
    const isoDateRe = /\b(20\d{2}|19\d{2})[-/](0?[1-9]|1[0-2])[-/](0?[1-9]|[12]\d|3[01])\b/g;
    while ((m = isoDateRe.exec(text)) !== null) {
      const norm = `${m[1]}-${m[2].padStart(2, "0")}-${m[3].padStart(2, "0")}`;
      pushEntity({
        type: "date",
        normalizedValue: norm,
        displayValue: m[0],
        label: inferNearbyLabel(text, m.index, defaultLabel),
        blockId,
        confidence: 0.9
      });
    }

    const dmyDateRe = /\b(0?[1-9]|[12]\d|3[01])[-/.](0?[1-9]|1[0-2])[-/.](20\d{2}|19\d{2})\b/g;
    while ((m = dmyDateRe.exec(text)) !== null) {
      const norm = `${m[3]}-${m[2].padStart(2, "0")}-${m[1].padStart(2, "0")}`;
      pushEntity({
        type: "date",
        normalizedValue: norm,
        displayValue: m[0],
        label: inferNearbyLabel(text, m.index, defaultLabel),
        blockId,
        confidence: 0.86
      });
    }

    const namedDateRe =
      /\b(?:(0?[1-9]|[12]\d|3[01])(?:st|nd|rd|th)?\s+(Jan(?:uary)?|Feb(?:ruary)?|Mar(?:ch)?|Apr(?:il)?|May|Jun(?:e)?|Jul(?:y)?|Aug(?:ust)?|Sep(?:t|tember)?|Oct(?:ober)?|Nov(?:ember)?|Dec(?:ember)?)\s*,?\s*(20\d{2}|19\d{2})|(Jan(?:uary)?|Feb(?:ruary)?|Mar(?:ch)?|Apr(?:il)?|May|Jun(?:e)?|Jul(?:y)?|Aug(?:ust)?|Sep(?:t|tember)?|Oct(?:ober)?|Nov(?:ember)?|Dec(?:ember)?)\s+(0?[1-9]|[12]\d|3[01])(?:st|nd|rd|th)?\s*,?\s*(20\d{2}|19\d{2}))\b/gi;
    while ((m = namedDateRe.exec(text)) !== null) {
      const day = (m[1] || m[5] || "").padStart(2, "0");
      const monKey = (m[2] || m[4] || "").toLowerCase();
      const mon = MONTH_MAP[monKey] || "01";
      const yr = m[3] || m[6];
      pushEntity({
        type: "date",
        normalizedValue: `${yr}-${mon}-${day}`,
        displayValue: m[0].replace(/\s+/g, " ").trim(),
        label: inferNearbyLabel(text, m.index, defaultLabel),
        blockId,
        confidence: 0.9
      });
    }

    // 3. TIMES (e.g., 16:15, 4:15 PM, 10:00 AM)
    const timeRe = /\b([01]?\d|2[0-3]):([0-5]\d)\s*(AM|PM|am|pm)?\b/g;
    while ((m = timeRe.exec(text)) !== null) {
      let hh = parseInt(m[1], 10);
      const mm = parseInt(m[2], 10);
      const ap = (m[3] || "").toLowerCase();
      if (ap === "pm" && hh < 12) hh += 12;
      if (ap === "am" && hh === 12) hh = 0;
      const norm = `${String(hh).padStart(2, "0")}:${String(mm).padStart(2, "0")}`;
      pushEntity({
        type: "time",
        normalizedValue: norm,
        numericValue: hh * 60 + mm,
        unit: "min",
        displayValue: m[0].trim(),
        label: inferNearbyLabel(text, m.index, defaultLabel),
        blockId,
        confidence: 0.88
      });
    }

    // 4. QUANTITIES WITH UNIVERSAL UNITS (mm, cm, kg, g, GB, TB, MB, GHz, MHz, W, mAh, hrs, years, %, /10, etc.)
    const qtyRe =
      /\b(\d+(?:\.\d{1,2})?)\s*(mm|cm|m\b|inch(?:es)?|in\b|kg|g\b|lbs?|tb|gb|mb|ghz|mhz|hz|watts?|w\b|mah|wh|hrs?|hours?|mins?|minutes?|days?|months?|years?|yrs?|%|\/\s*10|\/\s*4(?:\.0)?)\b/gi;
    while ((m = qtyRe.exec(text)) !== null) {
      const num = parseFloat(m[1]);
      if (!Number.isFinite(num)) continue;
      let unit = m[2].toLowerCase().replace(/\s+/g, "");
      if (unit === "hrs" || unit === "hour" || unit === "hours") unit = "hr";
      if (unit === "mins" || unit === "minute" || unit === "minutes") unit = "min";
      if (unit === "years" || unit === "year" || unit === "yrs") unit = "yr";
      if (unit === "watts" || unit === "watt") unit = "w";
      if (unit === "inches" || unit === "inch") unit = "in";
      pushEntity({
        type: "quantity",
        normalizedValue: `${num}:${unit}`,
        numericValue: num,
        unit,
        displayValue: m[0].trim(),
        label: inferNearbyLabel(text, m.index, defaultLabel),
        blockId,
        confidence: 0.85
      });
    }

    // 5. EMAIL
    const emailRe = /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/g;
    while ((m = emailRe.exec(text)) !== null) {
      pushEntity({
        type: "email",
        normalizedValue: m[0].toLowerCase(),
        displayValue: m[0],
        label: inferNearbyLabel(text, m.index, "email"),
        blockId,
        confidence: 0.96
      });
    }

    // 6. PHONE (labeled or +country / 10-digit mobile)
    const phoneRe = /(?:\+?\d{1,3}[\s-]?)?(?:\(\d{2,4}\)[\s-]?|\b[6-9]\d{4}[\s-]?\d{5}\b|\b\d{3}[\s-]\d{3}[\s-]\d{4}\b)/g;
    while ((m = phoneRe.exec(text)) !== null) {
      const digits = m[0].replace(/\D/g, "");
      if (digits.length < 10 || digits.length > 13) continue;
      const nearby = inferNearbyLabel(text, m.index, "");
      if (!/(phone|mobile|tel|contact|whatsapp|call)/i.test(nearby) && !/^\+/.test(m[0]) && digits.length !== 10) {
        continue;
      }
      pushEntity({
        type: "phone",
        normalizedValue: digits.slice(-10),
        displayValue: m[0].trim(),
        label: nearby || "phone",
        blockId,
        confidence: 0.85
      });
    }

    // 7. IDENTIFIERS (invoice/order/ref/PNR/tracking/SKU/registration codes, e.g., INV-2026-041, PNR: 4521893012)
    const idRe =
      /\b(?:(INV|INVOICE|ORD|ORDER|REF|REFERENCE|TXN|UTR|PO|GSTIN|GST|PNR|SKU|USN|ID|TICKET|BOOKING|POLICY|CASE|REG)\s*[:=#-]?\s*([A-Z0-9][A-Z0-9\-/]{3,24}))\b/gi;
    while ((m = idRe.exec(text)) !== null) {
      const code = m[2].trim();
      if (!/\d/.test(code)) continue; // require at least one digit so plain words don't match
      if (/REDACTED/i.test(code)) continue;
      const rawDisplay = m[0].replace(/\s+/g, " ").trim();
      const normCode = `${m[1].toUpperCase()}-${code.toUpperCase()}`.replace(/^([A-Z]+)-\1-/, "$1-");
      pushEntity({
        type: "identifier",
        normalizedValue: code.toUpperCase().replace(/[^A-Z0-9]/g, ""),
        displayValue: rawDisplay,
        label: m[1].toLowerCase(),
        blockId,
        confidence: 0.9
      });
      // Also allow matching code-only if another source uses a different prefix (e.g. "Ref: INV-2041")
      if (normCode !== code.toUpperCase()) {
        // already stored normalized alphanumeric code
      }
    }

    // 8. UNIVERSAL KEY-VALUE / LABELED FIELD VALUES (no fixed whitelist! captures vendor, beneficiary,
    // model, cgpa, company, name, destination, socket/RAM standard, etc.)
    const lines = text.split(/\n+/);
    for (const line of lines) {
      const kv = line.match(/^\s*([A-Za-z][A-Za-z0-9\s/()._-]{1,36})\s*:\s*([^\n|;]{2,90})\s*$/);
      if (!kv) continue;
      const key = kv[1].replace(/\s+/g, " ").trim();
      const val = kv[2].replace(/\s+/g, " ").trim();
      if (!key || !val || /\[REDACTED_/i.test(val)) continue;
      if (isSensitiveFieldLabel(key)) continue;
      // Skip overly long prose sentences
      if (val.split(/\s+/).length > 10) continue;

      // Skip if this exact value was already captured as a stronger typed entity (money, date, time, identifier, email, phone) in this block
      const normValCheck = val.toLowerCase().replace(/[^a-z0-9]/g, "");
      const alreadyTyped = entities.some(
        (e) =>
          e.blockId === blockId &&
          ["money", "date", "time", "identifier", "email", "phone", "quantity"].includes(e.type) &&
          (e.displayValue.toLowerCase() === val.toLowerCase() ||
            (normValCheck && e.normalizedValue.toLowerCase().replace(/[^a-z0-9]/g, "") === normValCheck))
      );
      if (alreadyTyped) continue;

      // If it's a pure decimal score/rating (e.g., CGPA: 8.75 or Rating: 4.6)
      const pureNum = val.match(/^(\d+(?:\.\d{1,2})?)$/);
      if (pureNum) {
        pushEntity({
          type: "number",
          normalizedValue: String(parseFloat(pureNum[1])),
          numericValue: parseFloat(pureNum[1]),
          displayValue: val,
          label: key,
          blockId,
          confidence: 0.82
        });
      } else {
        pushEntity({
          type: "field_value",
          normalizedValue: val.toLowerCase().replace(/[^a-z0-9\s]/g, " ").replace(/\s+/g, " ").trim(),
          displayValue: val,
          label: key,
          blockId,
          confidence: 0.8
        });
      }
    }
  }

  return entities;
}

// ============================================================================
// UNIVERSAL SOURCE ROLE CLASSIFICATION (Task-agnostic, structure/content first)
// ============================================================================

/**
 * Classifies into one of the 7 universal roles:
 *   REFERENCE | LISTING | FORM_TARGET | SOURCE_OF_TRUTH | TOOL_CHAT | MEDIA | UNKNOWN
 *
 * IMPORTANT: Readability is NEVER a role. A payment/login form remains FORM_TARGET
 * even if unreadable.
 */
function classifySourceRole(raw = {}) {
  if (raw.kind === "document" || raw.isLocalDoc) {
    return "SOURCE_OF_TRUTH";
  }

  const title = String(raw.title || "");
  const url = String(raw.url || "");
  const text = String(raw.text || "");
  const inputs = Array.isArray(raw.inputs) ? raw.inputs : [];
  const actions = Array.isArray(raw.actions) ? raw.actions : [];
  const structuredTypes = Array.isArray(raw.structuredTypes) ? raw.structuredTypes.map((s) => String(s).toLowerCase()) : [];
  const domHints = raw.domHints || {};

  // 1. Structured data (JSON-LD) signals first
  if (structuredTypes.some((t) => /product|offer|jobposting|flight|hotel|lodging|event|itemlist/.test(t))) {
    return "LISTING";
  }
  if (structuredTypes.some((t) => /article|newsarticle|techarticle|blogposting|scholarlyarticle|faqpage|howto/.test(t))) {
    return "REFERENCE";
  }
  if (structuredTypes.some((t) => /videoobject|musicrecording|audioobject|podcast/.test(t))) {
    return "MEDIA";
  }

  // 2. Interactive chat / AI tool / editor / calculator structure
  const hasChatComposer =
    inputs.some((i) => /(ask|message|prompt|chat|reply|send\s*a?\s*message)/i.test(`${i.label || ""} ${i.name || ""}`)) ||
    Boolean(domHints.hasChatComposer);
  if (hasChatComposer && inputs.length <= 3) {
    return "TOOL_CHAT";
  }

  // 3. Media player dominance (video/audio primary element with few/no form inputs)
  if (domHints.hasPrimaryMedia && inputs.length <= 2) {
    return "MEDIA";
  }

  // 4. Form / submission target (multiple editable fields, or checkout/application/portal signals)
  const nonSearchInputs = inputs.filter(
    (i) => i.type !== "search" && !/\b(search|find|filter|query)\b/i.test(`${i.label || ""} ${i.name || ""}`)
  );
  const hasSubmitAction = actions.some((a) =>
    /\b(submit|apply|pay|confirm|save|continue|register|send|upload|book|checkout|transfer)\b/i.test(a.text || "")
  );
  if (nonSearchInputs.length >= 2 || (nonSearchInputs.length >= 1 && hasSubmitAction) || domHints.hasFormElement || domHints.hasPasswordInput) {
    return "FORM_TARGET";
  }
  if (isPaymentUrl(url) || /\b(payment|checkout|application\s*form|apply|portal|submit|register|login|sign\s*in)\b/i.test(title)) {
    return "FORM_TARGET";
  }

  // 5. Authoritative record / inbox / receipt / ticket / invoice page
  if (
    /\b(invoice|receipt|statement|confirmation|itinerary|e-?ticket|transcript|marksheet|resume|curriculum\s*vitae|inbox|mail)\b/i.test(
      `${title} ${text.slice(0, 400)}`
    ) &&
    nonSearchInputs.length === 0
  ) {
    return "SOURCE_OF_TRUTH";
  }

  // 6. Listing / product / catalog / search-results / job-posting structure
  const hasPriceSignal = /(₹|Rs\.?|\$|€|£)\s*[\d,]{2,}/.test(text);
  const hasListingActions = actions.some((a) =>
    /\b(add\s*to\s*cart|buy\s*now|apply\s*now|select\s*room|book\s*now|compare|add\s*to\s*bag)\b/i.test(a.text || "")
  );
  if (hasListingActions || (hasPriceSignal && domHints.cardCount >= 3)) {
    return "LISTING";
  }

  // 7. Reference / docs / article / spec / wiki
  const wordCount = text.split(/\s+/).filter(Boolean).length;
  if (domHints.hasArticle || domHints.tableCount >= 1 || wordCount >= 60) {
    return "REFERENCE";
  }

  // Fallback soft signals when DOM was blocked/empty (still never uses readability as role)
  if (/\b(youtube|vimeo|spotify|netflix|twitch|soundcloud)\b/i.test(`${title} ${url}`)) return "MEDIA";
  if (/\b(chatgpt|claude|gemini|perplexity|poe|copilot)\b/i.test(`${title} ${url}`)) return "TOOL_CHAT";
  if (/\b(docs|documentation|wiki|spec|manual|guide|news|article|blog|reddit)\b/i.test(`${title} ${url}`)) {
    return "REFERENCE";
  }

  return "UNKNOWN";
}

// ============================================================================
// INDEPENDENT READABILITY EVALUATION
// ============================================================================

function evaluateReadability(raw = {}, blocks = []) {
  // Vault documents
  if (raw.kind === "document") {
    if (raw.status === "error" || raw.error) {
      return {
        status: "UNREADABLE",
        method: "NONE",
        coverage: 0,
        failureReason: raw.error || "document_extraction_failed",
        retryable: true
      };
    }
    const totalChars = blocks.reduce((acc, b) => acc + (b.text || "").length, 0);
    if (totalChars < 20) {
      return {
        status: "UNREADABLE",
        method: "NONE",
        coverage: 0,
        failureReason: "empty_or_unreadable_document",
        retryable: true
      };
    }
    return {
      status: raw.partial ? "PARTIAL" : "READABLE",
      method: raw.readMethod || "DOM",
      coverage: raw.partial ? 0.5 : 1.0,
      failureReason: raw.partial ? "only_subset_of_pages_extracted" : undefined,
      retryable: Boolean(raw.partial)
    };
  }

  // Browser tabs
  const url = String(raw.url || "");
  const title = String(raw.title || "");
  const text = String(raw.text || "");
  const domHints = raw.domHints || {};
  const inputs = Array.isArray(raw.inputs) ? raw.inputs : [];
  const structuredCount = Array.isArray(raw.structuredData) ? raw.structuredData.length : 0;

  if (raw.visionApplied) {
    const totalChars = blocks.reduce((acc, b) => acc + (b.text || "").length, 0);
    if (totalChars >= 40) {
      return {
        status: raw.visionPartial ? "PARTIAL" : "READABLE",
        method: "SCREENSHOT",
        coverage: raw.visionPartial ? 0.55 : 0.85,
        failureReason: raw.visionPartial ? "screenshot_captures_visible_viewport_only" : undefined,
        retryable: true
      };
    }
    return {
      status: "UNREADABLE",
      method: "SCREENSHOT",
      coverage: 0.05,
      failureReason: raw.visionFailureReason || "screenshot_contained_no_readable_content",
      retryable: true
    };
  }

  const totalBlockChars = blocks.reduce((acc, b) => acc + (b.text || "").length, 0);
  const usefulChars = Math.max(totalBlockChars, text.replace(/\s+/g, "").length);

  // Detect login walls explicitly (sensitive — do NOT screenshot)
  const looksLikeLoginWall =
    Boolean(domHints.hasPasswordInput) ||
    (/\b(sign\s*in|log\s*in|login|enter\s*password|verify\s*your\s*identity|two-factor|2fa|otp)\b/i.test(
      `${title} ${text.slice(0, 500)}`
    ) &&
      usefulChars < 600);

  if (looksLikeLoginWall) {
    return {
      status: "UNREADABLE",
      method: "DOM",
      coverage: 0.05,
      failureReason: "login_wall",
      retryable: true
    };
  }

  // Detect embedded PDF / canvas / blocked cross-origin iframe
  const isEmbeddedPdf = Boolean(domHints.hasPdfEmbed) || /\.pdf(?:[?#]|$)/i.test(url);
  const isCanvasDominant = Boolean(domHints.isCanvasDominant);
  const hasBlockedFrames = Boolean(domHints.blockedIframeCount > 0);
  const isSensitiveSurface = isSensitiveUrl(url) || Boolean(domHints.hasSensitiveInputs);

  if (usefulChars < 30 && inputs.length === 0 && structuredCount === 0) {
    if (isSensitiveSurface) {
      return {
        status: "UNREADABLE",
        method: "NONE",
        coverage: 0,
        failureReason: "sensitive_or_payment_protected",
        retryable: true
      };
    }
    if (isEmbeddedPdf || isCanvasDominant || hasBlockedFrames || domHints.domEmpty) {
      return {
        status: "FALLBACK_AVAILABLE",
        method: "DOM",
        coverage: 0.05,
        failureReason: isEmbeddedPdf
          ? "embedded_pdf_viewer"
          : isCanvasDominant
          ? "canvas_app"
          : hasBlockedFrames
          ? "blocked_frame"
          : "weak_dom",
        retryable: true
      };
    }
    return {
      status: "UNREADABLE",
      method: "NONE",
      coverage: 0,
      failureReason: "no_extractable_content",
      retryable: true
    };
  }

  // Partial coverage: some text exists, but major canvas/blocked frame/embedded viewer is hiding content
  if ((isEmbeddedPdf || isCanvasDominant || hasBlockedFrames) && usefulChars < 450) {
    return {
      status: isSensitiveSurface ? "PARTIAL" : "FALLBACK_AVAILABLE",
      method: structuredCount > 0 ? "STRUCTURED_DATA" : "DOM",
      coverage: Math.min(0.45, Math.max(0.1, usefulChars / 1000)),
      failureReason: isEmbeddedPdf
        ? "embedded_pdf_viewer"
        : isCanvasDominant
        ? "canvas_app"
        : "blocked_frame",
      retryable: true
    };
  }

  // Good DOM / structured data read
  const method = structuredCount > 0 && blocks.some((b) => b.readMethod === "STRUCTURED_DATA")
    ? "STRUCTURED_DATA"
    : "DOM";
  const coverage = Math.min(1, Math.max(0.55, usefulChars / 1200));

  return {
    status: hasBlockedFrames ? "PARTIAL" : "READABLE",
    method,
    coverage: Number(coverage.toFixed(2)),
    failureReason: hasBlockedFrames ? "some_cross_origin_frames_blocked" : undefined,
    retryable: hasBlockedFrames
  };
}

// ============================================================================
// UNIFIED SOURCE PROFILE BUILDERS (Tabs AND Vault Docs -> One Schema)
// ============================================================================

/**
 * Splits raw document page text into clean ContentBlocks preserving page numbers,
 * headings, key-value lines, tables, and list items (never top-truncated).
 */
function buildBlocksFromDocumentPages(pages = [], docId = "doc") {
  const blocks = [];
  const safePages = Array.isArray(pages) && pages.length > 0 ? pages : [""];

  safePages.forEach((rawPageText, pageIdx) => {
    const pageNumber = pageIdx + 1;
    const safePage = neutralizeUntrustedText(rawPageText);
    if (!safePage) return;

    const lines = safePage.split(/\n+/).map((l) => l.trim()).filter(Boolean);
    let currentHeading = "";
    let paragraphBuf = [];
    let blockNum = 0;

    const flushParagraph = () => {
      if (paragraphBuf.length === 0) return;
      const joined = paragraphBuf.join(" ").trim();
      paragraphBuf = [];
      if (!joined) return;
      // Split huge paragraphs into ~450-char chunks so block scoring & quotes stay precise
      for (let i = 0; i < joined.length; i += 450) {
        const slice = joined.slice(i, i + 450).trim();
        if (!slice) continue;
        blockNum += 1;
        blocks.push({
          blockId: `p${pageNumber}-b${blockNum}`,
          text: slice,
          pageNumber,
          headingContext: currentHeading || undefined,
          kind: "paragraph",
          viewportVisible: pageNumber === 1,
          position: blockNum,
          readMethod: "DOM"
        });
      }
    };

    for (const line of lines) {
      // Detect short heading line
      if (
        line.length <= 65 &&
        !/[:=]\s*\S/.test(line) &&
        (/^[A-Z][A-Z0-9\s&/-]{2,}$/.test(line) || /^(?:unit|chapter|section|part|summary|education|experience|skills|invoice|bill\s*to|payment|details)\b/i.test(line))
      ) {
        flushParagraph();
        currentHeading = line;
        continue;
      }

      // Detect key: value line
      if (/^[A-Za-z][A-Za-z0-9\s/()._-]{1,36}\s*:\s*\S+/.test(line) && line.length <= 220) {
        flushParagraph();
        blockNum += 1;
        blocks.push({
          blockId: `p${pageNumber}-b${blockNum}`,
          text: line,
          pageNumber,
          headingContext: currentHeading || undefined,
          kind: "key_value",
          viewportVisible: pageNumber === 1,
          position: blockNum,
          readMethod: "DOM"
        });
        continue;
      }

      // Detect table-like row (pipe or tab/multi-space separated columns)
      if ((line.includes(" | ") || /\t/.test(line)) && line.length <= 320) {
        flushParagraph();
        blockNum += 1;
        blocks.push({
          blockId: `p${pageNumber}-b${blockNum}`,
          text: line.replace(/\t+/g, " | "),
          pageNumber,
          headingContext: currentHeading || undefined,
          kind: "table_row",
          viewportVisible: pageNumber === 1,
          position: blockNum,
          readMethod: "DOM"
        });
        continue;
      }

      // Detect list item
      if (/^(?:[-*•·]|\d+[.)])\s+/.test(line) && line.length <= 280) {
        flushParagraph();
        blockNum += 1;
        blocks.push({
          blockId: `p${pageNumber}-b${blockNum}`,
          text: line,
          pageNumber,
          headingContext: currentHeading || undefined,
          kind: "list",
          viewportVisible: pageNumber === 1,
          position: blockNum,
          readMethod: "DOM"
        });
        continue;
      }

      paragraphBuf.push(line);
      if (paragraphBuf.join(" ").length >= 420) {
        flushParagraph();
      }
    }
    flushParagraph();
  });

  return blocks.slice(0, 140);
}

/**
 * Converts a Vault FileRecord into the unified SourceProfile schema.
 */
function buildDocumentSourceProfile(record, attentionOverride = null) {
  const sourceId = `doc:${record.name}`;
  const pages = Array.isArray(record.pages) && record.pages.length > 0 ? record.pages : [record.text || ""];
  const blocks = Array.isArray(record.blocks) && record.blocks.length > 0
    ? record.blocks
    : buildBlocksFromDocumentPages(pages, sourceId);

  const entities = Array.isArray(record.entities) && record.entities.length > 0
    ? record.entities
    : extractTypedEntitiesFromBlocks(blocks);

  const readability = evaluateReadability(
    {
      kind: "document",
      status: record.status,
      error: record.error,
      readMethod: record.readMethod || "DOM",
      partial: Boolean(record.partial)
    },
    blocks
  );

  return {
    sourceId,
    kind: "document",
    title: record.name,
    url: `vault://${record.name}`,
    filePath: record.path,
    role: "SOURCE_OF_TRUTH",
    readability,
    blocks,
    entities,
    inputs: [],
    actions: [],
    attention: attentionOverride || {
      focused: false,
      selected: false,
      visible: false,
      lastInteractedAt: 0
    },
    updatedAt: record.indexedAt ? Date.parse(record.indexedAt) || Date.now() : Date.now()
  };
}

/**
 * Converts a browser tile snapshot (v2 structured blocks OR legacy plain text) into
 * the exact same SourceProfile schema.
 */
function buildTabSourceProfile(tile = {}, index = 0) {
  const sourceId = String(tile.tileId || `tab_${index + 1}`);
  const url = String(tile.url || "");
  const title = neutralizeUntrustedText(tile.title || url || sourceId).slice(0, 160);
  const blocks = [];
  let bIdx = 0;

  // 1. Structured blocks from v2 DOM extractor (preferred)
  if (Array.isArray(tile.blocks) && tile.blocks.length > 0) {
    for (const rawBlock of tile.blocks.slice(0, 120)) {
      const cleanText = neutralizeUntrustedText(rawBlock.text || "");
      if (!cleanText) continue;
      bIdx += 1;
      blocks.push({
        blockId: String(rawBlock.blockId || `b${bIdx}`),
        text: cleanText.slice(0, 600),
        pageNumber: rawBlock.pageNumber,
        headingContext: rawBlock.headingContext ? neutralizeUntrustedText(rawBlock.headingContext).slice(0, 80) : undefined,
        kind: ["paragraph", "table_row", "key_value", "form", "list"].includes(rawBlock.kind)
          ? rawBlock.kind
          : "paragraph",
        viewportVisible: Boolean(rawBlock.viewportVisible),
        isPrimaryViewportItem: Boolean(rawBlock.isPrimaryViewportItem),
        position: typeof rawBlock.position === "number" ? rawBlock.position : bIdx,
        readMethod: rawBlock.readMethod || "DOM",
        screenshotRegion: Array.isArray(rawBlock.screenshotRegion) ? rawBlock.screenshotRegion : undefined
      });
    }
  }

  // 2. JSON-LD / Structured metadata blocks
  if (Array.isArray(tile.structuredData) && tile.structuredData.length > 0) {
    for (const item of tile.structuredData.slice(0, 12)) {
      const text = neutralizeUntrustedText(typeof item === "string" ? item : JSON.stringify(item));
      if (!text) continue;
      bIdx += 1;
      blocks.push({
        blockId: `sd-${bIdx}`,
        text: text.slice(0, 500),
        headingContext: "Structured Metadata",
        kind: "key_value",
        viewportVisible: true,
        position: 0,
        readMethod: "STRUCTURED_DATA"
      });
    }
  }

  // 3. Safe form inputs represented as explicit "form" ContentBlocks
  const safeInputs = [];
  if (Array.isArray(tile.inputs)) {
    for (const inp of tile.inputs.slice(0, 30)) {
      const label = neutralizeUntrustedText(inp.label || inp.name || inp.placeholder || inp.id || "").slice(0, 80);
      const type = String(inp.type || inp.tag || "text").toLowerCase();
      if (isSensitiveFieldLabel(label, type)) continue;
      const value = neutralizeUntrustedText(inp.value || "").slice(0, 120);
      const safeInp = {
        id: String(inp.id || ""),
        tag: String(inp.tag || "input"),
        type,
        name: String(inp.name || "").slice(0, 60),
        label,
        value,
        empty: !value.trim()
      };
      safeInputs.push(safeInp);

      bIdx += 1;
      blocks.push({
        blockId: `form-${safeInp.id || bIdx}`,
        text: `${label || "Field"}: ${value || "(empty)"}`,
        headingContext: "Form Field",
        kind: "form",
        label,
        viewportVisible: inp.viewportVisible !== false,
        position: bIdx,
        readMethod: "DOM"
      });
    }
  }

  // 4. Fallback if legacy snapshot only provided flat `tile.text`
  const legacyText = neutralizeUntrustedText(tile.text || "");
  if (blocks.filter((b) => b.kind !== "form").length === 0 && legacyText) {
    const fallbackBlocks = buildBlocksFromDocumentPages([legacyText], sourceId);
    for (const fb of fallbackBlocks) {
      blocks.push({
        ...fb,
        blockId: fb.blockId.replace(/^p1-/, "t-"),
        pageNumber: undefined
      });
    }
  }

  // 5. User selection block (high-signal attention context)
  const selectedText = neutralizeUntrustedText(tile.selectedText || "");
  if (selectedText && selectedText.length >= 3) {
    blocks.unshift({
      blockId: "sel-1",
      text: selectedText.slice(0, 450),
      headingContext: "User Selection",
      kind: "paragraph",
      viewportVisible: true,
      position: 0,
      readMethod: "DOM"
    });
  }

  const safeActions = Array.isArray(tile.actions)
    ? tile.actions.slice(0, 25).map((a) => ({
        id: String(a.id || ""),
        tag: String(a.tag || "button"),
        text: neutralizeUntrustedText(a.text || "").slice(0, 80)
      }))
    : [];

  const entities = extractTypedEntitiesFromBlocks(blocks);
  const role = classifySourceRole({
    kind: "tab",
    isLocalDoc: Boolean(tile.isLocalDoc),
    url,
    title,
    text: legacyText || blocks.map((b) => b.text).join(" "),
    inputs: safeInputs,
    actions: safeActions,
    structuredTypes: tile.structuredTypes,
    domHints: tile.domHints
  });

  const readability = evaluateReadability(
    {
      kind: "tab",
      url,
      title,
      text: legacyText,
      inputs: safeInputs,
      structuredData: tile.structuredData,
      domHints: tile.domHints,
      visionApplied: Boolean(tile.visionApplied),
      visionPartial: Boolean(tile.visionPartial),
      visionFailureReason: tile.visionFailureReason
    },
    blocks
  );

  return {
    sourceId,
    kind: "tab",
    title: title || url || sourceId,
    url,
    role,
    readability,
    blocks,
    entities,
    inputs: safeInputs,
    actions: safeActions,
    attention: {
      focused: Boolean(tile.focused || tile.attention?.focused),
      selected: Boolean(selectedText || tile.attention?.selected),
      visible: tile.visible !== false,
      scrollRatio: typeof tile.scrollRatio === "number" ? tile.scrollRatio : 0,
      lastClickedText: tile.lastClickedText ? neutralizeUntrustedText(tile.lastClickedText).slice(0, 140) : "",
      primaryItemSummary: tile.primaryItemSummary ? neutralizeUntrustedText(tile.primaryItemSummary).slice(0, 320) : "",
      lastInteractedAt: Number(tile.lastInteractedAt || tile.attention?.lastInteractedAt || 0)
    },
    isFeedPage: Boolean(tile.domHints && tile.domHints.isFeedPage),
    screenshotBase64: tile.screenshotBase64 || null,
    updatedAt: Number(tile.updatedAt || Date.now())
  };
}

module.exports = {
  redactSensitiveText,
  neutralizeUntrustedText,
  isSensitiveUrl,
  isPaymentUrl,
  isSensitiveFieldLabel,
  extractTypedEntitiesFromBlocks,
  classifySourceRole,
  evaluateReadability,
  buildBlocksFromDocumentPages,
  buildDocumentSourceProfile,
  buildTabSourceProfile
};
