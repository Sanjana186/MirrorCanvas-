const fs = require("fs");
const os = require("os");
const path = require("path");
const { execSync } = require("child_process");

const REPO_ROOT = path.resolve(__dirname, "..");
const {
  WHACKIEST_CATEGORIES,
  VALID_PREFIXES,
  classifyHeuristically,
  analyzeStaged
} = require(path.join(REPO_ROOT, "scripts", "classify-commit.js"));
const {
  collectRepoContext,
  detectTechAndCategory,
  buildDeterministicReadme
} = require(path.join(REPO_ROOT, "scripts", "generate-readme.js"));

const PREFIX_COLORS = {
  whack: "#10b981",
  unbreak: "#ef4444",
  polish: "#a855f7",
  brainwave: "#0284c7",
  experiment: "#ec4899",
  blueprint: "#f59e0b",
  scribble: "#64748b",
  tune: "#14b8a6",
  checkpoint: "#84cc16"
};

function runGitIn(cwd, cmd) {
  try {
    return execSync(`git ${cmd}`, { cwd, encoding: "utf8", stdio: ["pipe", "pipe", "pipe"] }).trim();
  } catch (_) {
    return "";
  }
}

function classifySingleCommitMessage(rawMsg) {
  const m = rawMsg.match(/^([a-z]+):\s+(.+)/);
  if (m && VALID_PREFIXES.has(m[1])) {
    return { prefix: m[1], alreadyValid: true, whackiest: rawMsg };
  }

  let prefix = "whack";
  if (/\b(fix|bug|error|crash|resolve|patch|broken|hotfix|revert|stall|race)\b/i.test(rawMsg)) prefix = "unbreak";
  else if (/\b(doc|readme|typo|comment|guide|prep|spec|markdown)\b/i.test(rawMsg)) prefix = "scribble";
  else if (/\b(test|spec|ci|assert|coverage|verify|validation)\b/i.test(rawMsg)) prefix = "checkpoint";
  else if (/\b(perf|fast|optimi|cache|speed|fps|throttl|debounc|latency)\b/i.test(rawMsg)) prefix = "tune";
  else if (/\b(css|ui|ux|style|layout|theme|button|silk|glass|design|responsive|resize|drawer)\b/i.test(rawMsg)) prefix = "polish";
  else if (/\b(ai|ml|model|llm|prompt|gemini|ocr|train|ollama|elevenlabs|voice|speech)\b/i.test(rawMsg)) prefix = "brainwave";
  else if (/\b(spike|proto|experiment|poc|playground|draft)\b/i.test(rawMsg)) prefix = "experiment";
  else if (/\b(refactor|arch|chore|build|config|hook|merge|workflow|action|setup|structure)\b/i.test(rawMsg)) prefix = "blueprint";
  else if (/\b(feat|add|implement|support|create|new|enable|upgrade)\b/i.test(rawMsg)) prefix = "whack";

  const cleanDesc = rawMsg
    .replace(/^(feat|fix|docs|style|refactor|perf|test|chore|build|ci)(\([^)]*\))?:\s*/i, "")
    .trim();

  return {
    prefix,
    alreadyValid: false,
    whackiest: `${prefix}: ${cleanDesc || rawMsg}`
  };
}

function computeRepoDna(commits) {
  const counts = {};
  for (const c of WHACKIEST_CATEGORIES) counts[c.prefix] = 0;
  let validCount = 0;

  for (const c of commits) {
    if (counts[c.prefix] !== undefined) counts[c.prefix]++;
    if (c.alreadyValid) validCount++;
  }

  const total = commits.length || 1;
  const breakdown = WHACKIEST_CATEGORIES.map((c) => ({
    prefix: c.prefix,
    label: c.label,
    count: counts[c.prefix],
    pct: Math.round((counts[c.prefix] / total) * 100),
    color: PREFIX_COLORS[c.prefix]
  }))
    .filter((b) => b.count > 0)
    .sort((a, b) => b.count - a.count);

  const top = breakdown[0]?.prefix || "whack";
  const archetypes = {
    whack: { title: "Rapid Feature Forger", desc: "Ships new capabilities relentlessly — high-velocity builder DNA." },
    unbreak: { title: "Stability Surgeon", desc: "Focused on squashing edge cases, crashes, and real-world bugs." },
    polish: { title: "Pixel Perfectionist", desc: "Crafts liquid-smooth UI/UX and cares deeply about visual polish." },
    brainwave: { title: "AI Systems Builder", desc: "Pushes intelligence pipelines, models, prompts, and OCR engines." },
    blueprint: { title: "Systems Architect", desc: "Builds clean foundations, CI/CD automation, and scalable structure." },
    tune: { title: "Latency Hunter", desc: "Optimizes caching, throughput, and zero-lag rendering." },
    scribble: { title: "Narrative Chronicler", desc: "Documents architecture and onboarding with clarity." },
    checkpoint: { title: "Quality Guardian", desc: "Locks down reliability through testing and validation." },
    experiment: { title: "Prototype Alchemist", desc: "Explores unconventional spikes and rapid prototypes." }
  };

  const descriptiveCount = commits.filter((c) => (c.original || c.message || "").length >= 16).length;
  const hygieneScore = Math.min(
    100,
    Math.round((validCount / total) * 55 + (descriptiveCount / total) * 45)
  );

  return {
    totalCommits: commits.length,
    hygieneScore,
    validCount,
    archetype: archetypes[top] || archetypes.whack,
    breakdown
  };
}

function scoreReadmeQuality(md = "") {
  const checks = [
    { label: "Problem Statement", ok: /problem|overview|purpose|why/i.test(md) },
    { label: "Architecture / Structure", ok: /architect|structure|diagram|pipeline|workflow/i.test(md) },
    { label: "Category-Specific Depth", ok: /model|guardrail|security|transaction|endpoint|api|command/i.test(md) },
    { label: "Install & Usage Steps", ok: /install|quick\s*start|usage|npm\s+|git\s+/i.test(md) },
    { label: "Tech Stack", ok: /tech\s*stack|built\s*with|technologies/i.test(md) },
    { label: "Rich Formatting (Code/Badges)", ok: /```|shields\.io|## /i.test(md) }
  ];
  const passed = checks.filter((c) => c.ok).length;
  return { score: Math.round((passed / checks.length) * 100), checks };
}

function getGeminiKeys() {
  const candidates = [
    process.env.GEMINI_API_KEY_1,
    process.env.GEMINI_API_KEY_2,
    process.env.GEMINI_API_KEY_3,
    process.env.GEMINI_API_KEY
  ];
  return [...new Set(candidates.map((k) => (k || "").trim()).filter(Boolean))];
}

async function generateLiveGeminiReadme(ctx, persona = "judge") {
  const keys = getGeminiKeys();
  if (keys.length === 0) return null;

  const personaGuides = {
    judge:
      "TONE: Hackathon Judge Mode — bold problem-to-solution storytelling, standout innovation callouts, clean Mermaid architecture diagram, live demo steps, and shields.io badges at the top. Do not use emojis.",
    engineer:
      "TONE: Senior Engineer Deep-Dive — crisp technical architecture with a Mermaid diagram, exact API contracts/commands, performance & security trade-offs, and zero fluff. Do not use emojis.",
    startup:
      "TONE: Startup Product Pitch — clear user value proposition, before-vs-after workflow impact, Mermaid workflow diagram, competitive edge, and roadmap. Do not use emojis."
  };

  const models = [(process.env.GEMINI_MODEL || "gemini-flash-lite-latest").trim(), "gemini-flash-latest"];
  const systemInstruction = `You are the wHACKiest Personalized README Studio.
Write a vivid, high-impact, repository-specific GitHub README.md that feels hand-crafted — NEVER generic boilerplate.
${personaGuides[persona] || personaGuides.judge}
Rules:
1. Start with a bold title, 1-line tagline, and 3-4 clean shields.io badges tailored to the detected stack/category.
2. Adapt sections strictly to the detected project category (${ctx.primaryCategory}${ctx.secondaryCategories?.length ? ` + ${ctx.secondaryCategories.join(", ")}` : ""
    }).
   - AI/ML: cover Models/AI Pipeline, Data Sources, Evaluation & Safety Guardrails.
   - Fintech: cover Financial Use Case, Transaction/Payment Workflows, Security & Compliance.
   - Web Application: cover Key Features, Architecture, Installation & Usage.
   - Developer Tool: cover Installation, Commands/API Contracts, Integrations.
3. Ground every file, tech, endpoint, and feature in the real repository context below.
4. For the System Architecture section, ALWAYS output a valid Mermaid diagram inside a \`\`\`mermaid fenced block using \`flowchart LR\` or \`flowchart TD\` (quote every node label like A["Component Name"], max 6-8 clean nodes, NO ASCII box art, NO HTML tags inside labels).
5. Output ONLY raw Markdown (no outer code fences). Avoid emojis.`;

  const userPrompt = `PROJECT: ${ctx.projectName}
DESCRIPTION / PROBLEM STATEMENT: ${ctx.problemStatement}
CATEGORY: ${ctx.primaryCategory} (Secondary: ${(ctx.secondaryCategories || []).join(", ") || "None"})
RECOMMENDED SECTIONS: ${JSON.stringify(ctx.sections || [])}
TECHNOLOGIES: ${JSON.stringify(ctx.technologies || [])}
API ENDPOINTS: ${JSON.stringify(ctx.endpoints || [])}
TOP FILES: ${(ctx.files || []).slice(0, 50).join(", ")}
RECENT COMMITS: ${(ctx.recentCommits || []).slice(0, 8).join(" | ")}
TEAM / METADATA: ${JSON.stringify(ctx.projectConfig || {})}`;

  for (const model of [...new Set(models)]) {
    for (const apiKey of keys) {
      try {
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), 11000);
        const res = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
            model
          )}:generateContent?key=${encodeURIComponent(apiKey)}`,
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            signal: controller.signal,
            body: JSON.stringify({
              systemInstruction: { parts: [{ text: systemInstruction }] },
              contents: [{ role: "user", parts: [{ text: userPrompt }] }],
              generationConfig: { temperature: 0.4 }
            })
          }
        );
        clearTimeout(timer);
        if (!res.ok) continue;
        const json = await res.json();
        const md = json?.candidates?.[0]?.content?.parts?.[0]?.text;
        if (md && md.trim().length > 250) {
          return { markdown: md.trim(), engine: model };
        }
      } catch (_) { }
    }
  }
  return null;
}

function getLocalStatus(targetDir = REPO_ROOT) {
  const branch = runGitIn(targetDir, "branch --show-current") || "unknown";
  const hooksPath = runGitIn(targetDir, "config core.hooksPath") || "(not installed)";
  const staged = runGitIn(targetDir, "diff --cached --name-only")
    .split(/\r?\n/)
    .filter(Boolean);

  const commits = runGitIn(targetDir, 'log -n 100 --pretty=format:"%h%x1f%an%x1f%ar%x1f%s"')
    .split(/\r?\n/)
    .filter(Boolean)
    .map((line) => {
      const [hash, author, date, ...rest] = line.split("\x1f");
      const original = rest.join(" ");
      const cls = classifySingleCommitMessage(original);
      return {
        hash,
        author: author || "",
        date: date || "",
        original,
        whackiest: cls.whackiest,
        prefix: cls.prefix,
        alreadyValid: cls.alreadyValid
      };
    });

  return {
    repoPath: targetDir,
    branch,
    hooksPath,
    hooksActive: hooksPath.includes(".githooks"),
    stagedCount: staged.length,
    stagedFiles: staged,
    dna: computeRepoDna(commits),
    commits
  };
}

async function classifyLocalRepo(targetDir = REPO_ROOT) {
  const prevCwd = process.cwd();
  try {
    process.chdir(targetDir);
    const stagedResult = await analyzeStaged();
    if (!stagedResult.empty) {
      return { mode: "staged", ...stagedResult };
    }

    const latestFilesRaw = runGitIn(targetDir, "show --name-status --pretty=format: HEAD");
    const files = latestFilesRaw
      .split(/\r?\n/)
      .filter(Boolean)
      .map((line) => {
        const parts = line.split(/\t+/);
        return { status: parts[0] || "M", file: parts[parts.length - 1] };
      });
    const diffText = runGitIn(targetDir, "show --unified=1 HEAD").slice(0, 8000);
    const latestMsg = runGitIn(targetDir, "log -n 1 --pretty=format:%s");

    const heuristic = classifyHeuristically(files, diffText);
    const primary = heuristic.ranked[0]?.prefix || "whack";
    const cleanDesc = latestMsg.replace(/^[a-z]+(\([^)]*\))?:\s*/i, "").trim() || "update repository files";

    return {
      mode: "latest-commit-preview",
      note: "No files currently staged — showing live classification of your latest commit (HEAD).",
      empty: false,
      prefix: primary,
      description: cleanDesc,
      suggestedMessage: `${primary}: ${cleanDesc}`,
      isAmbiguous: heuristic.isAmbiguous,
      ambiguityNote: heuristic.isAmbiguous
        ? `Changes span multiple categories (${heuristic.ranked
          .slice(0, 3)
          .map((r) => `${r.prefix} ${r.confidence}%`)
          .join(", ")}).`
        : null,
      ranked: heuristic.ranked.slice(0, 3),
      files,
      engine: "heuristic"
    };
  } finally {
    process.chdir(prevCwd);
  }
}

async function analyzeGithubViaShallowClone(owner, repo, persona) {
  const cloneUrl = `https://github.com/${owner}/${repo}.git`;
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "whackiest-gh-"));
  try {
    execSync(`git clone --depth=100 --single-branch "${cloneUrl}" "${tmpDir}"`, {
      stdio: ["pipe", "pipe", "pipe"],
      timeout: 30000
    });

    const localStat = getLocalStatus(tmpDir);
    const ctx = collectRepoContext(tmpDir);
    ctx.projectName = `${owner}/${repo}`;
    if (!ctx.problemStatement) ctx.problemStatement = `${owner}/${repo} public GitHub repository`;

    const aiResult = await generateLiveGeminiReadme(ctx, persona);
    const readmeMarkdown = aiResult ? aiResult.markdown : buildDeterministicReadme(ctx);
    const readmeEngine = aiResult ? aiResult.engine : "deterministic";

    return {
      repo: {
        fullName: `${owner}/${repo}`,
        url: `https://github.com/${owner}/${repo}`,
        description: ctx.problemStatement,
        stars: 0,
        forks: 0,
        languages: ctx.technologies,
        topics: []
      },
      source: "git-clone-fallback",
      primaryCategory: ctx.primaryCategory,
      secondaryCategories: ctx.secondaryCategories,
      recommendedSections: ctx.sections,
      technologies: ctx.technologies,
      dna: localStat.dna,
      commits: localStat.commits,
      readmeMarkdown,
      readmeEngine,
      existingReadmeScore: scoreReadmeQuality(ctx.existingReadme || ""),
      generatedReadmeScore: scoreReadmeQuality(readmeMarkdown)
    };
  } finally {
    try {
      fs.rmSync(tmpDir, { recursive: true, force: true });
    } catch (_) {}
  }
}

async function analyzeGithubRepo(repoUrl, persona = "judge") {
  const m = String(repoUrl || "").match(/github\.com\/([^/\s]+)\/([^/\s#?]+)/i);
  if (!m) {
    throw new Error("Please enter a valid GitHub repository URL (e.g. https://github.com/owner/repo)");
  }
  const owner = m[1];
  const repo = m[2].replace(/\.git$/i, "");
  const headers = {
    Accept: "application/vnd.github+json",
    "User-Agent": "MirrorCanvas-wHACKiest-Brownie"
  };
  if (process.env.GITHUB_TOKEN && process.env.GITHUB_TOKEN.trim()) {
    headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN.trim()}`;
  }

  const [repoRes, contentsRes, commitsRes, langsRes, readmeRes] = await Promise.all([
    fetch(`https://api.github.com/repos/${owner}/${repo}`, { headers }),
    fetch(`https://api.github.com/repos/${owner}/${repo}/contents`, { headers }),
    fetch(`https://api.github.com/repos/${owner}/${repo}/commits?per_page=100`, { headers }),
    fetch(`https://api.github.com/repos/${owner}/${repo}/languages`, { headers }),
    fetch(`https://api.github.com/repos/${owner}/${repo}/readme`, { headers })
  ]);

  if (repoRes.status === 403 || repoRes.status === 429) {
    console.warn(`[brownie] GitHub REST API rate-limited (HTTP ${repoRes.status}) — falling back to shallow git clone for ${owner}/${repo}`);
    return await analyzeGithubViaShallowClone(owner, repo, persona);
  }

  if (!repoRes.ok) {
    throw new Error(`GitHub API returned HTTP ${repoRes.status} for ${owner}/${repo} (check URL and make sure repo is public)`);
  }

  const repoInfo = await repoRes.json();
  const contents = contentsRes.ok ? await contentsRes.json() : [];
  const commitsRaw = commitsRes.ok ? await commitsRes.json() : [];
  const langs = langsRes.ok ? await langsRes.json() : {};
  let existingReadmeText = "";
  if (readmeRes.ok) {
    const rJson = await readmeRes.json().catch(() => null);
    if (rJson && rJson.content) {
      existingReadmeText = Buffer.from(rJson.content, "base64").toString("utf8");
    }
  }

  const files = Array.isArray(contents) ? contents.map((c) => c.name) : [];
  const langList = Object.keys(langs || {});
  const description = repoInfo.description || `${repoInfo.full_name} repository`;
  const topics = Array.isArray(repoInfo.topics) ? repoInfo.topics : [];

  const analysis = detectTechAndCategory(REPO_ROOT, files, {
    packages: [{ dependencies: Object.fromEntries(langList.map((l) => [l.toLowerCase(), "*"])) }],
    extensionManifest: files.includes("manifest.json") ? { name: repoInfo.name, permissions: [] } : null,
    problemStatement: `${description} ${topics.join(" ")} ${langList.join(" ")}`
  });

  const classifiedCommits = (Array.isArray(commitsRaw) ? commitsRaw : []).map((c) => {
    const original = (c.commit?.message || "").split(/\r?\n/)[0];
    const cls = classifySingleCommitMessage(original);
    return {
      hash: (c.sha || "").slice(0, 7),
      author: c.commit?.author?.name || c.author?.login || "",
      date: (c.commit?.author?.date || "").slice(0, 10),
      original,
      whackiest: cls.whackiest,
      prefix: cls.prefix,
      alreadyValid: cls.alreadyValid
    };
  });

  const dna = computeRepoDna(classifiedCommits);

  const syntheticCtx = {
    projectName: repoInfo.full_name,
    problemStatement: description,
    projectConfig: {
      name: repoInfo.full_name,
      tagline: description,
      track: topics.length ? topics.slice(0, 4).join(" / ") : `GitHub (${repoInfo.stargazers_count} stars)`
    },
    extensionManifest: files.includes("manifest.json") ? { name: repoInfo.name } : null,
    files,
    endpoints: [],
    recentCommits: classifiedCommits.slice(0, 10).map((c) => c.whackiest),
    technologies: [...new Set([...langList, ...analysis.technologies])],
    ...analysis
  };

  const aiResult = await generateLiveGeminiReadme(syntheticCtx, persona);
  const readmeMarkdown = aiResult ? aiResult.markdown : buildDeterministicReadme(syntheticCtx);
  const readmeEngine = aiResult ? aiResult.engine : "deterministic";

  return {
    repo: {
      fullName: repoInfo.full_name,
      url: repoInfo.html_url,
      description,
      stars: repoInfo.stargazers_count,
      forks: repoInfo.forks_count,
      languages: langList,
      topics
    },
    primaryCategory: analysis.primaryCategory,
    secondaryCategories: analysis.secondaryCategories,
    recommendedSections: analysis.sections,
    technologies: syntheticCtx.technologies,
    dna,
    commits: classifiedCommits,
    readmeMarkdown,
    readmeEngine,
    existingReadmeScore: scoreReadmeQuality(existingReadmeText),
    generatedReadmeScore: scoreReadmeQuality(readmeMarkdown)
  };
}

function getClientScript() {
  return `
    const COLORS = ${JSON.stringify(PREFIX_COLORS)};
    const state = {
      local: { commits: [], filter: "all", markdown: "", rawMode: false, name: "MirrorCanvas" },
      gh: { commits: [], filter: "all", markdown: "", rawMode: false, name: "repo" }
    };

    function esc(s) {
      return String(s || "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
    }

    function renderMarkdown(md) {
      const codeBlocks = [];
      const fenceRe = new RegExp("\\x60\\x60\\x60([a-zA-Z0-9_-]*)\\r?\\n([\\s\\S]*?)\\x60\\x60\\x60", "g");
      let html = String(md || "").replace(fenceRe, (_, lang, code) => {
        const idx = codeBlocks.length;
        if (String(lang || "").trim().toLowerCase() === "mermaid") {
          codeBlocks.push('<div class="mermaid-wrap"><div class="mermaid">' + esc(code.trim()) + "</div></div>");
        } else {
          codeBlocks.push("<pre><code>" + esc(code.trimEnd()) + "</code></pre>");
        }
        return "@@CODEBLOCK_" + idx + "@@";
      });
      html = esc(html);
      html = html.replace(/!\\[([^\\]]*)\\]\\((https?:\\/\\/[^)]+)\\)/g, '<img alt="$1" src="$2" />');
      html = html.replace(/\\[([^\\]]+)\\]\\((https?:\\/\\/[^)]+)\\)/g, '<a href="$2" target="_blank" style="color:#0369A1">$1</a>');
      html = html.replace(/^### (.+)$/gm, "<h3>$1</h3>");
      html = html.replace(/^## (.+)$/gm, "<h2>$1</h2>");
      html = html.replace(/^# (.+)$/gm, "<h1>$1</h1>");
      html = html.replace(/^&gt; (.+)$/gm, "<blockquote>$1</blockquote>");
      html = html.replace(/\\*\\*([^*]+)\\*\\*/g, "<strong>$1</strong>");
      const inlineCodeRe = new RegExp("\\x60([^\\x60]+)\\x60", "g");
      html = html.replace(inlineCodeRe, "<code>$1</code>");
      html = html.replace(/^- (.+)$/gm, "<li>$1</li>");
      html = html.replace(/(<li>.*<\\/li>\\n?)+/g, (m) => "<ul>" + m + "</ul>");
      html = html.replace(/\\n{2,}/g, "</p><p>");
      html = "<p>" + html + "</p>";
      html = html
        .replace(/<p>\\s*(<(?:h1|h2|h3|ul|pre|blockquote))/g, "$1")
        .replace(/(<\\/(?:h1|h2|h3|ul|pre|blockquote)>)\\s*<\\/p>/g, "$1");
      codeBlocks.forEach((blk, i) => {
        html = html.replace("@@CODEBLOCK_" + i + "@@", blk);
      });
      return html;
    }

    function switchTab(t) {
      document.getElementById("tabLocal").classList.toggle("active", t === "local");
      document.getElementById("tabGithub").classList.toggle("active", t === "github");
      document.getElementById("panelLocal").classList.toggle("hidden", t !== "local");
      document.getElementById("panelGithub").classList.toggle("hidden", t !== "github");
    }

    function pickGh(url) {
      document.getElementById("ghUrl").value = url;
      runGithub();
    }

    function renderDna(targetId, filtersId, scope, dna) {
      const box = document.getElementById(targetId);
      const barSegs = dna.breakdown.map((b) =>
        '<div class="dna-seg" style="width:' + Math.max(b.pct, 2) + '%;background:' + b.color + '" title="' + b.prefix + ': ' + b.count + ' (' + b.pct + '%)"></div>'
      ).join("");
      box.innerHTML =
        '<div class="dna-grid">' +
          '<div class="stat-box"><div class="stat-label">Repo Personality</div><div class="stat-val" style="font-size:1.1rem">' + esc(dna.archetype.title) + '</div><div class="muted">' + esc(dna.archetype.desc) + '</div></div>' +
          '<div class="stat-box"><div class="stat-label">Commit Hygiene Score</div><div class="stat-val">' + dna.hygieneScore + ' / 100</div><div class="muted">' + dna.validCount + ' of ' + dna.totalCommits + ' already follow wHACKiest</div></div>' +
          '<div class="stat-box"><div class="stat-label">Dominant Prefix</div><div class="stat-val"><span class="pfx" style="background:' + (dna.breakdown[0] ? dna.breakdown[0].color : "#0F172A") + '">' + (dna.breakdown[0] ? dna.breakdown[0].prefix : "whack") + '</span> ' + (dna.breakdown[0] ? dna.breakdown[0].pct : 0) + '%</div><div class="muted">' + esc(dna.breakdown[0] ? dna.breakdown[0].label : "") + '</div></div>' +
        '</div>' +
        '<div class="dna-bar">' + barSegs + '</div>';

      const fBox = document.getElementById(filtersId);
      fBox.innerHTML =
        '<button class="filter-pill ' + (state[scope].filter === "all" ? "active" : "") + '" data-scope="' + scope + '" data-pfx="all">All (' + dna.totalCommits + ')</button>' +
        dna.breakdown.map((b) =>
          '<button class="filter-pill ' + (state[scope].filter === b.prefix ? "active" : "") + '" data-scope="' + scope + '" data-pfx="' + b.prefix + '">' +
            '<span style="display:inline-block;width:8px;height:8px;border-radius:50%;background:' + b.color + ';margin-right:5px;"></span>' +
            b.prefix + " (" + b.count + ")" +
          "</button>"
        ).join("");

      fBox.querySelectorAll(".filter-pill").forEach((btn) => {
        btn.onclick = () => setFilter(btn.dataset.scope, btn.dataset.pfx);
      });
    }

    function setFilter(scope, pfx) {
      state[scope].filter = pfx;
      const filtersId = scope === "local" ? "localFilters" : "ghFilters";
      document.querySelectorAll("#" + filtersId + " .filter-pill").forEach((el) => {
        el.classList.toggle("active", el.dataset.pfx === pfx);
      });
      renderCommitList(scope);
    }

    function renderCommitList(scope) {
      const q = (document.getElementById(scope === "local" ? "localSearch" : "ghSearch")?.value || "").toLowerCase();
      const flt = state[scope].filter;
      const list = state[scope].commits.filter((c) => {
        if (flt !== "all" && c.prefix !== flt) return false;
        if (q && !(c.original + " " + c.whackiest + " " + c.author).toLowerCase().includes(q)) return false;
        return true;
      });
      const el = document.getElementById(scope === "local" ? "localCommits" : "ghCommits");
      el.innerHTML =
        '<div class="commit-row head"><span>SHA</span><span>Prefix</span><span>Original Commit</span><span>wHACKiest Standardized</span></div>' +
        list.map((c) =>
          '<div class="commit-row">' +
            '<span class="muted">' + esc(c.hash) + '</span>' +
            '<span class="pfx" style="background:' + (COLORS[c.prefix] || "#0F172A") + '">' + esc(c.prefix) + '</span>' +
            '<span class="commit-orig ' + (c.alreadyValid ? "clean" : "") + '">' + esc(c.original) + '</span>' +
            '<span class="commit-new">' + esc(c.whackiest) + '</span>' +
          '</div>'
        ).join("");
    }

    function toggleMdView(scope) {
      state[scope].rawMode = !state[scope].rawMode;
      const isRaw = state[scope].rawMode;
      document.getElementById(scope + "ReadmeRendered").classList.toggle("hidden", isRaw);
      document.getElementById(scope + "ReadmeRaw").classList.toggle("hidden", !isRaw);
      document.getElementById(scope + "ViewToggle").textContent = isRaw ? "Live Preview" : "Raw Markdown";
    }

    function copyReadme(scope) {
      navigator.clipboard.writeText(state[scope].markdown || "");
    }

    function downloadReadme(scope) {
      const blob = new Blob([state[scope].markdown || ""], { type: "text/markdown" });
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = "README.md";
      a.click();
    }

    async function loadLocalStatus() {
      const r = await fetch("/brownie/status");
      const s = await r.json();
      document.getElementById("topBadges").innerHTML =
        '<span class="glass-pill">Branch: <b>' + esc(s.branch) + '</b></span>' +
        '<span class="glass-pill ' + (s.hooksActive ? "ok" : "warn") + '">Hooks: ' + (s.hooksActive ? "Active (.githooks)" : "Run install-hooks.js") + '</span>' +
        '<span class="glass-pill">Staged: <b>' + s.stagedCount + '</b></span>';

      state.local.commits = s.commits || [];
      document.getElementById("localCommitCount").textContent = state.local.commits.length;
      renderDna("localDna", "localFilters", "local", s.dna);
      renderCommitList("local");
    }

    async function runLocalClassify() {
      const out = document.getElementById("classifyOut");
      out.innerHTML = '<span class="muted">Inspecting diff...</span>';
      const r = await fetch("/brownie/classify", { method: "POST" });
      const d = await r.json();
      renderClassificationBox(out, d);
    }

    async function simulateMessage() {
      const txt = document.getElementById("simInput").value.trim();
      if (!txt) return;
      const out = document.getElementById("classifyOut");
      const r = await fetch("/brownie/simulate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: txt })
      });
      const d = await r.json();
      renderClassificationBox(out, d);
    }

    function renderClassificationBox(out, d) {
      let html = "";
      if (d.note) html += '<p class="muted" style="margin-bottom:8px;">' + esc(d.note) + "</p>";
      if (d.receiptLine) {
        html += '<div class="glass-pill ok" style="margin-bottom:8px;">Commit Receipt: <b>' + esc(d.receiptLine) + "</b></div>";
      }
      html += '<div class="row" style="margin-bottom:8px;">' +
        '<span class="pfx" style="background:' + (COLORS[d.prefix] || "#0F172A") + ';font-size:0.85rem;padding:4px 10px;">' + esc(d.prefix) + '</span>' +
        '<input type="text" id="editableCommitMsg" value="' + esc(d.suggestedMessage) + '" />' +
        '<button class="btn sm ghost" id="copyCommitBtn">Copy</button>' +
      '</div>';
      if (d.ranked && d.ranked.length) {
        html += '<div class="row" style="margin-bottom:8px;">' + d.ranked.map((x) =>
          '<span class="glass-pill"><span style="width:8px;height:8px;border-radius:50%;background:' + (COLORS[x.prefix] || "#0F172A") + '"></span>' + x.prefix + " " + x.confidence + "% (" + x.label + ")</span>"
        ).join("") + "</div>";
      }
      if (d.hunks && d.hunks.length) {
        html += '<div style="margin:8px 0;padding:10px 12px;border-radius:10px;background:rgba(255,255,255,0.72);border:1px solid rgba(15,23,42,0.08);">' +
          '<div class="stat-label" style="margin-bottom:6px;">Hunk-Level Evidence</div>' +
          d.hunks.slice(0, 6).map((h) =>
            '<div style="font-size:0.8rem;margin-bottom:4px;"><span class="pfx" style="background:' + (COLORS[h.prefix] || "#0F172A") + ';margin-right:6px;">' + esc(h.prefix) + "</span>" + esc(h.evidence) + "</div>"
          ).join("") +
        "</div>";
      }
      if (d.skepticChallenges && d.skepticChallenges.length) {
        html += '<div style="margin:8px 0;padding:10px 12px;border-radius:10px;background:rgba(245,158,11,0.12);border:1px solid rgba(245,158,11,0.35);">' +
          '<div class="stat-label" style="color:#b45309;margin-bottom:4px;">Skeptic Agent Disagreement &amp; Resolution</div>' +
          d.skepticChallenges.map((c) => '<div style="font-size:0.82rem;color:#78350f;">' + esc(c.reason) + "</div>").join("") +
        "</div>";
      }
      if (d.blastRadius && d.blastRadius.length) {
        html += '<div class="glass-pill" style="margin-top:6px;">Blast Radius: ' +
          d.blastRadius.map((b) => esc(b.file) + " -> " + b.dependents.length + " dependent(s)").join(" | ") +
        "</div>";
      }
      if (d.isAmbiguous && d.ambiguityNote) {
        html += '<div class="glass-pill warn" style="margin-top:8px;">Reviewer: ' + esc(d.ambiguityNote) + "</div>";
      }
      out.innerHTML = html;
      const copyBtn = document.getElementById("copyCommitBtn");
      if (copyBtn) copyBtn.onclick = () => navigator.clipboard.writeText(document.getElementById("editableCommitMsg").value);

      updateAgentHandoffs({
        Scout: { target: "Local Git Repository", mode: d.mode || "staged" },
        Reader: { filesScanned: (d.files || []).length, hunksParsed: (d.hunks || []).length, blastRadius: d.blastRadius || [] },
        Classifier: { primary: d.prefix, ranked: d.ranked || [], splitGroups: d.splitGroups || {} },
        Skeptic: {
          status: (d.skepticChallenges || []).length > 0 ? "CHALLENGED & RECLASSIFIED" : "VERIFIED",
          challenges: d.skepticChallenges || [],
          ambiguityCheck: d.ambiguityNote || "Single clear intent"
        },
        Scribe: { suggestedMessage: d.suggestedMessage, engine: d.engine }
      });
    }

    let latestAgentPayloads = {
      Scout: { role: "Detects active GitHub tile or local repository", status: "Ready" },
      Reader: { role: "Extracts hunks, import graph, routes, and commit history", status: "Waiting" },
      Classifier: { role: "Scores hunks across 9 wHACKiest prefixes", status: "Waiting" },
      Skeptic: { role: "Challenges mislabeled hunks & verifies file:line citations", status: "Waiting" },
      Scribe: { role: "Writes approved commit messages & evidence-cited READMEs", status: "Waiting" }
    };

    function updateAgentHandoffs(payloads) {
      latestAgentPayloads = payloads;
      const bar = document.getElementById("agentPipelineBar");
      if (!bar) return;
      const names = ["Scout", "Reader", "Classifier", "Skeptic", "Scribe"];
      bar.innerHTML = names.map((name, idx) => {
        const isChallenged = name === "Skeptic" && payloads.Skeptic && String(payloads.Skeptic.status || "").includes("CHALLENGED");
        return '<button class="agent-node ' + (isChallenged ? "challenged" : "done") + '" data-agent="' + name + '">' +
          '<span class="agent-step">' + (idx + 1) + '</span>' +
          '<span>' + name + '</span>' +
        '</button>' + (idx < names.length - 1 ? '<span class="agent-arrow">-&gt;</span>' : "");
      }).join("");
      bar.querySelectorAll(".agent-node").forEach((btn) => {
        btn.onclick = () => showAgentPayload(btn.dataset.agent);
      });
    }

    function showAgentPayload(name) {
      const box = document.getElementById("agentPayloadBox");
      if (!box) return;
      box.classList.remove("hidden");
      box.textContent = "[" + name + " Agent Handoff JSON]\\n" + JSON.stringify(latestAgentPayloads[name] || {}, null, 2);
    }

    async function runLocalReadme() {
      const card = document.getElementById("localReadmeCard");
      card.classList.remove("hidden");
      const persona = document.getElementById("localPersona").value;
      document.getElementById("localReadmeRendered").innerHTML = '<p class="muted">Generating personalized README (' + esc(persona) + ' mode)...</p>';
      const r = await fetch("/brownie/readme", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ persona })
      });
      const d = await r.json();
      state.local.markdown = d.readmeMarkdown;
      document.getElementById("localReadmeMeta").innerHTML =
        '<span class="glass-pill ok">Category: <b>' + esc(d.primaryCategory) + '</b></span>' +
        (d.secondaryCategories || []).map((c) => '<span class="glass-pill">' + esc(c) + "</span>").join("") +
        '<span class="glass-pill">Engine: <b>' + esc(d.readmeEngine) + '</b></span>' +
        '<span class="glass-pill ok">Quality Score: <b>' + d.generatedReadmeScore.score + '/100</b></span>';
      document.getElementById("localReadmeRendered").innerHTML = renderMarkdown(d.readmeMarkdown);
      document.getElementById("localReadmeRaw").textContent = d.readmeMarkdown;
      renderMermaidIn("localReadmeRendered");
    }

    async function runGithub() {
      const status = document.getElementById("ghStatus");
      const resBox = document.getElementById("ghResults");
      const url = document.getElementById("ghUrl").value.trim();
      const persona = document.getElementById("ghPersona").value;
      resBox.classList.add("hidden");
      status.innerHTML = '<span class="glass-pill">Fetching up to 100 commits and generating personalized README...</span>';

      const r = await fetch("/brownie/github", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url, persona })
      });
      const d = await r.json();
      if (d.error) {
        status.innerHTML = '<span class="glass-pill warn">Error: ' + esc(d.error) + "</span>";
        return;
      }

      status.innerHTML = '<span class="glass-pill ok">Analysis complete for ' + esc(d.repo.fullName) + " (" + d.repo.stars + " stars)</span>";
      resBox.classList.remove("hidden");

      state.gh.commits = d.commits || [];
      state.gh.markdown = d.readmeMarkdown;
      state.gh.filter = "all";

      document.getElementById("ghRepoName").textContent = d.repo.fullName;
      document.getElementById("ghCommitCount").textContent = state.gh.commits.length;
      document.getElementById("ghCategoryBadge").textContent = d.primaryCategory + (d.secondaryCategories.length ? " + " + d.secondaryCategories.join(", ") : "");
      renderDna("ghDna", "ghFilters", "gh", d.dna);
      renderCommitList("gh");

      document.getElementById("ghReadmeMeta").innerHTML =
        '<span class="glass-pill ok">Detected: <b>' + esc(d.primaryCategory) + '</b></span>' +
        '<span class="glass-pill">Engine: <b>' + esc(d.readmeEngine) + '</b></span>' +
        '<span class="glass-pill warn">Existing README: <b>' + d.existingReadmeScore.score + '/100</b></span>' +
        '<span class="glass-pill ok">Generated README: <b>' + d.generatedReadmeScore.score + '/100</b></span>';
      document.getElementById("ghReadmeRendered").innerHTML = renderMarkdown(d.readmeMarkdown);
      document.getElementById("ghReadmeRaw").textContent = d.readmeMarkdown;
      renderMermaidIn("ghReadmeRendered");
    }

    function renderMermaidIn(containerId) {
      if (typeof window.mermaid === "undefined") return;
      const el = document.getElementById(containerId);
      if (!el) return;
      const nodes = el.querySelectorAll(".mermaid");
      if (!nodes.length) return;
      try {
        window.mermaid.initialize({ startOnLoad: false, theme: "neutral", securityLevel: "loose" });
        window.mermaid.run({ nodes });
      } catch (_) {}
    }

    loadLocalStatus();

    // Auto-open GitHub X-Ray if launched from MirrorCanvas Copilot Dock (?repo=https://github.com/owner/repo)
    const initialRepo = new URLSearchParams(window.location.search).get("repo");
    if (initialRepo) {
      switchTab("github");
      document.getElementById("ghUrl").value = initialRepo;
      runGithub();
    }
  `;
}

function renderBrownieHtml() {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>MirrorCanvas · wHACKiest Repo Intelligence Studio</title>
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Bitcount+Single:wght@400;600&family=Share+Tech&display=swap">
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    :root {
      --font-brand: 'Bitcount Single', monospace;
      --font-ui: 'Share Tech', sans-serif;
      --ink: #0F172A;
      --body: #334155;
      --muted: #64748B;
      --glass: rgba(255, 255, 255, 0.54);
      --glass-strong: rgba(255, 255, 255, 0.78);
      --border: 1px solid rgba(255, 255, 255, 0.82);
      --shadow: 0 12px 32px -6px rgba(15, 23, 42, 0.10);
      --glacial: #0369A1;
    }
    body {
      position: relative;
      min-height: 100vh;
      background: #FFFFFF;
      color: var(--ink);
      font-family: var(--font-ui);
      font-size: 14px;
      line-height: 1.5;
      overflow-x: hidden;
    }
    .silk-bg-canvas {
      position: fixed; inset: 0; width: 100vw; height: 100vh;
      pointer-events: none; z-index: 0;
    }
    .app {
      position: relative; z-index: 1;
      max-width: 1120px; margin: 0 auto; padding: 18px 20px 40px;
    }
    .top-bar {
      display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 12px;
      padding: 12px 18px; border-radius: 16px;
      background: var(--glass-strong); backdrop-filter: blur(22px);
      border: var(--border); box-shadow: var(--shadow);
      margin-bottom: 16px;
    }
    .brand { display: flex; align-items: center; gap: 10px; }
    .brand-title { font-family: var(--font-brand); font-size: 1.35rem; color: var(--ink); letter-spacing: 0.02em; }
    .brand-sub {
      font-size: 0.75rem; font-weight: 700; padding: 3px 10px; border-radius: 999px;
      background: rgba(3, 105, 161, 0.12); color: var(--glacial); border: 1px solid rgba(3, 105, 161, 0.25);
    }
    .glass-pill {
      display: inline-flex; align-items: center; gap: 6px;
      padding: 4px 11px; border-radius: 999px; font-size: 0.78rem;
      background: rgba(255, 255, 255, 0.72); border: 1px solid rgba(15, 23, 42, 0.10);
      color: var(--body);
    }
    .glass-pill.ok { background: rgba(16, 185, 129, 0.14); color: #047857; border-color: rgba(16, 185, 129, 0.35); }
    .glass-pill.warn { background: rgba(245, 158, 11, 0.15); color: #b45309; border-color: rgba(245, 158, 11, 0.35); }
    .mode-bar { display: flex; gap: 8px; flex-wrap: wrap; margin-bottom: 16px; }
    .mode-btn {
      font-family: var(--font-ui); font-size: 0.88rem;
      padding: 9px 16px; border-radius: 12px; cursor: pointer;
      background: var(--glass); backdrop-filter: blur(18px);
      border: var(--border); color: var(--body); box-shadow: var(--shadow);
      transition: all 0.18s ease;
    }
    .mode-btn:hover { background: var(--glass-strong); color: var(--ink); transform: translateY(-1px); }
    .mode-btn.active { background: var(--ink); color: #fff; border-color: var(--ink); }
    .card {
      background: var(--glass); backdrop-filter: blur(22px);
      border: var(--border); border-radius: 16px; box-shadow: var(--shadow);
      padding: 18px 20px; margin-bottom: 16px;
    }
    .card-head {
      display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 10px;
      margin-bottom: 12px;
    }
    .card h2 { font-size: 1.05rem; color: var(--ink); letter-spacing: 0.02em; }
    .muted { color: var(--muted); font-size: 0.84rem; }
    .row { display: flex; gap: 8px; flex-wrap: wrap; align-items: center; }
    input[type="text"], select {
      font-family: var(--font-ui); font-size: 0.9rem;
      padding: 9px 13px; border-radius: 10px;
      border: 1px solid rgba(15, 23, 42, 0.14);
      background: rgba(255, 255, 255, 0.84); color: var(--ink);
    }
    input[type="text"] { flex: 1; min-width: 240px; }
    input[type="text"]:focus { outline: none; border-color: var(--glacial); box-shadow: 0 0 0 3px rgba(3,105,161,0.12); }
    .btn {
      font-family: var(--font-ui); font-size: 0.86rem;
      padding: 9px 15px; border-radius: 10px; cursor: pointer;
      border: 1px solid var(--ink); background: var(--ink); color: #fff;
      transition: all 0.16s ease;
    }
    .btn:hover { background: var(--glacial); border-color: var(--glacial); transform: translateY(-1px); }
    .btn.ghost {
      background: rgba(255, 255, 255, 0.76); color: var(--ink);
      border: 1px solid rgba(15, 23, 42, 0.15);
    }
    .btn.ghost:hover { background: #fff; border-color: var(--glacial); color: var(--glacial); }
    .btn.sm { padding: 5px 10px; font-size: 0.78rem; border-radius: 8px; }
    .dna-grid {
      display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 12px;
      margin-bottom: 14px;
    }
    .stat-box {
      background: rgba(255, 255, 255, 0.72); border: 1px solid rgba(255, 255, 255, 0.9);
      border-radius: 12px; padding: 13px 15px;
    }
    .stat-label { font-size: 0.74rem; color: var(--muted); text-transform: uppercase; letter-spacing: 0.06em; }
    .stat-val { font-size: 1.35rem; font-weight: 700; color: var(--ink); margin-top: 2px; }
    .dna-bar {
      display: flex; height: 14px; border-radius: 999px; overflow: hidden;
      background: rgba(15, 23, 42, 0.08); margin: 10px 0 12px;
    }
    .dna-seg { height: 100%; transition: width 0.35s ease; }
    .pfx {
      display: inline-block; font-size: 0.73rem; font-weight: 700; padding: 2px 8px;
      border-radius: 6px; color: #fff; letter-spacing: 0.03em; flex-shrink: 0;
    }
    .filter-pill {
      font-family: var(--font-ui); font-size: 0.76rem; padding: 4px 10px; border-radius: 999px;
      cursor: pointer; border: 1px solid rgba(15, 23, 42, 0.14);
      background: rgba(255, 255, 255, 0.74); color: var(--body);
    }
    .filter-pill.active { background: var(--ink); color: #fff; border-color: var(--ink); }
    .commit-list {
      max-height: 360px; overflow-y: auto; border-radius: 10px;
      background: rgba(255, 255, 255, 0.66); border: 1px solid rgba(15, 23, 42, 0.08);
    }
    .commit-row {
      display: grid; grid-template-columns: 64px 92px 1fr 1fr; gap: 10px; align-items: center;
      padding: 8px 12px; border-bottom: 1px solid rgba(15, 23, 42, 0.06); font-size: 0.82rem;
    }
    .commit-row.head {
      position: sticky; top: 0; background: rgba(248, 250, 252, 0.96);
      font-size: 0.73rem; text-transform: uppercase; color: var(--muted); font-weight: 700; z-index: 2;
    }
    .commit-orig { color: var(--muted); text-decoration: line-through; opacity: 0.8; }
    .commit-orig.clean { text-decoration: none; color: #047857; opacity: 1; }
    .commit-new { color: var(--ink); font-weight: 600; }
    .readme-rendered {
      background: rgba(255, 255, 255, 0.88); border: 1px solid rgba(15, 23, 42, 0.10);
      border-radius: 12px; padding: 22px 26px; max-height: 520px; overflow-y: auto;
      color: var(--ink); line-height: 1.65;
    }
    .readme-rendered h1 { font-size: 1.55rem; margin-bottom: 10px; border-bottom: 1px solid #e2e8f0; padding-bottom: 8px; }
    .readme-rendered h2 { font-size: 1.15rem; margin: 18px 0 8px; color: var(--glacial); }
    .readme-rendered h3 { font-size: 0.98rem; margin: 12px 0 6px; }
    .readme-rendered p { margin-bottom: 10px; }
    .readme-rendered ul, .readme-rendered ol { margin: 6px 0 12px 22px; }
    .readme-rendered li { margin-bottom: 4px; }
    .readme-rendered blockquote {
      border-left: 3px solid var(--glacial); padding: 6px 12px; margin: 8px 0 12px;
      background: rgba(3, 105, 161, 0.06); border-radius: 0 8px 8px 0; color: var(--body);
    }
    .readme-rendered code {
      background: rgba(15, 23, 42, 0.07); padding: 1px 5px; border-radius: 4px; font-size: 0.82rem;
    }
    .readme-rendered pre {
      background: #0F172A; color: #e2e8f0; padding: 12px 14px; border-radius: 10px;
      overflow-x: auto; margin: 10px 0 14px; font-size: 0.8rem;
    }
    .readme-rendered pre code { background: none; color: inherit; padding: 0; }
    .readme-rendered img { max-height: 22px; vertical-align: middle; margin-right: 4px; }
    .mermaid-wrap {
      background: rgba(248, 250, 252, 0.95); border: 1px solid rgba(15, 23, 42, 0.10);
      border-radius: 12px; padding: 14px; margin: 12px 0 16px; overflow-x: auto; text-align: center;
    }
    .mermaid-wrap svg { max-width: 100%; height: auto; }
    .raw-md {
      background: #0F172A; color: #e2e8f0; border-radius: 12px; padding: 16px;
      max-height: 520px; overflow: auto; white-space: pre-wrap; font-size: 0.8rem;
    }
    .hidden { display: none !important; }
    .agent-bar {
      display: flex; align-items: center; gap: 8px; flex-wrap: wrap;
    }
    .agent-node {
      display: inline-flex; align-items: center; gap: 7px;
      font-family: var(--font-ui); font-size: 0.82rem; font-weight: 700;
      padding: 6px 12px; border-radius: 999px; cursor: pointer;
      background: rgba(255, 255, 255, 0.78); color: var(--ink);
      border: 1px solid rgba(15, 23, 42, 0.14); transition: all 0.15s ease;
    }
    .agent-node:hover { border-color: var(--glacial); color: var(--glacial); transform: translateY(-1px); }
    .agent-node.done { border-color: rgba(16, 185, 129, 0.45); background: rgba(16, 185, 129, 0.10); color: #047857; }
    .agent-node.challenged { border-color: rgba(245, 158, 11, 0.65); background: rgba(245, 158, 11, 0.16); color: #b45309; }
    .agent-step {
      display: inline-flex; align-items: center; justify-content: center;
      width: 18px; height: 18px; border-radius: 50%; font-size: 0.7rem;
      background: var(--ink); color: #fff;
    }
    .agent-arrow { color: var(--muted); font-size: 0.8rem; font-weight: 700; }
    @media (max-width: 720px) {
      .commit-row { grid-template-columns: 56px 84px 1fr; }
      .commit-orig { display: none; }
    }
  </style>
</head>
<body>
  <canvas id="silkBgCanvas" class="silk-bg-canvas" aria-hidden="true"></canvas>

  <div class="app">
    <header class="top-bar">
      <div class="brand">
        <span class="brand-title">MirrorCanvas</span>
        <span class="brand-sub">wHACKiest Repo Intelligence Studio</span>
      </div>
      <div class="row" id="topBadges">
        <span class="glass-pill">Syncing repo...</span>
      </div>
    </header>

    <div class="mode-bar">
      <button class="mode-btn active" id="tabLocal" onclick="switchTab('local')">Local Repo &amp; Pre-Commit Hooks</button>
      <button class="mode-btn" id="tabGithub" onclick="switchTab('github')">Any GitHub Repo X-Ray</button>
    </div>

    <div class="card" style="padding:14px 18px;">
      <div class="card-head" style="margin-bottom:8px;">
        <h2>Multi-Agent Handoff Pipeline (Click Any Agent to Inspect JSON)</h2>
        <span class="muted">Narrow scope per agent · Skeptic audits every claim</span>
      </div>
      <div class="agent-bar" id="agentPipelineBar">
        <button class="agent-node" onclick="showAgentPayload('Scout')"><span class="agent-step">1</span>Scout</button>
        <span class="agent-arrow">-&gt;</span>
        <button class="agent-node" onclick="showAgentPayload('Reader')"><span class="agent-step">2</span>Reader</button>
        <span class="agent-arrow">-&gt;</span>
        <button class="agent-node" onclick="showAgentPayload('Classifier')"><span class="agent-step">3</span>Classifier</button>
        <span class="agent-arrow">-&gt;</span>
        <button class="agent-node" onclick="showAgentPayload('Skeptic')"><span class="agent-step">4</span>Skeptic</button>
        <span class="agent-arrow">-&gt;</span>
        <button class="agent-node" onclick="showAgentPayload('Scribe')"><span class="agent-step">5</span>Scribe</button>
      </div>
      <pre id="agentPayloadBox" class="raw-md hidden" style="margin-top:10px;max-height:200px;"></pre>
    </div>

    <section id="panelLocal">
      <div class="card">
        <div class="card-head">
          <h2>Intelligent Commit Classifier (Pre-Commit Engine)</h2>
          <div class="row">
            <button class="btn" onclick="runLocalClassify()">Classify Staged Diff</button>
            <button class="btn ghost" onclick="runLocalReadme()">Generate Live README</button>
          </div>
        </div>
        <p class="muted" style="margin-bottom:10px;">Analyzes staged changes across all 9 wHACKiest prefixes, flags ambiguous multi-category commits, and lets you edit before committing.</p>
        <div class="row" style="margin-bottom:10px;">
          <input type="text" id="simInput" placeholder="Commit Simulator: type any rough commit like 'fixed laggy scroll and tweaked css button'..." />
          <button class="btn ghost" onclick="simulateMessage()">Simulate Prefix</button>
        </div>
        <div id="classifyOut"></div>
      </div>

      <div class="card">
        <div class="card-head">
          <h2>Local Repo DNA &amp; Commit Standardization (<span id="localCommitCount">0</span> Commits)</h2>
          <input type="text" id="localSearch" placeholder="Filter commits..." style="max-width:220px;padding:6px 10px;" oninput="renderCommitList('local')" />
        </div>
        <div id="localDna"></div>
        <div class="row" id="localFilters" style="margin-bottom:10px;"></div>
        <div class="commit-list" id="localCommits"></div>
      </div>

      <div class="card hidden" id="localReadmeCard">
        <div class="card-head">
          <h2>Personalized README Studio</h2>
          <div class="row">
            <select id="localPersona" onchange="runLocalReadme()">
              <option value="judge">Hackathon Judge Mode</option>
              <option value="engineer">Engineer Deep-Dive</option>
              <option value="startup">Startup Product Pitch</option>
            </select>
            <button class="btn sm ghost" id="localViewToggle" onclick="toggleMdView('local')">Raw Markdown</button>
            <button class="btn sm ghost" onclick="copyReadme('local')">Copy</button>
            <button class="btn sm" onclick="downloadReadme('local')">Download README.md</button>
          </div>
        </div>
        <div class="row" id="localReadmeMeta" style="margin-bottom:12px;"></div>
        <div id="localReadmeRendered" class="readme-rendered"></div>
        <pre id="localReadmeRaw" class="raw-md hidden"></pre>
      </div>
    </section>

    <section id="panelGithub" class="hidden">
      <div class="card">
        <div class="card-head">
          <h2>Analyze Any Public GitHub Repository (Up to 100 Commits + Live README)</h2>
        </div>
        <div class="row" style="margin-bottom:10px;">
          <input type="text" id="ghUrl" value="https://github.com/Sanjana186/MirrorCanvas-" placeholder="https://github.com/owner/repo" />
          <select id="ghPersona">
            <option value="judge">Hackathon Judge Mode</option>
            <option value="engineer">Engineer Deep-Dive</option>
            <option value="startup">Startup Product Pitch</option>
          </select>
          <button class="btn" onclick="runGithub()">X-Ray Repo</button>
        </div>
        <div class="row">
          <span class="muted">Quick Presets:</span>
          <button class="btn sm ghost" onclick="pickGh('https://github.com/Sanjana186/MirrorCanvas-')">MirrorCanvas</button>
          <button class="btn sm ghost" onclick="pickGh('https://github.com/stripe/stripe-node')">Stripe (Fintech)</button>
          <button class="btn sm ghost" onclick="pickGh('https://github.com/huggingface/transformers')">Transformers (AI/ML)</button>
          <button class="btn sm ghost" onclick="pickGh('https://github.com/vercel/next.js')">Next.js (Web App)</button>
        </div>
        <div id="ghStatus" style="margin-top:12px;"></div>
      </div>

      <div id="ghResults" class="hidden">
        <div class="card">
          <div class="card-head">
            <h2>Repo DNA &amp; Commit Standardization (<span id="ghRepoName"></span> · <span id="ghCommitCount">0</span> Commits)</h2>
            <input type="text" id="ghSearch" placeholder="Filter commits..." style="max-width:220px;padding:6px 10px;" oninput="renderCommitList('gh')" />
          </div>
          <div id="ghDna"></div>
          <div class="row" id="ghFilters" style="margin-bottom:10px;"></div>
          <div class="commit-list" id="ghCommits"></div>
        </div>

        <div class="card">
          <div class="card-head">
            <h2>Personalized README Studio (<span id="ghCategoryBadge"></span>)</h2>
            <div class="row">
              <button class="btn sm ghost" id="ghViewToggle" onclick="toggleMdView('gh')">Raw Markdown</button>
              <button class="btn sm ghost" onclick="copyReadme('gh')">Copy</button>
              <button class="btn sm" onclick="downloadReadme('gh')">Download README.md</button>
            </div>
          </div>
          <div class="row" id="ghReadmeMeta" style="margin-bottom:12px;"></div>
          <div id="ghReadmeRendered" class="readme-rendered"></div>
          <pre id="ghReadmeRaw" class="raw-md hidden"></pre>
        </div>
      </div>
    </section>
  </div>

  <script src="https://cdn.jsdelivr.net/npm/mermaid@11/dist/mermaid.min.js"></script>
  <script src="/brownie/silk-bg.js"></script>
  <script>${getClientScript()}</script>
</body>
</html>`;
}

function registerBrownieRoutes(app) {
  app.get("/brownie/silk-bg.js", (req, res) => {
    const silkPath = path.join(REPO_ROOT, "silk-bg.js");
    if (fs.existsSync(silkPath)) {
      res.setHeader("Content-Type", "application/javascript; charset=utf-8");
      return res.sendFile(silkPath);
    }
    res.status(404).send("// silk-bg.js not found");
  });

  app.get("/brownie", (req, res) => {
    res.setHeader("Content-Type", "text/html; charset=utf-8");
    res.send(renderBrownieHtml());
  });

  app.get("/brownie/status", (req, res) => {
    res.json(getLocalStatus(REPO_ROOT));
  });

  app.post("/brownie/classify", async (req, res) => {
    try {
      const result = await classifyLocalRepo(REPO_ROOT);
      res.json(result);
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  app.post("/brownie/simulate", (req, res) => {
    const message = String(req.body?.message || "").trim();
    const cls = classifySingleCommitMessage(message);
    const heuristic = classifyHeuristically([{ status: "M", file: "simulated.js" }], `+ ${message}`);
    res.json({
      mode: "simulation",
      prefix: cls.prefix,
      suggestedMessage: cls.whackiest,
      isAmbiguous: heuristic.isAmbiguous,
      ambiguityNote: heuristic.isAmbiguous
        ? `This message mixes multiple intents (${heuristic.ranked.slice(0, 3).map((r) => `${r.prefix} ${r.confidence}%`).join(", ")}).`
        : null,
      ranked: heuristic.ranked.slice(0, 3),
      engine: "simulator"
    });
  });

  app.post("/brownie/readme", async (req, res) => {
    try {
      const persona = String(req.body?.persona || "judge");
      const ctx = collectRepoContext(REPO_ROOT);
      const ai = await generateLiveGeminiReadme(ctx, persona);
      const readmeMarkdown = ai ? ai.markdown : buildDeterministicReadme(ctx);
      res.json({
        projectName: ctx.projectName,
        primaryCategory: ctx.primaryCategory,
        secondaryCategories: ctx.secondaryCategories,
        technologies: ctx.technologies,
        endpoints: ctx.endpoints,
        readmeMarkdown,
        readmeEngine: ai ? ai.engine : "deterministic",
        existingReadmeScore: scoreReadmeQuality(ctx.existingReadme),
        generatedReadmeScore: scoreReadmeQuality(readmeMarkdown)
      });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  app.post("/brownie/github", async (req, res) => {
    try {
      const url = String(req.body?.url || "").trim();
      const persona = String(req.body?.persona || "judge");
      const result = await analyzeGithubRepo(url, persona);
      res.json(result);
    } catch (err) {
      res.status(400).json({ error: err.message });
    }
  });
}

module.exports = { registerBrownieRoutes, getLocalStatus, classifyLocalRepo, analyzeGithubRepo, getClientScript };
