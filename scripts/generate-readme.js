#!/usr/bin/env node
/**
 * wHACKiest — Brownie Challenge 1 (Part 2)
 * Personalized README Generator (Reusable across any repository & project category)
 *
 * Understands a project from its hackathon problem statement + repo structure,
 * detects its project category (AI/ML, Fintech, Web App, Developer Tool),
 * adapts README sections to match that category, preserves existing custom
 * documentation blocks, and updates README.md via Gemini Flash (with a rich
 * deterministic fallback if no API key is configured).
 *
 * Usage:
 *   node scripts/generate-readme.js --preview
 *   node scripts/generate-readme.js --write
 */

const fs = require("fs");
const path = require("path");
const { execSync } = require("child_process");

const IGNORE_DIRS = new Set([
  ".git",
  "node_modules",
  ".cache",
  "dist",
  "build",
  "testing",
  "__pycache__",
  ".venv",
  "venv"
]);

function runGit(cmd) {
  try {
    return execSync(`git ${cmd}`, { encoding: "utf8", stdio: ["pipe", "pipe", "pipe"] }).trim();
  } catch (_) {
    return "";
  }
}

function getRepoRoot() {
  return runGit("rev-parse --show-toplevel") || process.cwd();
}

function readJsonSafe(filePath) {
  try {
    if (fs.existsSync(filePath)) return JSON.parse(fs.readFileSync(filePath, "utf8"));
  } catch (_) {}
  return null;
}

function walkRepo(rootDir, maxFiles = 140) {
  const results = [];
  function walk(dir, depth) {
    if (results.length >= maxFiles || depth > 4) return;
    let entries = [];
    try {
      entries = fs.readdirSync(dir, { withFileTypes: true });
    } catch (_) {
      return;
    }
    for (const e of entries) {
      if (results.length >= maxFiles) break;
      if (IGNORE_DIRS.has(e.name)) continue;
      if (e.name.startsWith(".") && ![".github", ".githooks", ".whackiest-project.json"].includes(e.name)) continue;
      const full = path.join(dir, e.name);
      const rel = path.relative(rootDir, full).replace(/\\/g, "/");
      if (e.isDirectory()) {
        walk(full, depth + 1);
      } else {
        results.push(rel);
      }
    }
  }
  walk(rootDir, 0);
  return results;
}

function extractPreservedBlocks(existingReadme) {
  const blocks = [];
  const re = /<!--\s*WHACKIEST:PRESERVE:START(?::([^\s>]+))?\s*-->([\s\S]*?)<!--\s*WHACKIEST:PRESERVE:END\s*-->/gi;
  let m;
  while ((m = re.exec(existingReadme || "")) !== null) {
    blocks.push({
      name: m[1] || `custom-${blocks.length + 1}`,
      raw: m[0]
    });
  }
  return blocks;
}

function detectTechAndCategory(repoRoot, files, manifests) {
  const allNames = files.join("\n").toLowerCase();
  const deps = new Set();
  for (const pkg of manifests.packages) {
    Object.keys(pkg.dependencies || {}).forEach((d) => deps.add(d.toLowerCase()));
    Object.keys(pkg.devDependencies || {}).forEach((d) => deps.add(d.toLowerCase()));
  }
  const depStr = [...deps].join(" ");
  const combined = `${allNames} ${depStr} ${manifests.problemStatement || ""}`.toLowerCase();

  const technologies = [];
  const addTech = (cond, label) => {
    if (cond && !technologies.includes(label)) technologies.push(label);
  };

  addTech(Boolean(manifests.extensionManifest), "Chrome Extension (Manifest V3)");
  addTech(manifests.extensionManifest?.permissions?.includes("debugger") || combined.includes("cdp"), "Chrome DevTools Protocol (CDP)");
  addTech(deps.has("express") || files.some((f) => f.endsWith("server.js")), "Node.js & Express");
  addTech(deps.has("react") || combined.includes("react"), "React");
  addTech(deps.has("next") || combined.includes("next.config"), "Next.js");
  addTech(deps.has("chokidar"), "Chokidar (File Watcher)");
  addTech(deps.has("pdf-parse"), "pdf-parse (Local PDF Extraction)");
  addTech(deps.has("tesseract.js"), "Tesseract.js (Offline OCR)");
  addTech(combined.includes("gemini"), "Google Gemini Flash API");
  addTech(combined.includes("elevenlabs"), "ElevenLabs Voice TTS/STT");
  addTech(combined.includes("ollama"), "Ollama (Local LLM)");
  addTech(files.some((f) => f.endsWith(".py")), "Python");
  addTech(combined.includes("pytorch") || combined.includes("tensorflow") || combined.includes("sklearn"), "ML / Deep Learning");
  addTech(files.some((f) => f.includes(".githooks")), "Git Pre-commit Hooks");
  addTech(files.some((f) => f.includes(".github/workflows")), "GitHub Actions CI/CD");
  addTech(files.some((f) => f.endsWith(".html")) && files.some((f) => f.endsWith(".css")), "HTML5 Canvas / Vanilla JS / CSS");

  // Score each of the 4 canonical project categories
  const catScores = {
    "AI/ML": 0,
    "Fintech": 0,
    "Web Application": 0,
    "Developer Tool": 0
  };

  if (/(gemini|openai|llm|ollama|tesseract|ocr|model|dataset|pytorch|tensorflow|embedding|ai|ml|inference)/i.test(combined)) {
    catScores["AI/ML"] += 6;
  }
  if (/(razorpay|stripe|upi|payment|wallet|ledger|fintech|bank|transaction|kyc|trading|invoice|accounting)/i.test(combined)) {
    catScores["Fintech"] += 5;
  }
  if (/(canvas\.html|index\.html|react|next|vue|express|frontend|dashboard|cockpit|browser|web\s*app)/i.test(combined)) {
    catScores["Web Application"] += 5;
  }
  if (/(manifest\.json|\.githooks|cli|sdk|plugin|extension|devtools|debugger|workflow|linter|compiler)/i.test(combined)) {
    catScores["Developer Tool"] += 5;
  }

  const rankedCats = Object.entries(catScores)
    .filter(([, score]) => score > 0)
    .sort((a, b) => b[1] - a[1]);

  const primaryCategory = rankedCats[0]?.[0] || "Web Application";
  const secondaryCategories = rankedCats.slice(1, 3).filter(([, s]) => s >= 4).map(([c]) => c);

  // Category-specific required sections (adapts structure to project type!)
  const sectionBlueprint = {
    "AI/ML": [
      "Problem Statement & Overview",
      "Project Category & Key Capabilities",
      "AI Models, Data Sources & Guardrails",
      "System Architecture",
      "Evaluation & Safety Considerations",
      "Installation & Usage"
    ],
    "Fintech": [
      "Financial Use Case & Problem Statement",
      "Transaction & Payment Workflows",
      "Security, Privacy & Compliance Considerations",
      "System Architecture",
      "Installation & Usage"
    ],
    "Web Application": [
      "Overview & Problem Statement",
      "Key Features",
      "System Architecture",
      "Tech Stack",
      "Installation & Usage"
    ],
    "Developer Tool": [
      "Overview & Problem Statement",
      "Installation",
      "Commands, API Contracts & Integrations",
      "Architecture & Workflow",
      "Usage Examples"
    ]
  };

  const sections = [...(sectionBlueprint[primaryCategory] || sectionBlueprint["Web Application"])];
  if (secondaryCategories.includes("Developer Tool") && !sections.some((s) => /API|Integrations|Commands/i.test(s))) {
    sections.splice(sections.length - 1, 0, "Local Helper API Contracts & Developer Tooling");
  }
  if (secondaryCategories.includes("Fintech") && !sections.some((s) => /Security|Payment/i.test(s))) {
    sections.splice(sections.length - 1, 0, "Security & Payment Handoff");
  }

  return {
    primaryCategory,
    secondaryCategories,
    categoryVotes: catScores,
    technologies,
    sections
  };
}

/**
 * Extracts concrete file:line evidence citations from the repository
 * (API routes, env vars, AI/OCR/CDP/voice hooks) so every README claim is verifiable.
 */
function extractEvidenceCitations(repoRoot, files) {
  const citations = [];
  const addCite = (claim, file, line) => {
    if (citations.length >= 12) return;
    if (citations.some((c) => c.claim === claim)) return;
    citations.push({ id: citations.length + 1, claim, ref: `${file}:${line}` });
  };

  const scanTargets = files.filter((f) =>
    /(server\.js|files\.js|gemini\.js|background\.js|offscreen\.js|classify-commit\.js|generate-readme\.js|\.env\.example|whackiest-readme\.yml)$/i.test(
      f
    )
  );

  for (const rel of scanTargets) {
    let lines = [];
    try {
      lines = fs.readFileSync(path.join(repoRoot, rel), "utf8").split(/\r?\n/);
    } catch (_) {
      continue;
    }
    lines.forEach((txt, idx) => {
      const ln = idx + 1;
      if (/chrome\.debugger\.attach/.test(txt)) addCite("Live CDP tele-operation via chrome.debugger", rel, ln);
      if (/Tesseract\.recognize/.test(txt)) addCite("Offline scanned-document OCR via Tesseract.js", rel, ln);
      if (/redactSensitiveText/.test(txt) && /function\s+redactSensitiveText/.test(txt)) addCite("Pre-LLM sensitive-number redaction (cards/CVVs/Aadhaar)", rel, ln);
      if (/UNTRUSTED_PAGE_DATA/.test(txt)) addCite("Prompt-injection shield using untrusted data delimiters", rel, ln);
      if (/api\.elevenlabs\.io/.test(txt)) addCite("Proactive voice alerts & speech-to-text via ElevenLabs", rel, ln);
      if (/PAYMENT_URL_RE|PAYMENT_DETECTED/.test(txt)) addCite("Automatic payment-gate detection & native checkout handoff", rel, ln);
      if (/app\.post\(\s*["']\/analyze["']/.test(txt)) addCite("Cross-tab reasoning endpoint (POST /analyze)", rel, ln);
      if (/app\.get\(\s*["']\/docs\/search["']/.test(txt)) addCite("Content-based local file search (GET /docs/search)", rel, ln);
      if (/parseDiffIntoHunks/.test(txt) && /function\s+parseDiffIntoHunks/.test(txt)) addCite("Hunk-level Git pre-commit classification engine", rel, ln);
      if (/workflow_dispatch/.test(txt)) addCite("Automated personalized README GitHub Action workflow", rel, ln);
    });
  }
  return citations;
}

function buildCommitSparkline(commits = []) {
  if (!commits.length) return "";
  const buckets = {};
  for (const c of commits) {
    const m = c.match(/^([a-z]+):/);
    const key = m ? m[1] : "other";
    buckets[key] = (buckets[key] || 0) + 1;
  }
  const bars = ["_", ".", "-", "=", "#", "@"];
  const entries = Object.entries(buckets).sort((a, b) => b[1] - a[1]);
  const max = entries[0]?.[1] || 1;
  const spark = entries.map(([, n]) => bars[Math.min(bars.length - 1, Math.round((n / max) * (bars.length - 1)))]).join("");
  const summary = entries.slice(0, 4).map(([k, n]) => `${Math.round((n / commits.length) * 100)}% ${k}`).join(" · ");
  return `\`[${spark}]\` (${commits.length} recent commits: ${summary})`;
}

function collectRepoContext(repoRoot) {
  const files = walkRepo(repoRoot);
  const projectConfig = readJsonSafe(path.join(repoRoot, ".whackiest-project.json"));
  const rootPkg = readJsonSafe(path.join(repoRoot, "package.json"));
  const helperPkg = readJsonSafe(path.join(repoRoot, "local-helper", "package.json"));
  const extensionManifest = readJsonSafe(path.join(repoRoot, "manifest.json"));
  const existingReadmePath = path.join(repoRoot, "README.md");
  const existingReadme = fs.existsSync(existingReadmePath) ? fs.readFileSync(existingReadmePath, "utf8") : "";

  const packages = [rootPkg, helperPkg].filter(Boolean);
  const projectName =
    projectConfig?.name ||
    extensionManifest?.name ||
    rootPkg?.name ||
    path.basename(repoRoot);

  const problemStatement =
    projectConfig?.problemStatement ||
    extensionManifest?.description ||
    rootPkg?.description ||
    "";

  const recentCommits = runGit("log -n 12 --pretty=format:%s")
    .split(/\r?\n/)
    .filter(Boolean);

  // Extract API endpoints if Express server exists
  const endpoints = [];
  for (const rel of files) {
    if (!rel.endsWith("server.js") && !rel.endsWith("app.js")) continue;
    try {
      const src = fs.readFileSync(path.join(repoRoot, rel), "utf8");
      const re = /app\.(get|post|put|delete)\(\s*["']([^"']+)["']/gi;
      let m;
      while ((m = re.exec(src)) !== null) {
        endpoints.push(`${m[1].toUpperCase()} ${m[2]}`);
      }
    } catch (_) {}
  }

  const analysis = detectTechAndCategory(repoRoot, files, {
    packages,
    extensionManifest,
    problemStatement
  });

  const citations = extractEvidenceCitations(repoRoot, files);
  const commitStory = buildCommitSparkline(recentCommits);

  return {
    projectName,
    problemStatement,
    projectConfig,
    extensionManifest,
    packages,
    files,
    endpoints: [...new Set(endpoints)],
    recentCommits,
    citations,
    commitStory,
    existingReadme,
    preservedBlocks: extractPreservedBlocks(existingReadme),
    ...analysis
  };
}

function loadGeminiKey(repoRoot) {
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

async function generateWithGemini(repoRoot, ctx) {
  const apiKey = loadGeminiKey(repoRoot);
  if (!apiKey || process.env.WHACKIEST_OFFLINE === "true") return null;

  const model = (process.env.GEMINI_MODEL || "gemini-flash-lite-latest").trim();
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
    model
  )}:generateContent?key=${encodeURIComponent(apiKey)}`;

  const systemInstruction = `You are the wHACKiest Personalized README Generator.
Generate a sharp, authentic, well-structured GitHub README.md tailored specifically to this repository.
Rules:
1. Adapt sections to the detected project category (${ctx.primaryCategory}${
    ctx.secondaryCategories.length ? ` + ${ctx.secondaryCategories.join(", ")}` : ""
  }).
2. NEVER use generic placeholder boilerplate ("TODO", "Your Name Here", "Describe your project").
3. Ground every feature, file path, command, API endpoint, and technology strictly in the repository context provided.
4. Preserve relevant existing documentation context (team info, key narrative, architecture highlights).
5. Output ONLY raw Markdown for README.md (no outer code fences).`;

  const userPrompt = `PROJECT NAME: ${ctx.projectName}
HACKATHON TRACK / PROBLEM STATEMENT: ${ctx.problemStatement}
EXTRA PROJECT METADATA: ${JSON.stringify(ctx.projectConfig || {})}
DETECTED CATEGORY: ${ctx.primaryCategory} (Secondary: ${ctx.secondaryCategories.join(", ") || "None"})
RECOMMENDED SECTIONS: ${JSON.stringify(ctx.sections)}
DETECTED TECHNOLOGIES: ${JSON.stringify(ctx.technologies)}
API ENDPOINTS DETECTED: ${JSON.stringify(ctx.endpoints)}
REPOSITORY FILES (top 80):
${ctx.files.slice(0, 80).join("\n")}

RECENT COMMITS:
${ctx.recentCommits.join("\n")}

EXISTING README EXCERPT (preserve relevant details & team credits):
${ctx.existingReadme.slice(0, 3000)}`;

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 15000);
    const res = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      signal: controller.signal,
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: systemInstruction }] },
        contents: [{ role: "user", parts: [{ text: userPrompt }] }],
        generationConfig: { temperature: 0.3 }
      })
    });
    clearTimeout(timer);
    if (!res.ok) return null;
    const json = await res.json();
    const md = json?.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!md || md.trim().length < 200) return null;
    return md.trim();
  } catch (_) {
    return null;
  }
}

function buildDeterministicReadme(ctx) {
  const lines = [];
  const cfg = ctx.projectConfig || {};

  lines.push(`# ${ctx.projectName}`);
  if (cfg.tagline) lines.push(`> **${cfg.tagline}**`);
  lines.push("");
  lines.push(
    `**Category:** \`${ctx.primaryCategory}\`${
      ctx.secondaryCategories.length ? ` · ${ctx.secondaryCategories.map((c) => `\`${c}\``).join(" · ")}` : ""
    }${cfg.track ? ` · **Track:** ${cfg.track}` : ""}${cfg.team ? ` · **Team:** ${cfg.team}` : ""}`
  );
  lines.push("");

  lines.push("## Problem Statement & Purpose");
  lines.push(ctx.problemStatement || `${ctx.projectName} solves real-world workflows detected across this repository.`);
  lines.push("");

  lines.push("## System Architecture");
  lines.push("```mermaid");
  lines.push("flowchart LR");
  if (ctx.primaryCategory === "Fintech") {
    lines.push('  U["User / Client"] --> API["Transaction API"]');
    lines.push('  API --> VAL["Validation & Fraud Guardrails"]');
    lines.push('  VAL --> PG["Native Payment Gateway"]');
    lines.push('  PG --> LED["Audit Ledger"]');
  } else if (ctx.extensionManifest) {
    lines.push('  UI["Spatial 2D Canvas UI"] --> SW["MV3 Service Worker + CDP"]');
    lines.push('  SW --> TABS["Live First-Party Chrome Tabs"]');
    lines.push('  SW --> LH["Local Helper :4310"]');
    lines.push('  LH --> VAULT["Opt-In Vault (pdf-parse + OCR)"]');
    lines.push('  LH --> AI["Rules-First + Gemini Flash"]');
  } else if (ctx.primaryCategory === "AI/ML") {
    lines.push('  IN["Input Data / Documents"] --> PREP["Pre-Processing & Redaction"]');
    lines.push('  PREP --> RULES["Deterministic Rules Engine"]');
    lines.push('  RULES --> MODEL["AI Model / Inference Pipeline"]');
    lines.push('  MODEL --> OUT["Verified Output"]');
  } else {
    lines.push('  USER["User / Developer"] --> APP["Application Core"]');
    lines.push('  APP --> SVC["Services & Integrations"]');
    lines.push('  SVC --> STORE["State & Storage"]');
  }
  lines.push("```");
  lines.push("");

  // Category-adaptive middle sections
  if (ctx.primaryCategory === "AI/ML") {
    lines.push("## AI Models, Data Sources & Guardrails");
    lines.push("- **Hybrid Intelligence Pipeline:** Fast deterministic local rules first (0 API calls for common matches & exact math), followed by Gemini Flash (`gemini-flash-lite-latest` with multi-key rotation and SHA-256 disk caching).");
    lines.push("- **Document & OCR Ingestion:** Opt-in local folder watcher (`~/MirrorCanvas-Vault`) using `pdf-parse` for digital PDFs and offline `tesseract.js` OCR for scanned PDFs/images.");
    lines.push("- **Safety & Evaluation Guardrails:** Sensitive numbers (cards, CVVs, PINs, OTPs, Aadhaar) are redacted before LLM calls, untrusted webpage text is isolated inside `<UNTRUSTED_PAGE_DATA>` delimiters, and all form fills/actions require explicit user approval.");
    lines.push("");
  } else if (ctx.primaryCategory === "Fintech") {
    lines.push("## Financial Use Case & Security Considerations");
    lines.push("- Built with strict transaction safety boundaries: payment gates and 2FA/OTP steps are never auto-submitted; users complete checkout directly in native authenticated sessions.");
    lines.push("");
  }

  lines.push("## Tech Stack");
  for (const t of ctx.technologies) {
    lines.push(`- ${t}`);
  }
  lines.push("");

  if (ctx.endpoints.length > 0) {
    lines.push("## Local API Endpoints");
    for (const ep of ctx.endpoints) {
      lines.push(`- \`${ep}\``);
    }
    lines.push("");
  }

  lines.push("## Key Repository Structure");
  lines.push("```text");
  for (const f of ctx.files.slice(0, 35)) {
    lines.push(f);
  }
  if (ctx.files.length > 35) lines.push(`... (${ctx.files.length - 35} more files)`);
  lines.push("```");
  lines.push("");

  lines.push("## Installation & Quick Start");
  if (ctx.extensionManifest) {
    lines.push("1. Open Chrome and navigate to `chrome://extensions/`.");
    lines.push("2. Enable **Developer Mode** and click **Load unpacked**, selecting this repository root.");
  }
  if (ctx.files.some((f) => f === "local-helper/package.json")) {
    lines.push("3. Start the Local Helper backend:");
    lines.push("   ```bash");
    lines.push("   cd local-helper");
    lines.push("   npm install");
    lines.push("   cp .env.example .env");
    lines.push("   npm start");
    lines.push("   ```");
  }
  if (ctx.files.some((f) => f === "scripts/install-hooks.js")) {
    lines.push("4. Enable wHACKiest intelligent pre-commit hooks:");
    lines.push("   ```bash");
    lines.push("   node scripts/install-hooks.js");
    lines.push("   ```");
  }
  lines.push("");

  if (ctx.citations && ctx.citations.length > 0) {
    lines.push("## Verified Capabilities (Evidence-Cited)");
    for (const c of ctx.citations) {
      lines.push(`- ${c.claim} [${c.id}] — \`${c.ref}\``);
    }
    lines.push("");
  }

  if (ctx.commitStory) {
    lines.push("## Engineering Commit Story");
    lines.push(ctx.commitStory);
    lines.push("");
  }

  if (ctx.recentCommits.length > 0) {
    lines.push("## Recent Activity");
    for (const c of ctx.recentCommits.slice(0, 6)) {
      lines.push(`- \`${c}\``);
    }
    lines.push("");
  }

  if (ctx.categoryVotes) {
    const votesStr = Object.entries(ctx.categoryVotes)
      .sort((a, b) => b[1] - a[1])
      .map(([k, v]) => `${k}: ${v} pts`)
      .join(" · ");
    lines.push(`> **Category Evidence Vote:** ${votesStr}`);
    lines.push("");
  }

  if (cfg.members && Array.isArray(cfg.members)) {
    lines.push("## Team");
    for (const member of cfg.members) {
      lines.push(`- ${member}`);
    }
    lines.push("");
  }

  return lines.join("\n").trim();
}

async function main() {
  const args = new Set(process.argv.slice(2));
  const repoRoot = getRepoRoot();
  const ctx = collectRepoContext(repoRoot);

  console.log(`[wHACKiest README] Project: ${ctx.projectName}`);
  console.log(`[wHACKiest README] Detected Category: ${ctx.primaryCategory}${ctx.secondaryCategories.length ? ` (+ ${ctx.secondaryCategories.join(", ")})` : ""}`);
  console.log(`[wHACKiest README] Technologies: ${ctx.technologies.join(", ")}`);

  const aiReadme = await generateWithGemini(repoRoot, ctx);
  let output = aiReadme || buildDeterministicReadme(ctx);
  const engine = aiReadme ? "gemini" : "deterministic";

  // Re-attach any preserved custom documentation blocks that weren't already kept
  for (const blk of ctx.preservedBlocks) {
    if (!output.includes(blk.raw)) {
      output += `\n\n${blk.raw}\n`;
    }
  }

  output += `\n\n---\n_Auto-maintained by **wHACKiest Personalized README Generator** (\`${ctx.primaryCategory}\` profile · engine: \`${engine}\`)._\n`;

  if (args.has("--write")) {
    const outPath = path.join(repoRoot, "README.md");
    fs.writeFileSync(outPath, output, "utf8");
    console.log(`[wHACKiest README] Updated README.md (${output.length} chars, engine=${engine})`);
  } else if (args.has("--out")) {
    const idx = process.argv.indexOf("--out");
    const target = process.argv[idx + 1] || "README.generated.md";
    fs.writeFileSync(path.resolve(repoRoot, target), output, "utf8");
    console.log(`[wHACKiest README] Wrote preview to ${target} (${output.length} chars, engine=${engine})`);
  } else {
    console.log("\n" + output);
  }
}

if (require.main === module) {
  main().catch((err) => {
    console.error("[wHACKiest README] Failed:", err);
    process.exit(1);
  });
}

module.exports = {
  collectRepoContext,
  detectTechAndCategory,
  buildDeterministicReadme
};
