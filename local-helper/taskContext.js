/**
 * MirrorCanvas V2.1 — Persistent TaskContext Working Memory
 *
 * Keeps continuity across browser events as the user works:
 * - Treats inferred intent as a correctable hypothesis (user correction ALWAYS overrides inference)
 * - Tracks decisionCriteria[], openGaps[], resolvedGaps[], and hasSufficientEvidence
 * - Remembers suggested, approved, and dismissed actions so MirrorCanvas never nags twice
 * - Automatically links newly opened tabs into the ongoing TaskContext so evidence accumulates
 */

const crypto = require("crypto");
const fs = require("fs");
const path = require("path");

function createEmptyStructuredState() {
  return {
    domain: null,
    parameters: {},
    facts: {},
    confirmed: [],
    inferred: [],
    unverified: [],
    flights: { shortlisted: [], selected: null },
    hotels: { shortlisted: [], selected: null },
    itinerary: [],
    geoCache: {},
    changeHistory: [],
    selections: [],
    timings: [],
    unresolvedConstraints: []
  };
}

function ensureStructuredState(ctx) {
  if (!ctx) return null;
  if (!ctx.structuredState || typeof ctx.structuredState !== "object") {
    ctx.structuredState = createEmptyStructuredState();
    return ctx.structuredState;
  }
  const st = ctx.structuredState;
  if (!st.parameters) st.parameters = {};
  if (!st.facts) st.facts = {};
  if (!Array.isArray(st.confirmed)) st.confirmed = [];
  if (!Array.isArray(st.inferred)) st.inferred = [];
  if (!Array.isArray(st.unverified)) st.unverified = [];
  if (!st.flights || typeof st.flights !== "object") st.flights = { shortlisted: [], selected: null };
  if (!Array.isArray(st.flights.shortlisted)) st.flights.shortlisted = [];
  if (!st.hotels || typeof st.hotels !== "object") st.hotels = { shortlisted: [], selected: null };
  if (!Array.isArray(st.hotels.shortlisted)) st.hotels.shortlisted = [];
  if (!Array.isArray(st.itinerary)) st.itinerary = [];
  if (!st.geoCache || typeof st.geoCache !== "object") st.geoCache = {};
  if (!Array.isArray(st.changeHistory)) st.changeHistory = [];
  if (!Array.isArray(st.selections)) st.selections = [];
  if (!Array.isArray(st.timings)) st.timings = [];
  if (!Array.isArray(st.unresolvedConstraints)) st.unresolvedConstraints = [];
  return st;
}

function normalizeSig(text = "") {
  return String(text || "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim()
    .slice(0, 72);
}

function tokenOverlap(a = "", b = "") {
  const sa = new Set(normalizeSig(a).split(" ").filter((w) => w.length >= 3));
  const sb = new Set(normalizeSig(b).split(" ").filter((w) => w.length >= 3));
  if (sa.size === 0 || sb.size === 0) return 0;
  let inter = 0;
  for (const w of sa) if (sb.has(w)) inter += 1;
  return inter / Math.max(1, Math.min(sa.size, sb.size));
}

class TaskContextStore {
  constructor(opts = {}) {
    this.contexts = new Map(); // taskId -> TaskContext
    this.maxContexts = 25;
    this.persistEnabled = opts.persist !== false && process.env.MC_DISABLE_TASK_PERSIST !== "1";
    this.persistPath = opts.persistPath || path.join(__dirname, ".cache", "task-contexts.json");
    this._saveTimer = null;
    if (this.persistEnabled) {
      this._loadFromDisk();
    }
  }

  _loadFromDisk() {
    try {
      if (!fs.existsSync(this.persistPath)) return;
      const raw = fs.readFileSync(this.persistPath, "utf8");
      const parsed = JSON.parse(raw);
      const now = Date.now();
      const ttlMs = 6 * 60 * 60 * 1000; // 6-hour trip continuity across helper restarts
      if (Array.isArray(parsed)) {
        for (const item of parsed) {
          if (!item || !item.taskId) continue;
          if (now - (item.updatedAt || 0) > ttlMs) continue;
          ensureStructuredState(item);
          this.contexts.set(item.taskId, item);
        }
      }
    } catch (_) {}
  }

  _scheduleSave() {
    if (!this.persistEnabled) return;
    if (this._saveTimer) clearTimeout(this._saveTimer);
    this._saveTimer = setTimeout(() => {
      this._saveTimer = null;
      const payload = JSON.stringify([...this.contexts.values()].slice(-this.maxContexts), null, 2);
      const dir = path.dirname(this.persistPath);
      fs.promises
        .mkdir(dir, { recursive: true })
        .then(() => fs.promises.writeFile(this.persistPath, payload, "utf8"))
        .catch(() => {});
    }, 250);
  }

  /**
   * Finds an existing TaskContext that matches this group's sources (so adding a 3rd tab
   * continues the same task instead of starting from scratch) or creates a new one.
   */
  findOrCreateForGroup({ sourceIds = [], taskProfile = {}, explicitGoal = "" }) {
    const cleanIds = [...new Set((sourceIds || []).map(String))];
    const tabIds = cleanIds.filter((id) => !id.startsWith("doc:"));
    const now = Date.now();

    let bestMatch = null;
    let bestScore = 0;

    for (const ctx of this.contexts.values()) {
      // Ignore stale contexts older than 45 minutes
      if (now - ctx.updatedAt > 45 * 60 * 1000) continue;

      const prevSet = new Set(ctx.knownSourceIds);
      let sharedAll = 0;
      let sharedTabs = 0;
      for (const id of cleanIds) {
        if (prevSet.has(id)) {
          sharedAll += 1;
          if (!id.startsWith("doc:")) sharedTabs += 1;
        }
      }

      const overlapRatio =
        cleanIds.length > 0 && ctx.knownSourceIds.length > 0
          ? sharedAll / Math.min(cleanIds.length, ctx.knownSourceIds.length)
          : 0;

      const textSim = Math.max(
        tokenOverlap(ctx.userCorrectedGoal || ctx.hypothesis, taskProfile.task || ""),
        explicitGoal ? tokenOverlap(ctx.userCorrectedGoal || ctx.hypothesis, explicitGoal) : 0
      );

      let score = 0;
      if (sharedTabs >= 1 && overlapRatio >= 0.45) score += 0.65 + overlapRatio * 0.25;
      else if (sharedAll >= 2) score += 0.6;
      if (textSim >= 0.5) score += 0.35 * textSim;

      if (score > bestScore && score >= 0.55) {
        bestScore = score;
        bestMatch = ctx;
      }
    }

    if (bestMatch) {
      const newlyAddedSources = cleanIds.filter((id) => !bestMatch.knownSourceIds.includes(id));
      bestMatch.knownSourceIds = [...new Set([...bestMatch.knownSourceIds, ...cleanIds])].slice(-20);
      bestMatch.activeSourceIds = cleanIds;
      bestMatch.newlyAddedSources = newlyAddedSources;
      bestMatch.turnCount += 1;
      bestMatch.updatedAt = now;

      // Update hypothesis only if the user hasn't manually corrected/pinned it
      if (!bestMatch.userCorrectedGoal && taskProfile.task) {
        bestMatch.hypothesis = String(taskProfile.task).slice(0, 140);
      }
      if (Array.isArray(taskProfile.careAbout) && taskProfile.careAbout.length > 0) {
        bestMatch.decisionCriteria = [
          ...new Set([...bestMatch.decisionCriteria, ...taskProfile.careAbout.map(String)])
        ].slice(0, 12);
      }
      return bestMatch;
    }

    const taskId = `task_${crypto.randomBytes(4).toString("hex")}`;
    const created = {
      taskId,
      hypothesis: String(explicitGoal || taskProfile.task || "Active workspace task").slice(0, 140),
      objective: String(taskProfile.objective || explicitGoal || "").slice(0, 240),
      userCorrectedGoal: null,
      userConfirmed: Boolean(explicitGoal),
      userRejectedHypothesis: false,
      decisionCriteria: Array.isArray(taskProfile.careAbout) ? taskProfile.careAbout.map(String).slice(0, 12) : [],
      openGaps: [],
      resolvedGaps: [],
      hasSufficientEvidence: false,
      sufficiencyReason: "",
      knownSourceIds: cleanIds,
      activeSourceIds: cleanIds,
      newlyAddedSources: [],
      suggestedActions: [],
      approvedActions: [],
      dismissedActions: [],
      conversationHistory: [],
      userConstraints: [],
      structuredState: createEmptyStructuredState(),
      turnCount: 1,
      createdAt: now,
      updatedAt: now
    };

    this.contexts.set(taskId, created);
    this.prune();
    return created;
  }

  getById(taskId) {
    return taskId ? this.contexts.get(taskId) || null : null;
  }

  createConversationalTask(initialMessage = "") {
    const now = Date.now();
    const taskId = `task_${crypto.randomBytes(4).toString("hex")}`;
    const created = {
      taskId,
      hypothesis: String(initialMessage || "New workspace goal").slice(0, 140),
      objective: String(initialMessage || "").slice(0, 240),
      userCorrectedGoal: null,
      userConfirmed: true,
      userRejectedHypothesis: false,
      decisionCriteria: [],
      openGaps: [],
      resolvedGaps: [],
      hasSufficientEvidence: false,
      sufficiencyReason: "",
      knownSourceIds: [],
      activeSourceIds: [],
      newlyAddedSources: [],
      suggestedActions: [],
      approvedActions: [],
      dismissedActions: [],
      conversationHistory: [],
      userConstraints: [],
      structuredState: createEmptyStructuredState(),
      turnCount: 0,
      createdAt: now,
      updatedAt: now
    };
    this.contexts.set(taskId, created);
    this.prune();
    return created;
  }

  /**
   * Generic structured-state merger (works for travel, PC builds, applications, etc.)
   * Preserves provenance & separates confirmed, inferred, and unverified facts.
   * NEVER overwrites a confirmed fact with an inferred guess.
   */
  mergeStructuredState(taskId, patch = {}) {
    const ctx = this.contexts.get(taskId);
    if (!ctx) return null;
    if (!ctx.structuredState) {
      ctx.structuredState = {
        domain: null,
        parameters: {},
        facts: {},
        confirmed: [],
        inferred: [],
        unverified: [],
        selections: [],
        timings: [],
        unresolvedConstraints: []
      };
    }
    const st = ctx.structuredState;
    if (!st.facts) st.facts = {};
    if (!Array.isArray(st.unverified)) st.unverified = [];
    const now = Date.now();

    if (patch.domain) {
      st.domain = String(patch.domain).slice(0, 40);
    }

    // Provenance-aware facts merge: { key: { value, status: "confirmed"|"inferred"|"unverified", sourceId, sourceTitle } }
    if (patch.facts && typeof patch.facts === "object") {
      for (const [k, raw] of Object.entries(patch.facts)) {
        if (!raw || typeof raw !== "object") continue;
        const val = raw.value !== null && raw.value !== undefined ? String(raw.value).trim().slice(0, 140) : "";
        const nextStatus = ["confirmed", "inferred", "unverified"].includes(raw.status) ? raw.status : "inferred";
        const prev = st.facts[k];

        // Never overwrite a confirmed fact with an inferred/unverified guess
        if (prev && prev.status === "confirmed" && nextStatus !== "confirmed") {
          continue;
        }
        if (!val && nextStatus !== "unverified") continue;

        st.facts[k] = {
          key: k,
          value: val,
          status: nextStatus,
          sourceId: String(raw.sourceId || "user").slice(0, 80),
          sourceTitle: String(raw.sourceTitle || "User message").slice(0, 120),
          note: raw.note ? String(raw.note).slice(0, 160) : undefined,
          updatedAt: now
        };
        if (val) {
          st.parameters[k] = val;
        }
      }
    }

    if (patch.parameters && typeof patch.parameters === "object") {
      for (const [k, v] of Object.entries(patch.parameters)) {
        if (v !== null && v !== undefined && String(v).trim()) {
          const cleanVal = String(v).trim().slice(0, 120);
          const prev = st.facts[k];
          const paramStatus = patch.parameterStatus === "inferred" ? "inferred" : "confirmed";
          if (prev && prev.status === "confirmed" && paramStatus !== "confirmed") continue;
          st.parameters[k] = cleanVal;
          if (!patch.facts || !patch.facts[k]) {
            st.facts[k] = {
              key: k,
              value: cleanVal,
              status: paramStatus,
              sourceId: String(patch.sourceId || "user").slice(0, 80),
              sourceTitle: String(patch.sourceTitle || "User message").slice(0, 120),
              updatedAt: now
            };
          }
        }
      }
    }

    if (Array.isArray(patch.unverified)) {
      const mergedUnv = [];
      const seen = new Set();
      for (const item of [...st.unverified, ...patch.unverified]) {
        const text = typeof item === "string" ? item.trim() : String(item?.text || "").trim();
        if (!text) continue;
        const sig = normalizeSig(text);
        if (seen.has(sig)) continue;
        seen.add(sig);
        mergedUnv.push(
          typeof item === "string"
            ? { text: text.slice(0, 160), sourceId: "system", updatedAt: now }
            : {
                text: text.slice(0, 160),
                sourceId: String(item.sourceId || "system").slice(0, 80),
                updatedAt: item.updatedAt || now
              }
        );
      }
      st.unverified = mergedUnv.slice(-10);
    }

    if (Array.isArray(patch.resolveUnverified) && patch.resolveUnverified.length > 0) {
      const patterns = patch.resolveUnverified.map((p) => String(p).toLowerCase());
      st.unverified = st.unverified.filter((u) => {
        const low = String(u.text || u).toLowerCase();
        return !patterns.some((pat) => low.includes(pat));
      });
    }

    if (Array.isArray(patch.selections)) {
      for (const sel of patch.selections) {
        if (!sel || !sel.label) continue;
        const idx = st.selections.findIndex(
          (s) => s.category === sel.category && normalizeSig(s.label) === normalizeSig(sel.label)
        );
        const item = {
          category: String(sel.category || "option").slice(0, 40),
          label: String(sel.label).slice(0, 140),
          details: String(sel.details || "").slice(0, 240),
          sourceId: sel.sourceId || "user",
          sourceTitle: sel.sourceTitle || sel.sourceId || "user",
          confirmed: Boolean(sel.confirmed),
          updatedAt: now
        };
        if (idx >= 0) st.selections[idx] = { ...st.selections[idx], ...item };
        else st.selections.push(item);
      }
      st.selections = st.selections.slice(-12);
    }
    if (Array.isArray(patch.timings)) {
      for (const t of patch.timings) {
        if (!t || !t.label) continue;
        const idx = st.timings.findIndex((x) => normalizeSig(x.label) === normalizeSig(t.label));
        const item = {
          label: String(t.label).slice(0, 60),
          date: t.date ? String(t.date).slice(0, 30) : undefined,
          time: t.time ? String(t.time).slice(0, 30) : undefined,
          sourceId: t.sourceId || "board",
          sourceTitle: t.sourceTitle || t.sourceId || "board",
          confirmed: Boolean(t.confirmed),
          updatedAt: now
        };
        if (idx >= 0) st.timings[idx] = { ...st.timings[idx], ...item };
        else st.timings.push(item);
      }
      st.timings = st.timings.slice(-12);
    }
    if (Array.isArray(patch.unresolvedConstraints)) {
      st.unresolvedConstraints = [
        ...new Set([...st.unresolvedConstraints, ...patch.unresolvedConstraints.map(String)])
      ].slice(-10);
    }

    // Recompute clean confirmed[] and inferred[] arrays from facts map
    st.confirmed = Object.values(st.facts)
      .filter((f) => f.status === "confirmed" && f.value)
      .map((f) => ({ key: f.key, value: f.value, sourceId: f.sourceId, sourceTitle: f.sourceTitle }));
    st.inferred = Object.values(st.facts)
      .filter((f) => f.status === "inferred" && f.value)
      .map((f) => ({ key: f.key, value: f.value, sourceId: f.sourceId, sourceTitle: f.sourceTitle, note: f.note }));

    ctx.updatedAt = now;
    this._scheduleSave();
    return st;
  }

  /**
   * Shortlist or select a flight/hotel option with full source provenance.
   * Records a changeHistory entry whenever replacing an already-selected option
   * so downstream dependency/cascade re-evaluation knows exactly what changed.
   */
  upsertTripOption(taskId, category, option = {}, { select = false } = {}) {
    const ctx = this.contexts.get(taskId);
    if (!ctx) return null;
    const st = ensureStructuredState(ctx);
    st.domain = "travel";
    const now = Date.now();
    const bucket = category === "hotel" ? st.hotels : st.flights;
    const prefix = category === "hotel" ? "htl" : "flt";

    const label = String(
      option.label ||
        (category === "hotel"
          ? option.name || "Hotel Option"
          : [option.airline, option.flightNumber].filter(Boolean).join(" ") || "Flight Option")
    )
      .trim()
      .slice(0, 140);

    const id = option.id || `${prefix}_${normalizeSig(label).replace(/\s+/g, "_").slice(0, 28) || crypto.randomBytes(3).toString("hex")}`;
    const normalized = {
      ...option,
      id,
      label,
      status: ["confirmed", "inferred", "unverified"].includes(option.status) ? option.status : select ? "confirmed" : "inferred",
      sourceId: String(option.sourceId || "user").slice(0, 80),
      sourceTitle: String(option.sourceTitle || option.sourceId || "User selection").slice(0, 120),
      quote: option.quote ? String(option.quote).slice(0, 220) : undefined,
      updatedAt: now
    };

    const existingIdx = bucket.shortlisted.findIndex((x) => x.id === id || normalizeSig(x.label) === normalizeSig(label));
    if (existingIdx >= 0) {
      bucket.shortlisted[existingIdx] = { ...bucket.shortlisted[existingIdx], ...normalized };
    } else {
      bucket.shortlisted.push(normalized);
      bucket.shortlisted = bucket.shortlisted.slice(-10);
    }

    let changeEvent = null;
    if (select) {
      const prev = bucket.selected;
      if (prev && prev.id !== normalized.id) {
        changeEvent = {
          at: now,
          category,
          prevId: prev.id,
          prevLabel: prev.label,
          nextId: normalized.id,
          nextLabel: normalized.label,
          sourceId: normalized.sourceId
        };
        st.changeHistory.push(changeEvent);
        st.changeHistory = st.changeHistory.slice(-20);
      }
      bucket.selected = { ...normalized, status: "confirmed" };
    }

    // Resolve matching unverified gap
    const resolveKey = category === "hotel" ? "hotel accommodation" : "flight options";
    st.unverified = (st.unverified || []).filter((u) => !String(u.text || u).toLowerCase().includes(resolveKey));

    // Keep legacy selections[] synced
    const selIdx = st.selections.findIndex((s) => s.category === category && normalizeSig(s.label) === normalizeSig(label));
    const legacySel = {
      category,
      label,
      details: String(option.details || option.area || option.arriveTime || "").slice(0, 200),
      sourceId: normalized.sourceId,
      sourceTitle: normalized.sourceTitle,
      confirmed: Boolean(select),
      updatedAt: now
    };
    if (selIdx >= 0) st.selections[selIdx] = legacySel;
    else st.selections.push(legacySel);

    ctx.updatedAt = now;
    this._scheduleSave();
    return { option: normalized, selected: bucket.selected, changeEvent };
  }

  clearTripSelection(taskId, category) {
    const ctx = this.contexts.get(taskId);
    if (!ctx) return null;
    const st = ensureStructuredState(ctx);
    const bucket = category === "hotel" ? st.hotels : st.flights;
    const prev = bucket.selected;
    bucket.selected = null;
    if (prev) {
      st.changeHistory.push({
        at: Date.now(),
        category,
        prevId: prev.id,
        prevLabel: prev.label,
        nextId: null,
        nextLabel: null,
        sourceId: "user"
      });
    }
    ctx.updatedAt = Date.now();
    this._scheduleSave();
    return st;
  }

  upsertItineraryItem(taskId, item = {}) {
    const ctx = this.contexts.get(taskId);
    if (!ctx || !item.name) return null;
    const st = ensureStructuredState(ctx);
    st.domain = "travel";
    const now = Date.now();
    const name = String(item.name).trim().slice(0, 120);
    const id = item.id || `act_${normalizeSig(name).replace(/\s+/g, "_").slice(0, 28) || crypto.randomBytes(3).toString("hex")}`;
    const entry = {
      id,
      name,
      area: item.area ? String(item.area).slice(0, 100) : null,
      plannedDate: item.plannedDate || null,
      plannedTime: item.plannedTime || null,
      visitingHours: item.visitingHours || null,
      closedDays: Array.isArray(item.closedDays) ? item.closedDays : [],
      reservationRequired: typeof item.reservationRequired === "boolean" ? item.reservationRequired : null,
      coords: item.coords || null,
      status: ["confirmed", "inferred", "unverified"].includes(item.status) ? item.status : "inferred",
      sourceId: String(item.sourceId || "board").slice(0, 80),
      sourceTitle: String(item.sourceTitle || item.sourceId || "Board source").slice(0, 120),
      quote: item.quote ? String(item.quote).slice(0, 220) : undefined,
      updatedAt: now
    };

    const idx = st.itinerary.findIndex((x) => x.id === id || normalizeSig(x.name) === normalizeSig(name));
    if (idx >= 0) st.itinerary[idx] = { ...st.itinerary[idx], ...entry };
    else st.itinerary.push(entry);
    st.itinerary = st.itinerary.slice(-20);

    ctx.updatedAt = now;
    this._scheduleSave();
    return entry;
  }

  setGeoCacheEntry(taskId, key, geoResult) {
    const ctx = this.contexts.get(taskId);
    if (!ctx || !key || !geoResult) return null;
    const st = ensureStructuredState(ctx);
    st.geoCache[String(key).toLowerCase().slice(0, 140)] = {
      ...geoResult,
      fetchedAt: Date.now()
    };
    ctx.updatedAt = Date.now();
    this._scheduleSave();
    return st.geoCache[String(key).toLowerCase().slice(0, 140)];
  }

  getActiveTravelTask(taskId = null) {
    if (taskId) {
      const exact = this.contexts.get(taskId);
      if (exact) return exact;
    }
    const now = Date.now();
    const travelTasks = [...this.contexts.values()]
      .filter((t) => t.structuredState?.domain === "travel" && now - (t.updatedAt || 0) <= 6 * 60 * 60 * 1000)
      .sort((a, b) => b.updatedAt - a.updatedAt);
    return travelTasks[0] || null;
  }

  appendConversationTurn(taskId, role, text, extras = {}) {
    const ctx = this.contexts.get(taskId);
    if (!ctx) return null;
    ctx.conversationHistory = Array.isArray(ctx.conversationHistory) ? ctx.conversationHistory : [];
    ctx.conversationHistory.push({
      role: role === "assistant" ? "assistant" : "user",
      text: String(text || "").slice(0, 1600),
      at: Date.now(),
      ...extras
    });
    if (ctx.conversationHistory.length > 24) {
      ctx.conversationHistory = ctx.conversationHistory.slice(-24);
    }
    if (Array.isArray(extras.constraints) && extras.constraints.length > 0) {
      ctx.userConstraints = [...new Set([...(ctx.userConstraints || []), ...extras.constraints.map(String)])].slice(0, 12);
    }
    ctx.updatedAt = Date.now();
    return ctx;
  }

  /**
   * Updates TaskContext after Agent 2 finishes reasoning:
   * - Merges new openGaps, automatically moves resolved gaps into resolvedGaps[]
   * - Updates hasSufficientEvidence & sufficiencyReason
   * - Records newly suggested actions
   */
  recordAnalysisOutcome(taskId, outcome = {}) {
    const ctx = this.contexts.get(taskId);
    if (!ctx) return null;
    const now = Date.now();

    if (outcome.decisionHypothesis && !ctx.userCorrectedGoal) {
      ctx.hypothesis = String(outcome.decisionHypothesis).slice(0, 140);
    }
    if (Array.isArray(outcome.decisionCriteria) && outcome.decisionCriteria.length > 0) {
      ctx.decisionCriteria = [
        ...new Set([...ctx.decisionCriteria, ...outcome.decisionCriteria.map(String)])
      ].slice(0, 12);
    }

    // 1. Mark explicitly resolved gaps from Agent 2
    const resolvedTexts = Array.isArray(outcome.resolvedGaps) ? outcome.resolvedGaps.map(String) : [];
    const newGapTexts = Array.isArray(outcome.openGaps) ? outcome.openGaps.map(String) : [];

    // Also infer gaps from GAP findings if outcome.openGaps wasn't explicitly populated
    for (const f of outcome.findings || []) {
      if (f.type === "GAP" && f.title) {
        if (!newGapTexts.some((g) => tokenOverlap(g, f.title) >= 0.6)) {
          newGapTexts.push(f.title);
        }
      }
    }

    const stillOpen = [];
    for (const existing of ctx.openGaps) {
      const explicitlyResolved = resolvedTexts.some((rt) => tokenOverlap(existing.text, rt) >= 0.45);
      const stillPresent = newGapTexts.some((ng) => tokenOverlap(existing.text, ng) >= 0.45);

      if (explicitlyResolved || (ctx.newlyAddedSources.length > 0 && !stillPresent)) {
        if (!ctx.resolvedGaps.some((rg) => tokenOverlap(rg.text, existing.text) >= 0.6)) {
          ctx.resolvedGaps.push({
            id: existing.id,
            text: existing.text,
            resolvedAt: now,
            resolvedBySources: ctx.newlyAddedSources.length > 0 ? [...ctx.newlyAddedSources] : ["board_update"]
          });
        }
      } else {
        stillOpen.push(existing);
      }
    }

    for (const gText of newGapTexts) {
      const clean = String(gText || "").trim().slice(0, 160);
      if (!clean) continue;
      const alreadyOpen = stillOpen.some((g) => tokenOverlap(g.text, clean) >= 0.55);
      const alreadyResolved = ctx.resolvedGaps.some((rg) => tokenOverlap(rg.text, clean) >= 0.65);
      if (!alreadyOpen && !alreadyResolved) {
        stillOpen.push({
          id: `gap_${normalizeSig(clean).slice(0, 24)}`,
          text: clean,
          firstSeenAt: now
        });
      }
    }

    ctx.openGaps = stillOpen.slice(0, 8);
    ctx.resolvedGaps = ctx.resolvedGaps.slice(-10);

    // 2. Sufficiency status (prevents endless research suggestions when user has enough info!)
    if (typeof outcome.hasSufficientEvidence === "boolean") {
      ctx.hasSufficientEvidence = outcome.hasSufficientEvidence;
    }
    if (outcome.sufficiencyReason) {
      ctx.sufficiencyReason = String(outcome.sufficiencyReason).slice(0, 220);
    }

    // 3. Track suggested actions
    for (const f of outcome.findings || []) {
      if (f.type === "NEXT_STEP" || f.action) {
        const sig = normalizeSig(`${f.action?.kind || f.type}:${f.title}`);
        if (!ctx.suggestedActions.some((a) => a.sig === sig)) {
          ctx.suggestedActions.push({
            sig,
            title: f.title,
            kind: f.action?.kind || f.type,
            at: now
          });
        }
      }
    }
    ctx.suggestedActions = ctx.suggestedActions.slice(-20);
    ctx.updatedAt = now;
    return ctx;
  }

  /**
   * User feedback handler (called via POST /task/feedback):
   * - kind: "correct_goal" | "confirm_goal" | "reject_hypothesis" | "approve_action" | "dismiss_action"
   */
  applyUserFeedback({ taskId, kind, text = "", actionTitle = "", actionKind = "" }) {
    const ctx = this.contexts.get(taskId);
    if (!ctx) return null;
    const now = Date.now();

    if (kind === "correct_goal" && String(text || "").trim()) {
      ctx.userCorrectedGoal = String(text).trim().slice(0, 200);
      ctx.hypothesis = ctx.userCorrectedGoal;
      ctx.userConfirmed = true;
      ctx.userRejectedHypothesis = false;
      ctx.hasSufficientEvidence = false; // Re-evaluate under corrected goal
    } else if (kind === "confirm_goal") {
      ctx.userConfirmed = true;
      ctx.userRejectedHypothesis = false;
    } else if (kind === "reject_hypothesis") {
      ctx.userRejectedHypothesis = true;
      ctx.userConfirmed = false;
    } else if (kind === "approve_action") {
      const sig = normalizeSig(`${actionKind}:${actionTitle}`);
      if (!ctx.approvedActions.some((a) => a.sig === sig)) {
        ctx.approvedActions.push({ sig, title: actionTitle, kind: actionKind, at: now });
      }
    } else if (kind === "dismiss_action") {
      const sig = normalizeSig(`${actionKind}:${actionTitle}`);
      if (!ctx.dismissedActions.some((a) => a.sig === sig)) {
        ctx.dismissedActions.push({ sig, title: actionTitle, kind: actionKind, at: now });
      }
    }

    ctx.updatedAt = now;
    return ctx;
  }

  isActionDismissed(taskId, actionKind = "", actionTitle = "") {
    const ctx = this.contexts.get(taskId);
    if (!ctx) return false;
    const sig = normalizeSig(`${actionKind}:${actionTitle}`);
    return ctx.dismissedActions.some(
      (d) => d.sig === sig || tokenOverlap(d.title, actionTitle) >= 0.72
    );
  }

  /**
   * Compact, prompt-ready summary passed to Agent 1 & Agent 2 so they build on prior work.
   */
  getPromptSummary(ctx) {
    if (!ctx) return null;
    return {
      taskId: ctx.taskId,
      hypothesis: ctx.userCorrectedGoal || ctx.hypothesis,
      userConfirmed: ctx.userConfirmed,
      userCorrectedGoal: ctx.userCorrectedGoal,
      turnCount: ctx.turnCount,
      decisionCriteria: ctx.decisionCriteria,
      openGaps: ctx.openGaps.map((g) => g.text),
      resolvedGaps: ctx.resolvedGaps.map((g) => g.text),
      hasSufficientEvidence: ctx.hasSufficientEvidence,
      newlyAddedSources: ctx.newlyAddedSources,
      previouslyApprovedActions: ctx.approvedActions.slice(-5).map((a) => a.title),
      previouslyDismissedActions: ctx.dismissedActions.slice(-8).map((a) => a.title),
      userConstraints: (ctx.userConstraints || []).slice(0, 10),
      structuredState: ensureStructuredState(ctx)
    };
  }

  getAllStates() {
    return [...this.contexts.values()]
      .sort((a, b) => b.updatedAt - a.updatedAt)
      .slice(0, 10);
  }

  clear() {
    this.contexts.clear();
  }

  prune() {
    if (this.contexts.size <= this.maxContexts) return;
    const sorted = [...this.contexts.entries()].sort((a, b) => a[1].updatedAt - b[1].updatedAt);
    for (const [k] of sorted.slice(0, this.contexts.size - this.maxContexts)) {
      this.contexts.delete(k);
    }
  }
}

module.exports = {
  TaskContextStore,
  normalizeSig,
  tokenOverlap
};

