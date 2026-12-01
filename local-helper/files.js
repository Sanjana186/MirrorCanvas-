const fs = require("fs");
const path = require("path");
const os = require("os");
const chokidar = require("chokidar");
const pdfParse = require("pdf-parse");
const Tesseract = require("tesseract.js");
const {
  redactSensitiveText,
  buildBlocksFromDocumentPages,
  extractTypedEntitiesFromBlocks,
  buildDocumentSourceProfile
} = require("./sourceModel");

const SUPPORTED_PDF = new Set([".pdf"]);
const SUPPORTED_IMG = new Set([".png", ".jpg", ".jpeg", ".webp", ".bmp", ".tif", ".tiff"]);
const SUPPORTED_TXT = new Set([".txt", ".md", ".json", ".csv"]);
const ALL_SUPPORTED = new Set([...SUPPORTED_PDF, ...SUPPORTED_IMG, ...SUPPORTED_TXT]);

const PICKED_STORE_PATH = path.join(__dirname, ".picked-files.json");

/**
 * Extracts source-tagged structured facts ({ key, value, source }) from document text.
 */
function extractFactsFromText(rawText, fileName) {
  const safeText = redactSensitiveText(rawText);
  const facts = [];
  const seen = new Set();

  const addFact = (key, value) => {
    const cleanKey = String(key || "").trim().toLowerCase().replace(/\s+/g, "_");
    const cleanVal = String(value || "").replace(/\s+/g, " ").trim();
    if (!cleanKey || !cleanVal || cleanVal.length > 140) return;
    if (/\[REDACTED_/i.test(cleanVal)) return;
    const sig = `${cleanKey}::${cleanVal.toLowerCase()}`;
    if (seen.has(sig)) return;
    seen.add(sig);
    facts.push({ key: cleanKey, value: cleanVal, source: fileName });
  };

  // Email
  const emailMatch = safeText.match(/\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/);
  if (emailMatch) addFact("email", emailMatch[0]);

  // Phone (Indian +91 or 10-digit starting 6-9, or labeled phone)
  const phoneLabeled = safeText.match(
    /(?:phone|mobile|contact|tel|ph\.?\s*no\.?)\s*[:=\-]?\s*(\+?\d[\d\s\-]{8,14}\d)/i
  );
  if (phoneLabeled) {
    addFact("phone", phoneLabeled[1].replace(/\s+/g, " ").trim());
  } else {
    const mobileMatch = safeText.match(/(?:\+91[\s-]?)?\b[6-9]\d{9}\b/);
    if (mobileMatch) addFact("phone", mobileMatch[0]);
  }

  // Name (explicit label first, else clean first line of a resume/profile)
  const nameMatch = safeText.match(
    /(?:full\s*name|student\s*name|candidate\s*name|passenger\s*name|applicant\s*name|name)\s*[:=\-]\s*([A-Za-z][A-Za-z.\s]{1,50}?)(?=\r?\n|\s{2,}|,|;|\||$)/i
  );
  if (nameMatch) {
    addFact("name", nameMatch[1]);
  } else {
    const topLines = safeText.split(/\r?\n/).map((l) => l.trim()).filter(Boolean).slice(0, 5);
    for (const rawLine of topLines) {
      const candidate = rawLine.split(/[|•·]/)[0].trim();
      if (
        /^[A-Z][a-zA-Z]+(?:\s+[A-Z][a-zA-Z.]*){1,3}$/.test(candidate) &&
        candidate.length <= 40 &&
        !/^(resume|curriculum\s+vitae|cv|profile|summary|contact|education|skills)$/i.test(candidate)
      ) {
        addFact("name", candidate);
        break;
      }
    }
  }

  // CGPA / GPA / SGPA
  const cgpaMatch = safeText.match(/\b(?:cgpa|cumulative\s*gpa|gpa)\s*[:=\-]?\s*(\d(?:\.\d{1,2})?)(?:\s*\/\s*10)?\b/i);
  if (cgpaMatch) addFact("cgpa", cgpaMatch[1]);

  const sgpaMatch = safeText.match(/\bsgpa\s*[:=\-]?\s*(\d(?:\.\d{1,2})?)\b/i);
  if (sgpaMatch) addFact("sgpa", sgpaMatch[1]);

  // Percentage
  const pctMatch = safeText.match(/(?:percentage|aggregate|marks)\s*[:=\-]?\s*(\d{2,3}(?:\.\d{1,2})?\s*%)/i);
  if (pctMatch) addFact("percentage", pctMatch[1]);

  // USN / Roll Number / Student ID
  const usnMatch = safeText.match(/\b(?:usn|roll\s*(?:no|number)|register\s*no|student\s*id)\s*[:=\-]?\s*([A-Z0-9-]{6,20})\b/i);
  if (usnMatch) {
    addFact("usn", usnMatch[1]);
  } else {
    const vtuUsn = safeText.match(/\b[1-4][A-Z]{2}\d{2}[A-Z]{2,3}\d{3}\b/);
    if (vtuUsn) addFact("usn", vtuUsn[0]);
  }

  // College / University / Institution
  const collegeMatch = safeText.match(
    /(?:college|university|institution|institute)\s*[:=\-]\s*([^\r\n|;]{3,80})/i
  );
  if (collegeMatch) addFact("college", collegeMatch[1]);

  // Branch / Department / Degree
  const branchMatch = safeText.match(
    /(?:branch|department|program|degree|course)\s*[:=\-]\s*([^\r\n|;]{2,70})/i
  );
  if (branchMatch) addFact("branch", branchMatch[1]);

  // Semester
  const semMatch = safeText.match(/\b(?:semester|sem)\s*[:=\-]?\s*([1-8]|I{1,3}|IV|V|VI{0,3})\b/i);
  if (semMatch) addFact("semester", semMatch[1]);

  // Date of Birth
  const dobMatch = safeText.match(
    /(?:date\s*of\s*birth|dob|d\.o\.b\.?)\s*[:=\-]?\s*(\d{1,2}[\/\-.]\d{1,2}[\/\-.]\d{2,4}|\d{4}-\d{2}-\d{2}|\d{1,2}\s+[A-Za-z]{3,9}\s+\d{4})/i
  );
  if (dobMatch) addFact("dob", dobMatch[1]);

  // Passport Number
  const passportMatch = safeText.match(
    /(?:passport\s*(?:no|number|#)?)\s*[:=\-]?\s*([A-Z][0-9]{7})\b/i
  );
  if (passportMatch) addFact("passport", passportMatch[1].toUpperCase());

  // Gender
  const genderMatch = safeText.match(/\b(?:gender|sex)\s*[:=\-]\s*(male|female|non-binary|other)\b/i);
  if (genderMatch) addFact("gender", genderMatch[1]);

  // Address
  const addrMatch = safeText.match(/(?:address|residence)\s*[:=\-]\s*([^\r\n]{6,120})/i);
  if (addrMatch) addFact("address", addrMatch[1]);

  // City & Pincode
  const cityMatch = safeText.match(/(?:city|location)\s*[:=\-]\s*([A-Za-z\s]{2,40}?)(?=\r?\n|,|;|\||$)/i);
  if (cityMatch) {
    addFact("city", cityMatch[1]);
  } else {
    const knownCity = safeText.match(/\b(Bengaluru|Bangalore|Mysuru|Mysore|Mumbai|Delhi|Hyderabad|Chennai|Pune|Kolkata)\b/i);
    if (knownCity) addFact("city", knownCity[1]);
  }

  const pinMatch = safeText.match(/(?:pincode|pin\s*code|postal\s*code|zip)\s*[:=\-]?\s*(\d{6})\b/i);
  if (pinMatch) addFact("pincode", pinMatch[1]);

  // Travel / Booking fields (helpful for conflict demos)
  const pnrMatch = safeText.match(/\bpnr\s*[:=\-]?\s*(\d{10}|[A-Z0-9]{6})\b/i);
  if (pnrMatch) addFact("pnr", pnrMatch[1]);

  const companyMatch = safeText.match(/(?:company|employer|organization)\s*[:=\-]\s*([^\r\n|;]{2,60})/i);
  if (companyMatch) addFact("company", companyMatch[1]);

  // First / Last Name split when full name is present
  const nameFact = facts.find((f) => f.key === "name");
  if (nameFact && nameFact.value) {
    const parts = String(nameFact.value).trim().split(/\s+/).filter(Boolean);
    if (parts.length >= 2) {
      addFact("first_name", parts[0]);
      addFact("last_name", parts.slice(1).join(" "));
    } else if (parts.length === 1) {
      addFact("first_name", parts[0]);
    }
  }

  // Profile Links (LinkedIn, GitHub, Portfolio / Website)
  const linkedinMatch =
    safeText.match(/https?:\/\/(?:[a-z]+\.)?linkedin\.com\/in\/[^\s|;,)\]"'<>]+/i) ||
    safeText.match(/\blinkedin\s*[:=\-]\s*(https?:\/\/[^\s|;,)\]"'<>]+|(?:www\.)?linkedin\.com\/in\/[^\s|;,)\]"'<>]+)/i);
  if (linkedinMatch) addFact("linkedin", linkedinMatch[1] || linkedinMatch[0]);

  const githubMatch =
    safeText.match(/https?:\/\/(?:www\.)?github\.com\/[^\s|;,)\]"'<>]+/i) ||
    safeText.match(/\bgithub\s*[:=\-]\s*(https?:\/\/[^\s|;,)\]"'<>]+|(?:www\.)?github\.com\/[^\s|;,)\]"'<>]+)/i);
  if (githubMatch) addFact("github", githubMatch[1] || githubMatch[0]);

  const portfolioMatch = safeText.match(
    /\b(?:portfolio|website|personal\s*site|blog)\s*[:=\-]\s*(https?:\/\/[^\s|;,)\]"'<>]+)/i
  );
  if (portfolioMatch) addFact("portfolio", portfolioMatch[1]);

  return facts;
}

class SafeFolderStore {
  constructor(safeFolderPath) {
    this.safeFolder = safeFolderPath || path.join(os.homedir(), "MirrorCanvas-Vault");
    this.filesMap = new Map(); // normalizedPath -> FileRecord
    this.pickedPaths = new Set();
    this.watchers = [];
    this.ocrQueue = Promise.resolve();
    this.readyPromise = null;
  }

  ensureSafeFolder() {
    if (!fs.existsSync(this.safeFolder)) {
      fs.mkdirSync(this.safeFolder, { recursive: true });
    }
  }

  loadPickedList() {
    try {
      if (fs.existsSync(PICKED_STORE_PATH)) {
        const arr = JSON.parse(fs.readFileSync(PICKED_STORE_PATH, "utf8"));
        if (Array.isArray(arr)) {
          for (const p of arr) {
            if (typeof p === "string" && fs.existsSync(p)) {
              this.pickedPaths.add(path.resolve(p));
            }
          }
        }
      }
    } catch (_) {}
  }

  savePickedList() {
    try {
      fs.writeFileSync(PICKED_STORE_PATH, JSON.stringify([...this.pickedPaths], null, 2), "utf8");
    } catch (_) {}
  }

  async init() {
    this.ensureSafeFolder();
    this.loadPickedList();

    // Index existing files in Safe Folder synchronously-awaited on boot
    await this.scanDirectory(this.safeFolder, "vault");

    // Index explicitly picked files
    for (const p of this.pickedPaths) {
      await this.indexFile(p, "picked");
    }

    // Start chokidar watcher ONLY on the opt-in Safe Folder
    const vaultWatcher = chokidar.watch(this.safeFolder, {
      ignored: /(^|[\/\\])\../, // ignore dotfiles
      persistent: true,
      ignoreInitial: true,
      awaitWriteFinish: { stabilityThreshold: 400, pollInterval: 100 }
    });

    vaultWatcher
      .on("add", (filePath) => this.indexFile(filePath, "vault"))
      .on("change", (filePath) => this.indexFile(filePath, "vault"))
      .on("unlink", (filePath) => this.removeFile(filePath));

    this.watchers.push(vaultWatcher);
    console.log(`[files] Watching opt-in Safe Folder: ${this.safeFolder} (${this.filesMap.size} files indexed)`);
  }

  async scanDirectory(dirPath, origin) {
    if (!fs.existsSync(dirPath)) return;
    const entries = fs.readdirSync(dirPath, { withFileTypes: true });
    for (const entry of entries) {
      if (entry.name.startsWith(".")) continue;
      const fullPath = path.join(dirPath, entry.name);
      if (entry.isDirectory()) {
        await this.scanDirectory(fullPath, origin);
      } else if (entry.isFile()) {
        await this.indexFile(fullPath, origin);
      }
    }
  }

  async pickFile(filePath) {
    const resolved = path.resolve(filePath);
    if (!fs.existsSync(resolved) || !fs.statSync(resolved).isFile()) {
      throw new Error(`File not found: ${resolved}`);
    }
    const ext = path.extname(resolved).toLowerCase();
    if (!ALL_SUPPORTED.has(ext)) {
      throw new Error(`Unsupported file type (${ext}). Supported: PDF, PNG, JPG, TXT, MD, JSON, CSV.`);
    }

    this.pickedPaths.add(resolved);
    this.savePickedList();

    const record = await this.indexFile(resolved, "picked");
    return record;
  }

  removeFile(filePath) {
    const resolved = path.resolve(filePath);
    this.filesMap.delete(resolved);
    if (this.pickedPaths.has(resolved)) {
      this.pickedPaths.delete(resolved);
      this.savePickedList();
    }
  }

  extractEmbeddedJpegsFromPdf(pdfBuffer) {
    const jpegs = [];
    let i = 0;
    while (i < pdfBuffer.length - 3 && jpegs.length < 2) {
      if (pdfBuffer[i] === 0xff && pdfBuffer[i + 1] === 0xd8 && pdfBuffer[i + 2] === 0xff) {
        let end = -1;
        for (let j = i + 3; j < pdfBuffer.length - 1; j++) {
          if (pdfBuffer[j] === 0xff && pdfBuffer[j + 1] === 0xd9) {
            end = j + 2;
            break;
          }
        }
        if (end > i && end - i > 4096) {
          jpegs.push(Buffer.from(pdfBuffer.subarray(i, end)));
          i = end;
          continue;
        }
      }
      i++;
    }
    return jpegs;
  }

  async runOcrQueued(imageSource) {
    const runOcr = async () => {
      const result = await Tesseract.recognize(imageSource, "eng", {
        logger: () => {}
      });
      return result && result.data && result.data.text ? result.data.text : "";
    };
    const job = this.ocrQueue.then(runOcr, runOcr);
    this.ocrQueue = job.catch(() => "");
    return await job;
  }

  async extractPagesFromFile(filePath, ext) {
    if (SUPPORTED_TXT.has(ext)) {
      const txt = fs.readFileSync(filePath, "utf8");
      return { pages: [txt], readMethod: "DOM" };
    }

    if (SUPPORTED_PDF.has(ext)) {
      const buf = fs.readFileSync(filePath);
      const pages = [];
      let fullText = "";
      try {
        const parsed = await pdfParse(Uint8Array.from(buf), {
          pagerender: async (pageData) => {
            const tc = await pageData.getTextContent();
            // Preserve approximate line breaks by tracking Y coordinate jumps
            let lastY = null;
            let lines = [];
            let cur = [];
            for (const it of tc.items || []) {
              const y = Array.isArray(it.transform) ? Math.round(it.transform[5]) : null;
              if (lastY !== null && y !== null && Math.abs(y - lastY) > 4) {
                lines.push(cur.join(" ").replace(/\s+/g, " ").trim());
                cur = [];
              }
              if (it.str) cur.push(it.str);
              lastY = y;
            }
            if (cur.length) lines.push(cur.join(" ").replace(/\s+/g, " ").trim());
            const pageStr = lines.filter(Boolean).join("\n").trim();
            pages.push(pageStr);
            return pageStr;
          }
        });
        fullText = (parsed && parsed.text) ? parsed.text.trim() : "";
      } catch (_) {
        const parsed = await pdfParse(Uint8Array.from(buf));
        fullText = (parsed && parsed.text) ? parsed.text.trim() : "";
      }

      const combinedLen = (pages.join("\n") || fullText).replace(/\s+/g, "").length;
      if (combinedLen < 20) {
        const jpegs = this.extractEmbeddedJpegsFromPdf(buf);
        if (jpegs.length > 0) {
          console.log(`[files] Scanned PDF detected (${path.basename(filePath)}) — running OCR on ${jpegs.length} page image(s)...`);
          const ocrPages = [];
          for (const jpg of jpegs) {
            const pageText = await this.runOcrQueued(jpg);
            if (pageText) ocrPages.push(pageText.trim());
          }
          return { pages: ocrPages.length ? ocrPages : [""], readMethod: "SCREENSHOT" };
        }
      }
      return {
        pages: pages.length > 0 ? pages : [fullText],
        readMethod: "DOM"
      };
    }

    if (SUPPORTED_IMG.has(ext)) {
      const ocrText = await this.runOcrQueued(filePath);
      return { pages: [ocrText], readMethod: "SCREENSHOT" };
    }

    return { pages: [""], readMethod: "NONE" };
  }

  async extractTextFromFile(filePath, ext) {
    const { pages } = await this.extractPagesFromFile(filePath, ext);
    return pages.join("\n\n").trim();
  }

  async indexFile(filePath, origin = "vault") {
    const resolved = path.resolve(filePath);
    const ext = path.extname(resolved).toLowerCase();
    if (!ALL_SUPPORTED.has(ext)) return null;

    const name = path.basename(resolved);
    try {
      const { pages: rawPages, readMethod } = await this.extractPagesFromFile(resolved, ext);
      const redactedPages = rawPages.map((p) => redactSensitiveText(p).replace(/\r\n/g, "\n").trim());
      const redacted = redactedPages.filter(Boolean).join("\n\n").trim();
      const blocks = buildBlocksFromDocumentPages(redactedPages, `doc:${name}`);
      const entities = extractTypedEntitiesFromBlocks(blocks);

      // Keep backward-compatible fields[] for Quick-Fill Pocket & /docs/facts, enriched by universal entities
      const fields = extractFactsFromText(redacted, name);
      const seenKeys = new Set(fields.map((f) => `${f.key}::${f.value.toLowerCase()}`));
      for (const ent of entities) {
        if (!ent.label || !ent.displayValue) continue;
        const k = ent.label.toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_|_$/g, "").slice(0, 32);
        if (!k) continue;
        const sig = `${k}::${ent.displayValue.toLowerCase()}`;
        if (!seenKeys.has(sig) && fields.length < 40) {
          seenKeys.add(sig);
          fields.push({ key: k, value: ent.displayValue, source: name });
        }
      }

      const snippet = redacted.replace(/\s+/g, " ").slice(0, 220) || `(Indexed ${ext.toUpperCase()} file: ${name})`;

      const record = {
        name,
        path: resolved,
        ext,
        origin,
        pages: redactedPages,
        text: redacted,
        blocks,
        entities,
        readMethod,
        snippet,
        fields,
        indexedAt: new Date().toISOString(),
        status: "indexed",
        error: null
      };

      this.filesMap.set(resolved, record);
      console.log(`[files] Indexed ${name} (${origin}) -> ${blocks.length} blocks, ${entities.length} entities, ${fields.length} facts`);
      return record;
    } catch (err) {
      const record = {
        name,
        path: resolved,
        ext,
        origin,
        pages: [],
        text: "",
        blocks: [],
        entities: [],
        readMethod: "NONE",
        snippet: `Could not read ${name}: ${err.message}`,
        fields: [],
        indexedAt: new Date().toISOString(),
        status: "error",
        error: err.message
      };
      this.filesMap.set(resolved, record);
      console.warn(`[files] Failed to index ${name}:`, err.message);
      return record;
    }
  }

  /**
   * Returns all Vault documents in the unified V2 SourceProfile schema
   * (same schema used for browser tabs — zero Vault gate!).
   */
  getSourceProfiles() {
    const profiles = [];
    for (const record of this.filesMap.values()) {
      profiles.push(buildDocumentSourceProfile(record));
    }
    return profiles;
  }

  getAllFacts() {
    const all = [];
    for (const rec of this.filesMap.values()) {
      for (const f of rec.fields) {
        all.push({
          key: f.key,
          value: f.value,
          source: f.source
        });
      }
    }
    return all;
  }

  getAllFilesSummary() {
    return [...this.filesMap.values()].map((r) => ({
      name: r.name,
      path: r.path,
      origin: r.origin,
      snippet: r.snippet,
      fields: r.fields,
      status: r.status,
      indexedAt: r.indexedAt
    }));
  }

  /**
   * Search indexed opt-in files by content, filename, or extracted fact fields.
   * Locked API Contract: returns { files: [ { name, path, snippet, fields } ] }
   */
  search(query = "") {
    const q = String(query || "").trim().toLowerCase();
    const records = [...this.filesMap.values()];

    if (!q) {
      return {
        files: records.map((r) => ({
          name: r.name,
          path: r.path,
          snippet: r.snippet,
          fields: r.fields
        }))
      };
    }

    const tokens = q.split(/\s+/).filter((t) => t.length >= 2);
    const scored = [];

    for (const r of records) {
      const hayName = r.name.toLowerCase();
      const hayText = (r.text || "").toLowerCase();
      const hayFields = r.fields.map((f) => `${f.key} ${f.value}`).join(" ").toLowerCase();
      const combined = `${hayName} ${hayFields} ${hayText}`;

      let score = 0;
      if (hayName.includes(q)) score += 10;
      if (hayFields.includes(q)) score += 8;
      if (hayText.includes(q)) score += 6;

      let matchedTokens = 0;
      for (const tok of tokens) {
        if (hayName.includes(tok)) {
          score += 4;
          matchedTokens++;
        } else if (hayFields.includes(tok)) {
          score += 3;
          matchedTokens++;
        } else if (hayText.includes(tok)) {
          score += 2;
          matchedTokens++;
        }
      }

      // Bonus for semantic synonyms (e.g. "grades" <-> "marksheet" / "cgpa" / "semester")
      const synonymGroups = [
        ["grade", "grades", "marksheet", "marks", "cgpa", "sgpa", "transcript", "result", "sem", "semester"],
        ["id", "identity", "passport", "license", "card", "proof", "dob"],
        ["resume", "cv", "profile", "skills", "experience", "project"],
        ["ticket", "train", "flight", "pnr", "boarding", "booking", "itinerary", "hotel"]
      ];
      for (const group of synonymGroups) {
        const qHit = tokens.some((t) => group.includes(t));
        const docHit = group.some((g) => combined.includes(g));
        if (qHit && docHit) score += 2;
      }

      if (score > 0 || matchedTokens > 0) {
        // Build contextual snippet around first matched token
        let snippet = r.snippet;
        const cleanFull = (r.text || "").replace(/\s+/g, " ");
        const firstTok = tokens.find((t) => cleanFull.toLowerCase().includes(t)) || q;
        const idx = cleanFull.toLowerCase().indexOf(firstTok);
        if (idx >= 0) {
          const start = Math.max(0, idx - 60);
          const end = Math.min(cleanFull.length, idx + 160);
          snippet = (start > 0 ? "..." : "") + cleanFull.slice(start, end) + (end < cleanFull.length ? "..." : "");
        }

        scored.push({
          score,
          file: {
            name: r.name,
            path: r.path,
            snippet,
            fields: r.fields
          }
        });
      }
    }

    scored.sort((a, b) => b.score - a.score);
    return {
      files: scored.map((s) => s.file)
    };
  }

  async close() {
    for (const w of this.watchers) {
      await w.close();
    }
    this.watchers = [];
  }
}

module.exports = {
  SafeFolderStore,
  redactSensitiveText,
  extractFactsFromText
};
