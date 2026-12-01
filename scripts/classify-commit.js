#!/usr/bin/env node
/**
 * wHACKiest — Brownie Challenge 1 (Part 1)
 * Hunk-Level Intelligent Commit Classifier + Skeptic Reviewer + Blast Radius
 *
 * Parses `git diff --cached -U0` into individual hunks, classifies EVERY hunk
 * into the 9 wHACKiest prefixes with 1-line evidence, runs a Skeptic agent pass
 * to catch misclassifications (e.g. timeout/cache tweaks labeled polish/whack),
 * computes import-graph blast radius, and prints a clean Commit Receipt.
 */

const fs = require("fs");
const path = require("path");
const { execSync } = require("child_process");

const WHACKIEST_CATEGORIES = [
  { prefix: "whack", label: "New features", desc: "Adding new functionality, endpoints, or capabilities" },
  { prefix: "unbreak", label: "Bug fixes", desc: "Fixing bugs, crashes, null guards, or error handling" },
  { prefix: "polish", label: "UI/UX improvements", desc: "Styling, CSS, layout, typography, or visual polish" },
  { prefix: "brainwave", label: "AI/ML implementations", desc: "LLM prompts, model inference, OCR, or ML pipelines" },
  { prefix: "experiment", label: "Experiments and prototypes", desc: "Spikes, POCs, feature flags, or prototypes" },
  { prefix: "blueprint", label: "Architecture and refactoring", desc: "Core architecture, CI/CD, Git hooks, or structural refactors" },
  { prefix: "scribble", label: "Documentation", desc: "READMEs, specs, guides, or comment-only changes" },
  { prefix: "tune", label: "Performance improvements", desc: "Caching, debouncing, timeouts, throttling, or FPS tuning" },
  { prefix: "checkpoint", label: "Testing and validation", desc: "Tests, assertions, validation scripts, or mixed-bag checkpoints" }
];

const VALID_PREFIXES = new Set(WHACKIEST_CATEGORIES.map((c) => c.prefix));

function runGit(cmd, cwd) {
  try {
    return execSync(`git ${cmd}`, { cwd: cwd || process.cwd(), encoding: "utf8", stdio: ["pipe", "pipe", "pipe"] }).trim();
  } catch (_) {
    return "";
  }
}

function getRepoRoot(cwd) {
  return runGit("rev-parse --show-toplevel", cwd) || cwd || process.cwd();
}

function getGitDir(cwd) {
  return runGit("rev-parse --git-dir", cwd) || path.join(getRepoRoot(cwd), ".git");
}

function loadGeminiKey(repoRoot) {
  if (process.env.WHACKIEST_OFFLINE === "true") return null;
  const direct =
    process.env.GEMINI_API_KEY ||
    process.env.GEMINI_API_KEY_1 ||
    process.env.GEMINI_API_KEY_2 ||
    process.env.GEMINI_API_KEY_3;
  if (direct && direct.trim()) return direct.trim();

  for (const envPath of [path.join(repoRoot, ".env"), path.join(repoRoot, "local-helper", ".env")]) {
    if (!fs.existsSync(envPath)) continue;
    try {
      const content = fs.readFileSync(envPath, "utf8");
      for (const line of content.split(/\r?\n/)) {
        const m = line.match(/^\s*GEMINI_API_KEY(?:_[1-3])?\s*=\s*(.+?)\s*$/);
        if (m && m[1] && !m[1].startsWith("#")) {
          const val = m[1].replace(/^["']|["']$/g, "").trim();
          if (val.length > 15) return val;
        }
      }
    } catch (_) {}
  }
  return null;
}

/**
 * Parse unified=0 diff into discrete hunks: { file, startLine, added, removed }
 */
function parseDiffIntoHunks(diffText = "") {
  const hunks = [];
  let currentFile = null;
  let currentHunk = null;

  for (const line of String(diffText || "").split(/\r?\n/)) {
    const fileMatch = line.match(/^\+\+\+\s+b\/(.+)$/);
    if (fileMatch) {
      currentFile = fileMatch[1].trim();
      currentHunk = null;
      continue;
    }
    const hunkHeader = line.match(/^@@\s+-\d+(?:,\d+)?\s+\+(\d+)(?:,\d+)?\s+@@/);
    if (hunkHeader && currentFile) {
      currentHunk = {
        file: currentFile,
        startLine: parseInt(hunkHeader[1], 10) || 1,
        added: [],
        removed: []
      };
      hunks.push(currentHunk);
      continue;
    }
    if (!currentHunk) continue;
    if (line.startsWith("+") && !line.startsWith("+++")) {
      currentHunk.added.push(line.slice(1));
    } else if (line.startsWith("-") && !line.startsWith("---")) {
      currentHunk.removed.push(line.slice(1));
    }
  }
  return hunks;
}

/**
 * Classify a single hunk with deterministic evidence + a Skeptic verification pass.
 */
function classifyHunk(hunk) {
  const file = hunk.file || "";
  const lower = file.toLowerCase();
  const ext = path.extname(lower);
  const addedText = (hunk.added || []).join("\n");
  const nonEmptyAdded = (hunk.added || []).map((l) => l.trim()).filter(Boolean);

  let prefix = "whack";
  let evidence = `new logic in ${file}:${hunk.startLine}`;

  // 1. Comment-only or documentation file -> scribble
  const isCommentOnly =
    nonEmptyAdded.length > 0 &&
    nonEmptyAdded.every((l) => /^(\/\/|\/\*|\*|\*\/|#|--|<!--)/.test(l));
  if ([".md", ".mdx", ".txt", ".rst"].includes(ext) || isCommentOnly) {
    prefix = "scribble";
    evidence = isCommentOnly ? `comment-only update in ${file}:${hunk.startLine}` : `documentation edit in ${file}:${hunk.startLine}`;
  } else if (/(\.test\.|\.spec\.|__tests__|\/tests?\/|test-)/i.test(lower) || /\b(assert\.|expect\(|describe\(|it\()\b/.test(addedText)) {
    prefix = "checkpoint";
    evidence = `test/assertion change in ${file}:${hunk.startLine}`;
  } else if (/(^|\/)(experiment|spike|proto|playground|testing|poc)/i.test(lower) || /\b(FEATURE_FLAG|EXPERIMENTAL|USE_MOCK)\b/.test(addedText)) {
    prefix = "experiment";
    evidence = `experimental/flag path in ${file}:${hunk.startLine}`;
  } else if ([".css", ".scss", ".less", ".svg"].includes(ext) || /\b(border-radius|box-shadow|backdrop-filter|font-family|@keyframes|flex|grid)\b/.test(addedText)) {
    prefix = "polish";
    evidence = `UI/styling change in ${file}:${hunk.startLine}`;
  } else if (/(gemini|openai|llm|ollama|tesseract|ocr|prompt|model|agent)/i.test(lower) || /\b(generateContent|systemInstruction|Tesseract\.recognize|prompt)\b/.test(addedText)) {
    prefix = "brainwave";
    evidence = `AI/ML or OCR logic in ${file}:${hunk.startLine}`;
  } else if (/(\.github\/workflows|\.githooks|manifest\.json|package\.json|scripts\/)/i.test(lower)) {
    prefix = "blueprint";
    evidence = `architecture/tooling config in ${file}:${hunk.startLine}`;
  } else if (/\b(catch\s*\(|if\s*\(!|throw\s+new|fallback|retry|EACCES|null\s*check|fix|guard)\b/i.test(addedText)) {
    prefix = "unbreak";
    evidence = `defensive guard/fix in ${file}:${hunk.startLine}`;
  } else if (/\b(timeout|TTL|debounce|throttle|cache|everyNthFrame|requestAnimationFrame|batch|queue)\b/i.test(addedText)) {
    prefix = "tune";
    evidence = `performance/cache/timeout tuning in ${file}:${hunk.startLine}`;
  }

  // SKEPTIC AGENT PASS: challenges weak or misrouted labels using concrete diff evidence
  let skepticChallenge = null;
  if (prefix !== "tune" && /(CACHE_TTL|TTL_MS|setTimeout|debounce|throttle|everyNthFrame|AbortController)/i.test(addedText)) {
    skepticChallenge = {
      original: prefix,
      challengedTo: "tune",
      reason: `Hunk at ${file}:${hunk.startLine} modifies a timeout/cache/throttling parameter — better classified as 'tune' than '${prefix}'.`
    };
    prefix = "tune";
    evidence = `reclassified by Skeptic (timeout/cache tuning at ${file}:${hunk.startLine})`;
  } else if (prefix === "polish" && /\b(catch\s*\(|if\s*\(!|return\s+null)\b/.test(addedText)) {
    skepticChallenge = {
      original: "polish",
      challengedTo: "unbreak",
      reason: `Hunk at ${file}:${hunk.startLine} adds an error/null guard — Skeptic flags this as 'unbreak', not UI 'polish'.`
    };
    prefix = "unbreak";
    evidence = `reclassified by Skeptic (error guard at ${file}:${hunk.startLine})`;
  }

  return {
    file,
    startLine: hunk.startLine,
    prefix,
    evidence,
    skepticChallenge
  };
}

/**
 * Lightweight regex import-graph scan to estimate blast radius of changed files.
 */
function computeBlastRadius(repoRoot, changedFiles) {
  const importers = {};
  for (const f of changedFiles) importers[f.file] = [];

  const scanDirs = [repoRoot, path.join(repoRoot, "local-helper"), path.join(repoRoot, "scripts")];
  const checked = new Set();

  for (const dir of scanDirs) {
    if (!fs.existsSync(dir)) continue;
    let entries = [];
    try {
      entries = fs.readdirSync(dir, { withFileTypes: true });
    } catch (_) {
      continue;
    }
    for (const e of entries) {
      if (!e.isFile() || !/\.(js|html|json)$/.test(e.name)) continue;
      const full = path.join(dir, e.name);
      if (checked.has(full)) continue;
      checked.add(full);
      const rel = path.relative(repoRoot, full).replace(/\\/g, "/");
      let text = "";
      try {
        text = fs.readFileSync(full, "utf8");
      } catch (_) {
        continue;
      }
      for (const f of changedFiles) {
        if (f.file === rel) continue;
        const base = path.basename(f.file, path.extname(f.file));
        if (base.length >= 3 && new RegExp(`["'./]${base.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?:\\.js|\\.css|["'])`).test(text)) {
          importers[f.file].push(rel);
        }
      }
    }
  }

  return Object.entries(importers)
    .map(([file, refs]) => ({ file, dependents: [...new Set(refs)] }))
    .filter((x) => x.dependents.length > 0);
}

function getStagedChanges(cwd) {
  const nameStatusRaw = runGit("diff --cached --name-status", cwd);
  if (!nameStatusRaw) return { files: [], diffText: "", zeroDiffText: "", statText: "" };

  const files = nameStatusRaw.split(/\r?\n/).filter(Boolean).map((line) => {
    const parts = line.split(/\t+/);
    return { status: parts[0] || "M", file: parts[parts.length - 1] };
  });

  const statText = runGit("diff --cached --stat", cwd);
  const zeroDiffText = runGit("diff --cached -U0", cwd).slice(0, 16000);
  const diffText = runGit("diff --cached --unified=2", cwd).slice(0, 12000);
  return { files, diffText, zeroDiffText, statText };
}

function classifyHeuristically(files, diffText) {
  const scores = {};
  const reasons = {};
  for (const c of WHACKIEST_CATEGORIES) {
    scores[c.prefix] = 0;
    reasons[c.prefix] = [];
  }
  const add = (prefix, pts, reason) => {
    scores[prefix] += pts;
    if (reason && !reasons[prefix].includes(reason)) reasons[prefix].push(reason);
  };

  const addedLines = diffText
    .split(/\r?\n/)
    .filter((l) => l.startsWith("+") && !l.startsWith("+++"))
    .join("\n");

  for (const { status, file } of files) {
    const lower = file.toLowerCase();
    const ext = path.extname(lower);
    const isNew = status.startsWith("A");

    if ([".md", ".mdx", ".txt", ".rst"].includes(ext) || /(^|\/)(docs?|readme|changelog)/i.test(lower)) {
      add("scribble", 6, `documentation file (${file})`);
    }
    if (/(\.test\.|\.spec\.|__tests__|\/tests?\/|test-|validate|verify)/i.test(lower)) {
      add("checkpoint", 7, `test/validation file (${file})`);
    }
    if (/(^|\/)(experiment|spike|proto|playground|testing|poc)/i.test(lower)) {
      add("experiment", 7, `prototype path (${file})`);
    }
    if ([".css", ".scss", ".less", ".svg"].includes(ext) || /(theme|style|layout|ui|silk)/i.test(lower)) {
      add("polish", 6, `UI/styling file (${file})`);
    } else if (ext === ".html") {
      add("polish", 3, `UI markup (${file})`);
    }
    if (/(gemini|openai|llm|ollama|model|prompt|ocr|tesseract|agent|ai|ml)/i.test(lower)) {
      add("brainwave", 7, `AI/ML module (${file})`);
    }
    if (/(\.github\/workflows|\.githooks|manifest\.json|package\.json|scripts\/)/i.test(lower)) {
      add("blueprint", 5, `architecture/tooling file (${file})`);
    }
    if (isNew && [".js", ".ts", ".jsx", ".tsx", ".py"].includes(ext)) {
      add("whack", 4, `new source file (${file})`);
    }
  }

  if (/\b(fix|bug|crash|fallback|retry|null\s*check|guard|EACCES|404|503)\b/i.test(addedLines)) {
    add("unbreak", 5, "bug-fix / defensive guard in diff");
  }
  if (/\b(cache|debounce|throttle|fps|everyNthFrame|requestAnimationFrame|latency|timeout|TTL)\b/i.test(addedLines)) {
    add("tune", 5, "performance/caching/throttling logic in diff");
  }
  if (/\b(gemini|generateContent|systemInstruction|prompt|tesseract|recognize)\b/i.test(addedLines)) {
    add("brainwave", 5, "AI/ML inference or prompt logic in diff");
  }
  if (/\b(assert\.|expect\(|describe\(|it\()\b/.test(addedLines)) {
    add("checkpoint", 5, "test assertions in diff");
  }
  if (/\b(border-radius|box-shadow|backdrop-filter|@keyframes|flex|grid)\b/i.test(addedLines)) {
    add("polish", 4, "visual/CSS styling updates");
  }

  const totalScore = Object.values(scores).reduce((a, b) => a + b, 0);
  if (totalScore === 0) {
    const anyAdded = files.some((f) => f.status.startsWith("A"));
    add(anyAdded ? "whack" : "unbreak", 3, anyAdded ? "new files staged" : "code modifications staged");
  }

  const ranked = WHACKIEST_CATEGORIES.map((c) => ({
    prefix: c.prefix,
    label: c.label,
    score: scores[c.prefix],
    reasons: reasons[c.prefix]
  }))
    .filter((r) => r.score > 0)
    .sort((a, b) => b.score - a.score);

  const topScore = ranked[0]?.score || 1;
  const sumTop = ranked.slice(0, 3).reduce((s, r) => s + r.score, 0) || 1;
  for (const r of ranked) r.confidence = Math.round((r.score / sumTop) * 100);

  const isAmbiguous = ranked.length >= 2 && ranked[1].score >= Math.ceil(topScore * 0.6);
  return { ranked, isAmbiguous };
}

function buildHeuristicDescription(prefix, files) {
  const uniqueNames = [...new Set(files.map((f) => path.basename(f.file)))];
  const shortList =
    uniqueNames.length <= 2
      ? uniqueNames.join(" and ")
      : `${uniqueNames.slice(0, 2).join(", ")} and ${uniqueNames.length - 2} more file(s)`;
  const verbs = {
    whack: "add",
    unbreak: "fix issues in",
    polish: "refine UI styling in",
    brainwave: "update AI pipeline in",
    experiment: "prototype changes in",
    blueprint: "restructure",
    scribble: "update documentation in",
    tune: "optimize performance in",
    checkpoint: "save mixed checkpoint across"
  };
  return `${verbs[prefix] || "update"} ${shortList}`;
}

async function refineWithGemini(repoRoot, files, diffText, heuristic) {
  const apiKey = loadGeminiKey(repoRoot);
  if (!apiKey) return null;

  const model = (process.env.GEMINI_MODEL || "gemini-flash-lite-latest").trim();
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
    model
  )}:generateContent?key=${encodeURIComponent(apiKey)}`;

  const systemInstruction = `You are the wHACKiest Git Commit Scribe.
Classify the staged diff into ONE prefix: whack, unbreak, polish, brainwave, experiment, blueprint, scribble, tune, checkpoint.
Return strict JSON: { "prefix": "...", "description": "5-12 words imperative lowercase no period", "ambiguityNote": "string or null" }`;

  const userPrompt = `FILES:\n${files.map((f) => `${f.status} ${f.file}`).join("\n")}\nCANDIDATES: ${JSON.stringify(
    heuristic.ranked.slice(0, 3)
  )}\nDIFF:\n${diffText.slice(0, 5000)}`;

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 7000);
    const res = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      signal: controller.signal,
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: systemInstruction }] },
        contents: [{ role: "user", parts: [{ text: userPrompt }] }],
        generationConfig: { temperature: 0.2, responseMimeType: "application/json" }
      })
    });
    clearTimeout(timer);
    if (!res.ok) return null;
    const json = await res.json();
    const raw = json?.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!VALID_PREFIXES.has(parsed.prefix) || !parsed.description) return null;
    return {
      prefix: parsed.prefix,
      description: String(parsed.description).replace(/\.$/, "").trim(),
      ambiguityNote: parsed.ambiguityNote || null,
      engine: `gemini (${model})`
    };
  } catch (_) {
    return null;
  }
}

async function analyzeStaged(cwd) {
  const repoRoot = getRepoRoot(cwd);
  const { files, diffText, zeroDiffText, statText } = getStagedChanges(cwd);
  if (files.length === 0) return { empty: true };

  // 1. Hunk-level parsing + classification + Skeptic pass
  const rawHunks = parseDiffIntoHunks(zeroDiffText);
  const hunks = rawHunks.map(classifyHunk);
  const skepticChallenges = hunks.filter((h) => h.skepticChallenge).map((h) => h.skepticChallenge);

  // Group files by dominant hunk prefix (enables real atomic commit splitting!)
  const splitGroups = {};
  for (const f of files) {
    const fileHunks = hunks.filter((h) => h.file === f.file);
    const pfx = fileHunks[0]?.prefix || classifyHeuristically([f], "").ranked[0]?.prefix || "whack";
    if (!splitGroups[pfx]) splitGroups[pfx] = [];
    if (!splitGroups[pfx].includes(f.file)) splitGroups[pfx].push(f.file);
  }

  // 2. Overall scoring + optional Gemini refinement
  const heuristic = classifyHeuristically(files, diffText);
  const ai = await refineWithGemini(repoRoot, files, diffText, heuristic);

  // Opinionated reviewer rule: if 4+ categories and none > 40%, recommend 'checkpoint'
  const spreadOut = heuristic.ranked.length >= 4 && heuristic.ranked[0].confidence <= 40;
  const primaryPrefix = spreadOut ? "checkpoint" : ai ? ai.prefix : heuristic.ranked[0].prefix;
  const description = ai && !spreadOut ? ai.description : buildHeuristicDescription(primaryPrefix, files);
  const suggestedMessage = `${primaryPrefix}: ${description}`;

  const blastRadius = computeBlastRadius(repoRoot, files);
  const hunkSummaryCounts = {};
  for (const h of hunks) hunkSummaryCounts[h.prefix] = (hunkSummaryCounts[h.prefix] || 0) + 1;
  const receiptLine =
    hunks.length > 0
      ? `${hunks.length} hunk(s) · ` +
        Object.entries(hunkSummaryCounts)
          .sort((a, b) => b[1] - a[1])
          .map(([p, n]) => `${n} ${p}`)
          .join(" · ")
      : `${files.length} staged file(s)`;

  const isAmbiguous = Object.keys(splitGroups).length >= 2 || heuristic.isAmbiguous;
  const ambiguityNote = spreadOut
    ? `${heuristic.ranked.length} categories detected with none above 40% — treating as 'checkpoint' (or use [S]plit).`
    : (ai && ai.ambiguityNote) ||
      (isAmbiguous
        ? `Staged diff mixes ${Object.keys(splitGroups).length} categories (${Object.keys(splitGroups).join(", ")}). Choose [S]plit for atomic commits, [A]pprove primary, or [K] Checkpoint.`
        : null);

  return {
    empty: false,
    prefix: primaryPrefix,
    description,
    suggestedMessage,
    receiptLine,
    hunks: hunks.slice(0, 20),
    skepticChallenges,
    splitGroups,
    blastRadius,
    isAmbiguous,
    ambiguityNote,
    ranked: heuristic.ranked.slice(0, 4),
    alternatives: heuristic.ranked
      .filter((r) => r.prefix !== primaryPrefix)
      .slice(0, 2)
      .map((r) => ({ prefix: r.prefix, label: r.label, confidence: r.confidence })),
    files,
    statText,
    engine: ai ? ai.engine : "heuristic+skeptic"
  };
}

if (require.main === module) {
  const args = new Set(process.argv.slice(2));
  analyzeStaged()
    .then((result) => {
      if (args.has("--write-state")) {
        const statePath = path.join(getGitDir(), "WHACKIEST_COMMIT_SUGGESTION.json");
        fs.writeFileSync(statePath, JSON.stringify(result, null, 2), "utf8");
      }
      if (args.has("--json")) {
        console.log(JSON.stringify(result, null, 2));
        return;
      }
      if (result.empty) {
        console.log("[wHACKiest] No staged changes found.");
        return;
      }

      console.log("\n================================================================");
      console.log("  wHACKiest COMMIT RECEIPT");
      console.log("================================================================");
      console.log(`  Summary:   ${result.receiptLine}`);
      console.log(`  Suggested: ${result.suggestedMessage}`);
      console.log(`  Engine:    ${result.engine}`);
      if (result.hunks.length > 0) {
        console.log("  Evidence:");
        for (const h of result.hunks.slice(0, 6)) {
          console.log(`    - [${h.prefix}] ${h.evidence}`);
        }
      }
      if (result.skepticChallenges.length > 0) {
        console.log("  Skeptic Audit:");
        for (const ch of result.skepticChallenges) {
          console.log(`    ! ${ch.reason}`);
        }
      }
      if (result.blastRadius.length > 0) {
        console.log("  Blast Radius:");
        for (const b of result.blastRadius) {
          console.log(`    * ${b.file} is referenced by ${b.dependents.length} file(s): ${b.dependents.join(", ")}`);
        }
      }
      if (result.isAmbiguous && result.ambiguityNote) {
        console.log(`  Reviewer:  ${result.ambiguityNote}`);
      }
      console.log("================================================================\n");
    })
    .catch((err) => {
      console.error("[wHACKiest] Classification error:", err.message);
      process.exit(0);
    });
}

module.exports = {
  WHACKIEST_CATEGORIES,
  VALID_PREFIXES,
  parseDiffIntoHunks,
  classifyHunk,
  computeBlastRadius,
  classifyHeuristically,
  analyzeStaged
};
