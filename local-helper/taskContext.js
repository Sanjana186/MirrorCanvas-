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
  constructor() {
    this.contexts = new Map(); // taskId -> TaskContext
    this.maxContexts = 25;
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
      turnCount: 1,
      createdAt: now,
      updatedAt: now
    };

    this.contexts.set(taskId, created);
    this.prune();
    return created;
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
      previouslyDismissedActions: ctx.dismissedActions.slice(-8).map((a) => a.title)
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

