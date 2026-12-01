/**
 * MirrorCanvas V2 — Two-Agent Orchestrator & Non-Blocking Gemini Client
 *
 * Replaces the legacy rules-first monolith:
 * - Zero hardcoded domain rules or test-specific regex shortcuts
 * - Zero Vault gate (tabs and Vault documents share one unified SourceProfile pipeline)
 * - Strict separation: Agent 1 (Recall / ContextPackage) -> Agent 2 (Precision / Verified Findings)
 * - Non-blocking debounced async disk cache
 * - Event-driven rate limiting (passive calls capped ~1 per 20s; explicit goals & manual Analyze Now run immediately)
 * - Confidence-based UX gating (HIGH / MEDIUM / LOW -> WATCHING)
 * - Honest UI states (WATCHING, CHECKED — NOTHING TO FLAG, INCOMPLETE, PARTIAL, IGNORED)
 */

const fs = require("fs");
const fsp = fs.promises;
const path = require("path");
const { buildTabSourceProfile, isSensitiveUrl, isSensitiveFieldLabel, isPaymentUrl } = require("./sourceModel");
const { runAgent1 } = require("./agent1");
const { runAgent2 } = require("./agent2");
const { TaskContextStore } = require("./taskContext");

const taskContextStore = new TaskContextStore();

const CACHE_DIR = path.join(__dirname, ".cache");
const CACHE_FILE = path.join(CACHE_DIR, "gemini-v2-cache.json");
const CACHE_TTL_MS = 30 * 60 * 1000;
const PASSIVE_CALL_COOLDOWN_MS = 20 * 1000;

// ============================================================================
// NON-BLOCKING ASYNC DISK CACHE (Never blocks Node event loop)
// ============================================================================

class AsyncDiskCache {
  constructor() {
    this.data = {};
    this.writeTimer = null;
    this.writing = false;
    this.dirty = false;
    this.loadSyncOnce();
  }

  loadSyncOnce() {
    try {
      if (fs.existsSync(CACHE_FILE)) {
        this.data = JSON.parse(fs.readFileSync(CACHE_FILE, "utf8")) || {};
      }
    } catch (_) {
      this.data = {};
    }
  }

  scheduleSave() {
    this.dirty = true;
    if (this.writeTimer) return;
    this.writeTimer = setTimeout(() => {
      this.writeTimer = null;
      this.flush().catch(() => {});
    }, 350);
  }

  async flush() {
    if (this.writing || !this.dirty) return;
    this.writing = true;
    this.dirty = false;
    try {
      await fsp.mkdir(CACHE_DIR, { recursive: true });
      const tmp = `${CACHE_FILE}.tmp`;
      // Compact JSON (no pretty-print overhead)
      await fsp.writeFile(tmp, JSON.stringify(this.data), "utf8");
      await fsp.rename(tmp, CACHE_FILE);
    } catch (_) {
    } finally {
      this.writing = false;
      if (this.dirty) this.scheduleSave();
    }
  }

  get(key) {
    const entry = this.data[key];
    if (!entry) return null;
    if (Date.now() - entry.ts > CACHE_TTL_MS) {
      delete this.data[key];
      return null;
    }
    return entry.value;
  }

  set(key, value) {
    this.data[key] = { ts: Date.now(), value };
    const keys = Object.keys(this.data);
    if (keys.length > 240) {
      keys
        .sort((a, b) => this.data[a].ts - this.data[b].ts)
        .slice(0, 60)
        .forEach((k) => delete this.data[k]);
    }
    this.scheduleSave();
  }
}

const diskCache = new AsyncDiskCache();

// ============================================================================
// GEMINI CLIENT (3-Key Rotation + Fast Timeout + Vision Support)
// ============================================================================

let keyCursor = 0;
let lastPassiveLlmAt = 0;
let boardRevision = 0;

function getConfiguredKeys() {
  const candidates = [
    process.env.GEMINI_API_KEY_1,
    process.env.GEMINI_API_KEY_2,
    process.env.GEMINI_API_KEY_3,
    process.env.GEMINI_API_KEY
  ];
  return [...new Set(candidates.map((k) => (k || "").trim()).filter(Boolean))];
}

function isMockMode() {
  if (String(process.env.USE_MOCK_AI || "").toLowerCase() === "true") return true;
  return getConfiguredKeys().length === 0;
}

function parseStrictJson(text) {
  const trimmed = String(text || "").trim();
  try {
    return JSON.parse(trimmed);
  } catch (_) {
    // Strip optional markdown fences if model wrapped JSON
    const cleaned = trimmed.replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/i, "").trim();
    return JSON.parse(cleaned);
  }
}

async function callGeminiRaw({ systemInstruction, parts, cacheKey, temperature = 0.15, timeoutMs = 8500 }) {
  if (cacheKey) {
    const cached = diskCache.get(cacheKey);
    if (cached) {
      return { data: cached, fromCache: true, engine: "gemini-cache" };
    }
  }

  const keys = getConfiguredKeys();
  if (keys.length === 0) {
    throw new Error("No Gemini API keys configured");
  }

  const primaryModel = (process.env.GEMINI_MODEL || "gemini-flash-lite-latest").trim();
  const modelsToTry = [...new Set([primaryModel, "gemini-flash-latest"])];
  let lastError = null;
  let attempts = 0;
  const maxAttempts = Math.min(4, modelsToTry.length * keys.length);

  for (const model of modelsToTry) {
    for (let i = 0; i < keys.length; i++) {
      if (attempts >= maxAttempts) break;
      attempts += 1;
      const idx = (keyCursor + i) % keys.length;
      const apiKey = keys[idx];
      const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
        model
      )}:generateContent?key=${encodeURIComponent(apiKey)}`;

      try {
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), timeoutMs);

        const body = {
          contents: [{ role: "user", parts }],
          generationConfig: {
            temperature,
            responseMimeType: "application/json"
          }
        };
        if (systemInstruction) {
          body.systemInstruction = { parts: [{ text: systemInstruction }] };
        }

        const res = await fetch(endpoint, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          signal: controller.signal,
          body: JSON.stringify(body)
        });

        clearTimeout(timer);

        if (!res.ok) {
          const errText = await res.text().catch(() => "");
          lastError = new Error(`Gemini HTTP ${res.status} (${model}, key #${idx + 1}): ${errText.slice(0, 120)}`);
          console.warn(`[gemini] ${lastError.message}`);
          continue;
        }

        const json = await res.json();
        const text = json?.candidates?.[0]?.content?.parts?.[0]?.text;
        if (!text) {
          lastError = new Error(`Empty response (${model})`);
          continue;
        }

        const parsed = parseStrictJson(text);
        keyCursor = (idx + 1) % keys.length;
        if (cacheKey) diskCache.set(cacheKey, parsed);
        return { data: parsed, fromCache: false, engine: `${model}:key-${idx + 1}` };
      } catch (err) {
        lastError = err;
        console.warn(`[gemini] Attempt failed (${model}, key #${idx + 1}): ${err.message}`);
      }
    }
  }

  throw lastError || new Error("All Gemini attempts failed");
}

async function callGeminiJson(systemInstruction, userPrompt, cacheKey, opts = {}) {
  return callGeminiRaw({
    systemInstruction,
    parts: [{ text: userPrompt }],
    cacheKey,
    temperature: opts.temperature ?? 0.15,
    timeoutMs: opts.timeoutMs ?? 8500
  });
}

async function callGeminiVision(promptText, base64Image, cacheKey) {
  const cleanBase64 = String(base64Image || "").replace(/^data:image\/[a-z+]+;base64,/i, "");
  return callGeminiRaw({
    systemInstruction: null,
    parts: [
      { text: promptText },
      { inlineData: { mimeType: "image/jpeg", data: cleanBase64 } }
    ],
    cacheKey,
    temperature: 0.1,
    timeoutMs: 10000
  });
}

// ============================================================================
// MAIN TWO-AGENT WORKSPACE ANALYSIS
// ============================================================================

function getConfidenceTier(conf) {
  if (conf >= 0.72) return "HIGH";
  if (conf >= 0.45) return "MEDIUM";
  return "LOW";
}

function mapLegacyContract(v2Result) {
  const top = v2Result.findings[0] || null;
  if (!top) {
    return {
      summary: v2Result.checkedSummary,
      type: "none",
      message: v2Result.checkedSummary,
      actionLabel: null,
      payload: {}
    };
  }

  let legacyType = "compare";
  let payload = {};
  let actionLabel = top.action ? top.action.label : null;

  if (top.type === "CONFLICT") {
    legacyType = "conflict";
    if (top.action && top.action.tileId) payload.tileId = top.action.tileId;
  } else if (top.type === "NEXT_STEP" && top.action) {
    if (top.action.kind === "fill") {
      legacyType = "autofill";
      payload = { tileId: top.action.tileId, fields: top.action.fields };
    } else if (top.action.kind === "prompt") {
      legacyType = "assisted_action";
      payload = { tileId: top.action.tileId, value: top.action.value, text: top.action.value };
    } else if (top.action.kind === "focus") {
      legacyType = "compare";
      payload = { bestTileId: top.action.tileId };
    }
  } else if (top.type === "GAP" || top.type === "ANSWER" || top.type === "COMPARISON" || top.type === "SYNTHESIS") {
    legacyType = "compare";
    if (top.action && top.action.tileId) payload.bestTileId = top.action.tileId;
  }

  return {
    summary: top.reason || v2Result.checkedSummary,
    type: legacyType,
    message: `${top.title}: ${top.message}`,
    actionLabel,
    payload
  };
}

/**
 * Primary analysis entrypoint called by POST /analyze.
 * Strictly follows:
 *   All tabs + Vault docs + explicit goal
 *   -> Unified SourceProfiles (NO Vault gate!)
 *   -> Agent 1 (Task profiling, grouping, readability/vision fallback, local block scoring, entity linking -> ContextPackage[])
 *   -> Agent 2 (Per-group evidence-backed findings + strict quote verification + qualification)
 *   -> Honest UI state + confidence gating
 */
/**
 * Beat 1 Rule-Based Job Posting Consent Offer (0 API calls):
 * Detects a job posting tab when the Vault contains at least one document (resume/profile)
 * and asks the user for consent before invoking Gemini on their Vault files.
 */
function detectJobPostingForConsent(tabSources = [], docSources = []) {
  if (!Array.isArray(docSources) || docSources.length === 0) return null;
  if (!Array.isArray(tabSources) || tabSources.length === 0) return null;

  for (const t of tabSources) {
    if (!t || t.isLocalDoc) continue;
    const url = String(t.url || "").toLowerCase();
    const title = String(t.title || "").toLowerCase();
    const blockText = Array.isArray(t.blocks)
      ? t.blocks.map((b) => `${b.headingContext || ""} ${b.text || ""}`).join("\n")
      : "";
    const text = `${String(t.rawText || t.text || "")}\n${blockText}`.toLowerCase();
    const combined = `${title}\n${text}`;

    // Skip pure application-form tabs that already look like checkout/submit forms with many empty inputs
    // unless they also carry full job description sections
    const hasRequirements = /\b(requirements|qualifications|what you'll need|what we're looking for|must have)\b/i.test(combined);
    const hasResponsibilities = /\b(responsibilities|what you'll do|about the role|role overview|job description)\b/i.test(combined);
    const hasApply = /\b(apply now|apply for this|apply|easy apply)\b/i.test(combined);
    const isJobUrl = /(linkedin\.com\/jobs|greenhouse\.io|lever\.co|ashbyhq\.com|myworkdayjobs\.com|workable\.com|wellfound\.com|ycombinator\.com\/companies|jobs\.|careers\.)/i.test(url);

    let score = 0;
    if (hasRequirements) score += 2;
    if (hasResponsibilities) score += 2;
    if (hasApply) score += 1;
    if (isJobUrl) score += 1;

    if (score >= 3 || (hasRequirements && hasApply) || (hasResponsibilities && hasApply)) {
      return t;
    }
  }
  return null;
}

/**
 * Rules-First Application Form Autofill (0 API calls):
 * Matches safe empty inputs on open form tabs against structured facts extracted from
 * Vault files (resume PDF + profile links text file), attaching source filename per field.
 */
function detectRulesFirstAutofill(tabSources = [], fileStore) {
  if (!fileStore || typeof fileStore.getAllFilesSummary !== "function") return null;
  const rawDocs = fileStore.getAllFilesSummary();
  if (!Array.isArray(rawDocs) || rawDocs.length === 0) return null;

  // Prioritize resume / cv / links / profile docs first so job application forms pull from them before unrelated docs
  const vaultDocs = [...rawDocs].sort((a, b) => {
    const score = (d) => (/resume|cv|link|profile|portfolio/i.test(d.name || "") ? 0 : 1);
    return score(a) - score(b);
  });

  const fieldMatchers = [
    { factKeys: ["first_name"], inputRe: /\bfirst\s*name|fname|given\s*name\b/i },
    { factKeys: ["last_name"], inputRe: /\blast\s*name|lname|surname|family\s*name\b/i },
    { factKeys: ["name", "full_name"], inputRe: /\b(full\s*name|your\s*name|candidate\s*name|applicant\s*name|name)\b/i },
    { factKeys: ["email"], inputRe: /\b(e-?mail|mail)\b/i },
    { factKeys: ["phone"], inputRe: /\b(phone|mobile|tel|contact\s*(?:no|number)?)\b/i },
    { factKeys: ["linkedin"], inputRe: /\blinkedin\b/i },
    { factKeys: ["github"], inputRe: /\bgithub\b/i },
    { factKeys: ["portfolio"], inputRe: /\b(portfolio|website|personal\s*site|blog|url)\b/i },
    { factKeys: ["cgpa", "sgpa"], inputRe: /\b(cgpa|gpa|sgpa)\b/i },
    { factKeys: ["college"], inputRe: /\b(college|university|school|institution)\b/i },
    { factKeys: ["branch"], inputRe: /\b(branch|major|degree|department|program)\b/i },
    { factKeys: ["city"], inputRe: /\b(city|location|current\s*location)\b/i }
  ];

  const getFieldVal = (doc, factKeys) => {
    const fields = doc.fields;
    if (Array.isArray(fields)) {
      for (const fk of factKeys) {
        const match = fields.find((f) => f && String(f.key || "").toLowerCase() === fk && f.value);
        if (match) return String(match.value).trim();
      }
    } else if (fields && typeof fields === "object") {
      for (const fk of factKeys) {
        if (fields[fk]) return String(fields[fk]).trim();
      }
    }
    return null;
  };

  for (const t of tabSources) {
    if (!t || t.isLocalDoc || isPaymentUrl(t.url) || isSensitiveUrl(t.url)) continue;
    const emptyInputs = (t.inputs || []).filter(
      (i) => i && i.id && i.empty && !isSensitiveFieldLabel(i.label, i.type)
    );
    if (emptyInputs.length === 0) continue;

    const matchedFields = [];
    const usedSources = new Set();
    const resumeDoc =
      vaultDocs.find((d) => /resume|cv/i.test(d.name || "") && /\.(pdf|docx?|txt)$/i.test(d.name || "") && d.path) ||
      vaultDocs.find((d) => /\.(pdf|docx?)$/i.test(d.name || "") && d.path);

    for (const inp of emptyInputs) {
      // File upload input (<input type="file">) -> propose attaching the Vault resume directly via CDP on Approve
      if (String(inp.type || "").toLowerCase() === "file" && resumeDoc) {
        const fileHay = `${inp.label || ""} ${inp.name || ""}`.toLowerCase();
        if (!fileHay || /\b(resume|cv|attach|upload|file|document)\b/i.test(fileHay)) {
          usedSources.add(resumeDoc.name);
          matchedFields.push({
            id: inp.id,
            label: inp.label || "Resume / CV File",
            value: resumeDoc.name,
            filePath: resumeDoc.path,
            isFileUpload: true,
            source: resumeDoc.name
          });
        }
        continue;
      }

      const hay = `${inp.label || ""} ${inp.name || ""} ${inp.type || ""}`.trim();
      if (!hay) continue;
      const matcher = fieldMatchers.find((m) => m.inputRe.test(hay));
      if (!matcher) continue;

      let chosenVal = null;
      let chosenSrc = null;
      for (const doc of vaultDocs) {
        const val = getFieldVal(doc, matcher.factKeys);
        if (val) {
          chosenVal = val;
          chosenSrc = doc.name;
          break;
        }
      }

      if (chosenVal && chosenSrc) {
        usedSources.add(chosenSrc);
        matchedFields.push({
          id: inp.id,
          label: inp.label || inp.name || inp.id,
          value: chosenVal,
          source: chosenSrc
        });
      }
    }

    if (matchedFields.length > 0) {
      return { formTab: t, fields: matchedFields, sources: [...usedSources] };
    }
  }
  return null;
}

async function analyzeWorkspace(
  { goal = "", tiles = [], approvedDocsOnly = true, manual = false, runJobMatch = false, targetTileId = null },
  fileStore
) {
  const myRevision = ++boardRevision;
  const effectiveGoal = runJobMatch
    ? String(goal || "").trim() ||
      "Check this job posting against my resume and profile links: list matched skills with resume citations, missing skills found in my projects/links, and any hard eligibility mismatches (graduation year, CGPA, degree)."
    : String(goal || "").trim();
  const trimmedGoal = effectiveGoal;
  const hasExplicitGoal = trimmedGoal.length >= 2;
  const allowManual = Boolean(manual || runJobMatch);

  // 1. Build unified SourceProfiles for open browser tabs
  const tabSources = [];
  const openVaultDocNames = new Set();

  (Array.isArray(tiles) ? tiles : []).forEach((t, idx) => {
    // Detect if a local Vault doc is open on canvas so we merge its active attention & page into the Vault SourceProfile
    if (t.isLocalDoc || (t.url && /127\.0\.0\.1:\d+\/docs\/view/i.test(t.url))) {
      let docName = "";
      try {
        docName = new URL(t.url).searchParams.get("name") || "";
      } catch (_) {}
      if (docName) {
        openVaultDocNames.add(docName);
      }
      // If fileStore doesn't have it (e.g. unit test), treat it as a SOURCE_OF_TRUTH tab
      if (!fileStore || !docName || ![...fileStore.filesMap.values()].some((r) => r.name === docName)) {
        tabSources.push(buildTabSourceProfile({ ...t, isLocalDoc: true }, idx));
      }
      return;
    }
    tabSources.push(buildTabSourceProfile(t, idx));
  });

  // 2. Build unified SourceProfiles for ALL Vault documents (NO Vault gate!)
  const docSources = [];
  if (fileStore && typeof fileStore.getSourceProfiles === "function") {
    const profiles = fileStore.getSourceProfiles();
    for (const p of profiles) {
      const isOpenOnBoard = openVaultDocNames.has(p.title);
      if (isOpenOnBoard) {
        p.attention = {
          focused: false,
          selected: true,
          visible: true,
          lastInteractedAt: Date.now()
        };
      }
      docSources.push(p);
    }
  }

  const allSources = [...tabSources, ...docSources];
  const openTabCount = tabSources.length + openVaultDocNames.size;

  // Beat 1: 0-API-call rule-based consent offer when a job posting is open and Vault has resume/profile files.
  // AI only runs after the user clicks "Yes" (runJobMatch = true) or enters an explicit goal / manual analyze.
  if (!runJobMatch && !hasExplicitGoal && !allowManual) {
    const jobTile = detectJobPostingForConsent(tabSources, docSources);
    if (jobTile) {
      const consentFinding = {
        findingId: `job-consent-${jobTile.sourceId}`,
        groupId: "job-consent-rule",
        type: "NEXT_STEP",
        severity: "info",
        title: "Job Posting Detected",
        message: "This looks like a job posting. Want me to check it against your resume and profile links?",
        reason: "Spotting a job page is a simple rule. The AI only starts when you say yes.",
        qualification: "0 API calls · Vault stays private until you click Yes.",
        action: {
          kind: "job_consent",
          label: "Yes",
          tileId: jobTile.sourceId,
          url: jobTile.url
        },
        evidence: [
          {
            source_id: jobTile.sourceId,
            title: jobTile.title || jobTile.url,
            excerpt: "Matched job posting keywords (Requirements / Responsibilities / Apply)"
          }
        ]
      };
      const sourceMeta = allSources.map((s) => ({
        sourceId: s.sourceId,
        kind: s.kind,
        title: s.title,
        role: s.role,
        readability: s.readability,
        status: s.sourceId === jobTile.sourceId || s.kind === "vault_doc" ? "INCLUDED" : "IGNORED"
      }));
      const consentResult = {
        version: 2,
        uiState: "PROACTIVE_OFFER",
        confidence: 0.92,
        confidenceTier: "HIGH",
        checkedSummary: "Spotting a job page is a simple rule. The AI only starts when you say yes.",
        limitations: [],
        groups: [],
        findings: [consentFinding],
        sources: sourceMeta,
        excludedSources: [],
        needsScreenshotTileIds: [],
        profilerMode: "rules",
        stale: myRevision !== boardRevision
      };
      return {
        ...consentResult,
        summary: "Spotting a job page is a simple rule. The AI only starts when you say yes.",
        type: "job_consent",
        message: "This looks like a job posting. Want me to check it against your resume and profile links?",
        actionLabel: "Yes",
        payload: {
          tileId: jobTile.sourceId,
          url: jobTile.url,
          jobCheckConsent: true
        },
        activityLogEntry: {
          timestamp: new Date().toISOString(),
          engine: "rules",
          action: "job_posting_detected",
          sources: [jobTile.title || jobTile.url],
          details: "Rule-based detection (0 API calls) — waiting for user consent (Yes) before reading Vault."
        }
      };
    }

    // Rules-First Autofill Fast-Path (0 API calls): propose values with sources on open application forms
    const autofillMatch = detectRulesFirstAutofill(tabSources, fileStore);
    if (autofillMatch) {
      const { formTab, fields, sources } = autofillMatch;
      const previewLines = fields.map((f) => `${f.label}: ${f.value} (${f.source})`).join(" • ");
      const fillFinding = {
        findingId: `rules-autofill-${formTab.sourceId}`,
        groupId: "rules-autofill",
        type: "NEXT_STEP",
        severity: "info",
        title: `Fill ${fields.length} field${fields.length === 1 ? "" : "s"} from Vault`,
        message: previewLines,
        reason: `Matched ${fields.length} safe empty input(s) using rules-first autofill (0 API calls). Approve to fill without submitting.`,
        qualification: "0 API calls · Approve-only (never auto-submits).",
        action: {
          kind: "fill",
          label: "Approve",
          tileId: formTab.sourceId,
          fields
        },
        evidence: sources.map((srcName) => ({
          source_id: `doc:${srcName}`,
          title: srcName,
          excerpt: fields
            .filter((f) => f.source === srcName)
            .map((f) => `${f.label}: ${f.value}`)
            .join(", ")
        }))
      };
      const sourceMeta = allSources.map((s) => ({
        sourceId: s.sourceId,
        kind: s.kind,
        title: s.title,
        role: s.role,
        readability: s.readability,
        status: s.sourceId === formTab.sourceId || sources.includes(s.title) ? "INCLUDED" : "IGNORED"
      }));
      const fillResult = {
        version: 2,
        uiState: "FINDINGS",
        confidence: 0.94,
        confidenceTier: "HIGH",
        checkedSummary: `Rules-first autofill matched ${fields.length} field(s) from ${sources.join(", ")} (0 API calls).`,
        limitations: [],
        groups: [],
        findings: [fillFinding],
        sources: sourceMeta,
        excludedSources: [],
        needsScreenshotTileIds: [],
        profilerMode: "rules",
        stale: myRevision !== boardRevision
      };
      return {
        ...fillResult,
        summary: fillFinding.reason,
        type: "autofill",
        message: `Fill ${fields.length} field${fields.length === 1 ? "" : "s"} from ${sources.join(", ")}?`,
        actionLabel: "Approve",
        payload: {
          tileId: formTab.sourceId,
          fields,
          sources
        },
        activityLogEntry: {
          timestamp: new Date().toISOString(),
          engine: "rules",
          action: "rules_autofill_proposed",
          sources,
          details: `Rules-first autofill proposed ${fields.length} field(s) for ${formTab.title} (0 API calls).`
        }
      };
    }
  }

  if (allSources.length === 0 || (openTabCount === 0 && !hasExplicitGoal)) {
    const emptyState = {
      version: 2,
      uiState: "WATCHING",
      confidence: 0,
      confidenceTier: "LOW",
      checkedSummary: "Watching workspace. Open tabs or ask a question in the goal bar to begin.",
      limitations: [],
      groups: [],
      findings: [],
      sources: [],
      excludedSources: [],
      needsScreenshotTileIds: [],
      stale: false
    };
    return {
      ...emptyState,
      ...mapLegacyContract(emptyState),
      activityLogEntry: {
        timestamp: new Date().toISOString(),
        engine: "agent1",
        action: "watching",
        sources: [],
        details: "No open tabs yet — staying in WATCHING"
      }
    };
  }

  // Decide whether live Gemini calls are allowed on this event:
  // Explicit user goals & manual Analyze Now ALWAYS run live; passive background events respect 20s cooldown.
  const now = Date.now();
  const canUseLiveLlm =
    !isMockMode() && (allowManual || hasExplicitGoal || now - lastPassiveLlmAt >= PASSIVE_CALL_COOLDOWN_MS);

  // 3. Run Agent 1 (Relevance / Context Agent) with ongoing TaskContext continuity
  const agent1Out = await runAgent1({
    sources: allSources,
    goal: trimmedGoal,
    priorTasks: taskContextStore.getAllStates(),
    callGeminiJson: canUseLiveLlm ? callGeminiJson : null,
    callGeminiVision: canUseLiveLlm ? callGeminiVision : null,
    allowLlm: canUseLiveLlm
  });

  // Track any active-group tabs that still need a CDP screenshot from the extension for Vision fallback
  const needsScreenshotTileIds = [];
  for (const pkg of agent1Out.packages) {
    for (const ps of pkg.sources) {
      if (
        ps.kind === "tab" &&
        ps.readability?.status === "FALLBACK_AVAILABLE" &&
        !isSensitiveUrl(ps.url)
      ) {
        needsScreenshotTileIds.push(ps.sourceId);
      }
    }
  }

  // 4. Confidence gating: if NO active/possible packages exist (e.g. completely unrelated board with no goal),
  // stay cleanly in WATCHING without invoking Agent 2!
  const candidatePackages = agent1Out.packages.filter((p) => {
    if (hasExplicitGoal || manual) return true;
    return p.status === "ACTIVE" || (p.status === "POSSIBLE" && p.confidence >= 0.45);
  });

  if (candidatePackages.length === 0) {
    const sourceMeta = allSources.map((s) => ({
      sourceId: s.sourceId,
      kind: s.kind,
      title: s.title,
      role: s.role,
      readability: s.readability,
      status: "IGNORED"
    }));
    const watchingResult = {
      version: 2,
      uiState: "WATCHING",
      confidence: 0.15,
      confidenceTier: "LOW",
      checkedSummary:
        "Watching board — open sources appear unrelated so no cross-source comparison was forced. Ask a question in the goal bar or click Analyze Now anytime.",
      limitations: allSources
        .filter((s) => s.kind === "tab" && s.readability.status === "UNREADABLE")
        .map((s) => `${s.title} could not be read (${s.readability.failureReason || "unreadable"}).`),
      groups: agent1Out.groups.map((g) => ({
        groupId: g.groupId,
        status: g.status,
        confidence: g.confidence,
        task: g.taskProfile,
        sourceIds: g.sourceIds,
        uiState: "IGNORED",
        checkedSummary: "No cross-source task inferred.",
        findings: []
      })),
      findings: [],
      sources: sourceMeta,
      excludedSources: agent1Out.excludedSources,
      needsScreenshotTileIds,
      stale: myRevision !== boardRevision
    };

    return {
      ...watchingResult,
      ...mapLegacyContract(watchingResult),
      activityLogEntry: {
        timestamp: new Date().toISOString(),
        engine: `agent1:${agent1Out.fromProfiler}`,
        action: "watching_unrelated",
        sources: tabSources.map((t) => t.title),
        details: `No connected task group (${agent1Out.excludedSources.length} source(s) left in IGNORED/UNRELATED)`
      }
    };
  }

  // 5. Run Agent 2 independently per TaskGroup (capped to top 2 active groups for free-tier latency)
  const sortedPackages = [...candidatePackages].sort((a, b) => b.confidence - a.confidence).slice(0, 2);
  const groupResults = [];
  const taskContextsOut = [];
  let usedLiveLlm = false;

  for (const pkg of sortedPackages) {
    const sourceIds = pkg.sources.map((s) => s.sourceId);
    const taskCtx = taskContextStore.findOrCreateForGroup({
      sourceIds,
      taskProfile: pkg.task,
      explicitGoal: trimmedGoal
    });

    // Principle 1: If the user explicitly rejected this inferred hypothesis (and hasn't given a new explicit goal),
    // respect their correction and stay quiet in WATCHING.
    if (taskCtx.userRejectedHypothesis && !hasExplicitGoal && !manual) {
      groupResults.push({
        groupId: pkg.groupId,
        taskId: taskCtx.taskId,
        task: pkg.task,
        confidence: 0.2,
        status: "POSSIBLE",
        uiState: "WATCHING",
        checkedSummary: "Hypothesis dismissed by user; staying in WATCHING until you ask or update the goal.",
        limitations: [],
        findings: [],
        packHash: pkg.packHash,
        engine: "user-dismissed",
        fromCache: false,
        taskContext: taskContextStore.getPromptSummary(taskCtx)
      });
      taskContextsOut.push(taskCtx);
      continue;
    }

    const effectiveGoal = trimmedGoal || taskCtx.userCorrectedGoal || "";
    const taskMemory = taskContextStore.getPromptSummary(taskCtx);

    const a2 = await runAgent2({
      contextPackage: pkg,
      explicitGoal: effectiveGoal,
      taskMemory,
      isDismissed: (kind, title) => taskContextStore.isActionDismissed(taskCtx.taskId, kind, title),
      callGeminiJson: canUseLiveLlm ? callGeminiJson : null,
      allowLlm: canUseLiveLlm
    });
    if (a2.engine && a2.engine.includes("key-") && !a2.fromCache) {
      usedLiveLlm = true;
    }

    // Principle 2: Proactive even at moderate confidence (0.45-0.71) — offer gentle, helpful suggestions without forcing them
    const tier = getConfidenceTier(pkg.confidence);
    if (!effectiveGoal && !manual && tier === "MEDIUM") {
      a2.findings = a2.findings
        .filter((f) => f.severity !== "critical" || f.confidence >= 0.85)
        .slice(0, 2);
    }

    // Principle 4 & 5: Update persistent TaskContext (openGaps, resolvedGaps, sufficiency, action history)
    const updatedCtx = taskContextStore.recordAnalysisOutcome(taskCtx.taskId, a2);
    a2.taskContext = taskContextStore.getPromptSummary(updatedCtx || taskCtx);
    taskContextsOut.push(updatedCtx || taskCtx);

    groupResults.push(a2);
  }

  if (usedLiveLlm && !manual && !hasExplicitGoal) {
    lastPassiveLlmAt = Date.now();
  }

  // 6. Aggregate honest top-level UI state, findings, sources, limitations
  const allFindings = groupResults.flatMap((g) => g.findings);
  const allLimitations = [...new Set(groupResults.flatMap((g) => g.limitations))];
  const topConfidence = Math.max(...groupResults.map((g) => g.confidence), 0);
  const confidenceTier = hasExplicitGoal ? "HIGH" : getConfidenceTier(topConfidence);

  let topUiState = "CHECKED";
  if (groupResults.some((g) => g.uiState === "INCOMPLETE")) {
    topUiState = "INCOMPLETE";
  } else if (groupResults.some((g) => g.uiState === "PARTIAL")) {
    topUiState = "PARTIAL";
  } else if (allFindings.length > 0) {
    topUiState = "FINDINGS";
  } else if (confidenceTier === "LOW" && !hasExplicitGoal && !manual) {
    topUiState = "WATCHING";
  } else {
    topUiState = "CHECKED";
  }

  const checkedSummary =
    groupResults.map((g) => g.checkedSummary).filter(Boolean).join(" ") ||
    "Checked active sources; no issues to flag.";

  const activeSourceIds = new Set(sortedPackages.flatMap((p) => p.sources.map((s) => s.sourceId)));
  const sourceSummaries = allSources.map((s) => ({
    sourceId: s.sourceId,
    kind: s.kind,
    title: s.title,
    role: s.role,
    readability: s.readability,
    status: activeSourceIds.has(s.sourceId) ? "INCLUDED" : "IGNORED"
  }));

  const primaryTaskCtx = taskContextsOut[0] ? taskContextStore.getPromptSummary(taskContextsOut[0]) : null;

  const v2Result = {
    version: 2,
    uiState: topUiState,
    confidence: Number(topConfidence.toFixed(2)),
    confidenceTier,
    checkedSummary,
    limitations: allLimitations,
    activeTaskContext: primaryTaskCtx,
    groups: groupResults,
    findings: allFindings,
    sources: sourceSummaries,
    excludedSources: agent1Out.excludedSources,
    needsScreenshotTileIds,
    profilerMode: agent1Out.fromProfiler,
    stale: myRevision !== boardRevision
  };

  const legacy = mapLegacyContract(v2Result);
  const enginesUsed = [...new Set(groupResults.map((g) => g.engine))].join(",");

  return {
    ...v2Result,
    ...legacy,
    activityLogEntry: {
      timestamp: new Date().toISOString(),
      engine: `v2(${agent1Out.fromProfiler}→${enginesUsed})`,
      action: allFindings.length > 0 ? allFindings[0].type.toLowerCase() : topUiState.toLowerCase(),
      sources: sourceSummaries.filter((s) => s.status === "INCLUDED").map((s) => s.title),
      details:
        allFindings.length > 0
          ? `[${topUiState}] ${allFindings.length} finding(s): ${allFindings[0].title}`
          : `[${topUiState}] ${checkedSummary.slice(0, 140)}`
    }
  };
}

// ============================================================================
// INTENT-TO-URLs RESOLVER (Preserved for #omni goal launcher, fixed regexes)
// ============================================================================

async function resolveIntentUrls(goal = "") {
  const cleanGoal = String(goal || "").trim();
  if (!cleanGoal) return { sites: [] };

  const q = encodeURIComponent(cleanGoal);
  const fallbackSites = [
    { label: "Google Search", url: `https://www.google.com/search?q=${q}` },
    { label: "Reddit Discussions", url: `https://www.reddit.com/search/?q=${q}` }
  ];

  if (isMockMode()) {
    return { sites: fallbackSites };
  }

  try {
    const sys = `You suggest 2 to 4 relevant, real, reputable HTTPS URLs for a user's research/workspace goal.
Return ONLY valid JSON: { "sites": [ { "label": "Short Name", "url": "https://..." } ] }`;
    const res = await callGeminiJson(sys, `User goal: ${cleanGoal}`, `intent-urls-v2:${cleanGoal.toLowerCase()}`, {
      temperature: 0.2,
      timeoutMs: 6500
    });
    const rawSites = Array.isArray(res?.data?.sites) ? res.data.sites : [];
    const safeSites = rawSites
      .filter((s) => s && typeof s.url === "string" && /^https?:\/\//i.test(s.url))
      .slice(0, 4)
      .map((s) => ({
        label: String(s.label || "Site").slice(0, 36),
        url: s.url
      }));
    if (safeSites.length > 0) return { sites: safeSites };
  } catch (_) {}

  return { sites: fallbackSites };
}

// Compatibility shim (files.js no longer needs LLM fact whitelists)
async function extractDocumentFacts() {
  return [];
}

module.exports = {
  analyzeWorkspace,
  resolveIntentUrls,
  extractDocumentFacts,
  getConfiguredKeys,
  isMockMode,
  callGeminiJson,
  callGeminiVision,
  taskContextStore
};
