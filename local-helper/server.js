const path = require("path");
const fs = require("fs");
require("dotenv").config({ path: path.join(__dirname, ".env") });

const express = require("express");
const cors = require("cors");
const pdfParse = require("pdf-parse");
const { SafeFolderStore } = require("./files");
const {
  analyzeWorkspace,
  resolveIntentUrls,
  getConfiguredKeys,
  isMockMode,
  taskContextStore
} = require("./gemini");
const { handleGoalConversation } = require("./sourceDiscovery");
const { ObservabilityStore } = require("./telemetry");

const PORT = parseInt(process.env.PORT || "4310", 10);
const SAFE_FOLDER_PATH = (process.env.SAFE_FOLDER_PATH || "").trim() || undefined;

const app = express();
const telemetry = new ObservabilityStore();

// Allow Chrome extension origins & localhost UI
app.use(
  cors({
    origin: true,
    methods: ["GET", "POST", "OPTIONS"],
    allowedHeaders: ["Content-Type", "X-MC-Client-Id"]
  })
);
app.use(express.json({ limit: "6mb" }));

// Real-time observability middleware (records every real application HTTP request)
app.use((req, res, next) => {
  if (req.method === "OPTIONS" || req.path.startsWith("/telemetry") || req.path === "/observability") {
    return next();
  }
  const startNs = process.hrtime.bigint();
  const clientId = String(req.headers["x-mc-client-id"] || req.ip || "local-client").trim();
  const userAgent = String(req.headers["user-agent"] || "");

  res.on("finish", () => {
    const durationMs = Number(process.hrtime.bigint() - startNs) / 1e6;
    const isError = res.statusCode >= 400;
    let detail = "";
    if (req.path === "/analyze" && req.body?.goal) {
      detail = `Goal: ${String(req.body.goal).slice(0, 80)}`;
    } else if (req.path === "/docs/search" && req.query?.q) {
      detail = `Query: ${String(req.query.q).slice(0, 60)}`;
    } else if (isError) {
      detail = `HTTP ${res.statusCode}`;
    }
    telemetry.record({
      kind: "http",
      route: req.path,
      method: req.method,
      status: res.statusCode,
      durationMs,
      isError,
      clientId,
      userAgent,
      detail
    });
  });

  next();
});

const fileStore = new SafeFolderStore(SAFE_FOLDER_PATH);
const activityLog = [];

function pushActivity(entry) {
  if (!entry) return;
  activityLog.unshift({
    timestamp: entry.timestamp || new Date().toISOString(),
    engine: entry.engine || "system",
    action: entry.action || "event",
    sources: Array.isArray(entry.sources) ? entry.sources : [],
    details: String(entry.details || "")
  });
  if (activityLog.length > 50) activityLog.length = 50;
}

// ============================================================================
// LOCKED API CONTRACT #1: POST /analyze
// Input:  { goal, tiles: [ { tileId, url, title, text, inputs } ], approvedDocsOnly: true }
// Output: { summary, type, message, actionLabel, payload, activityLogEntry }
// ============================================================================
app.post("/analyze", async (req, res) => {
  try {
    const { goal = "", tiles = [], approvedDocsOnly = true, manual = false } = req.body || {};
    const result = await analyzeWorkspace({ goal, tiles, approvedDocsOnly, manual }, fileStore);
    if (result.activityLogEntry) {
      pushActivity(result.activityLogEntry);
    }
    res.json(result);
  } catch (err) {
    console.error("[server] /analyze error:", err);
    res.status(500).json({
      summary: "Could not complete analysis.",
      type: "none",
      message: "Analysis temporarily unavailable.",
      actionLabel: null,
      payload: {},
      activityLogEntry: {
        timestamp: new Date().toISOString(),
        engine: "server",
        action: "analyze_error",
        sources: [],
        details: err.message
      }
    });
  }
});

// ============================================================================
// LOCKED API CONTRACT #2: GET /docs/search?q=marksheet
// Output: { files: [ { name, path, snippet, fields } ] }
// ============================================================================
app.get("/docs/search", (req, res) => {
  try {
    const q = String(req.query.q || "");
    const result = fileStore.search(q);
    pushActivity({
      engine: "vault",
      action: "docs_searched",
      sources: result.files.map((f) => f.name),
      details: `Searched Safe Folder for "${q}" -> ${result.files.length} match(es)`
    });
    res.json(result);
  } catch (err) {
    console.error("[server] /docs/search error:", err);
    res.status(500).json({ files: [], error: err.message });
  }
});

// ============================================================================
// LOCKED API CONTRACT #3: POST /intent-urls
// Input:  { goal: "compare MacBook Air M3" }
// Output: { sites: [ { label, url } ] }
// ============================================================================
app.post("/intent-urls", async (req, res) => {
  try {
    const goal = String(req.body?.goal || "").trim();
    if (!goal) {
      return res.status(400).json({ sites: [], error: "Missing goal" });
    }
    const result = await resolveIntentUrls(goal);
    pushActivity({
      engine: isMockMode() ? "mock-ai" : "gemini",
      action: "intent_urls_resolved",
      sources: result.sites.map((s) => s.label),
      details: `Goal "${goal}" -> ${result.sites.length} site(s)`
    });
    res.json(result);
  } catch (err) {
    console.error("[server] /intent-urls error:", err);
    res.status(500).json({ sites: [], error: err.message });
  }
});

// ============================================================================
// HELPER / OPT-IN / DIAGNOSTIC ENDPOINTS
// ============================================================================
app.get("/", (req, res) => {
  res.json({
    service: "MirrorCanvas Local Helper",
    status: "running",
    port: PORT,
    aiMode: isMockMode() ? "mock" : "gemini",
    safeFolder: fileStore.safeFolder,
    indexedFilesCount: fileStore.filesMap.size,
    factsCount: fileStore.getAllFacts().length,
    endpoints: {
      health: "GET /health",
      facts: "GET /docs/facts",
      search: "GET /docs/search?q=marksheet",
      analyze: "POST /analyze",
      intentUrls: "POST /intent-urls",
      pickFile: "POST /docs/pick",
      activityLog: "GET /activity-log"
    }
  });
});

app.get("/health", (req, res) => {
  res.json({
    ok: true,
    port: PORT,
    aiMode: isMockMode() ? "mock" : "gemini",
    keysConfigured: getConfiguredKeys().length,
    safeFolder: fileStore.safeFolder,
    indexedFilesCount: fileStore.filesMap.size,
    factsCount: fileStore.getAllFacts().length
  });
});

app.get("/docs/facts", (req, res) => {
  res.json({
    safeFolder: fileStore.safeFolder,
    facts: fileStore.getAllFacts(),
    files: fileStore.getAllFilesSummary()
  });
});

app.post("/docs/pick", async (req, res) => {
  try {
    const filePath = String(req.body?.path || "").trim();
    if (!filePath) {
      return res.status(400).json({ ok: false, error: "Missing file path" });
    }
    const record = await fileStore.pickFile(filePath);
    pushActivity({
      engine: "vault",
      action: "file_picked",
      sources: [record.name],
      details: `Opted in file ${record.name} (${record.fields.length} facts extracted)`
    });
    res.json({
      ok: true,
      file: {
        name: record.name,
        path: record.path,
        snippet: record.snippet,
        fields: record.fields
      }
    });
  } catch (err) {
    res.status(400).json({ ok: false, error: err.message });
  }
});

app.post("/docs/rescan", async (req, res) => {
  await fileStore.scanDirectory(fileStore.safeFolder, "vault");
  res.json({
    ok: true,
    indexedFilesCount: fileStore.filesMap.size,
    factsCount: fileStore.getAllFacts().length
  });
});

app.get("/activity-log", (req, res) => {
  res.json({ entries: activityLog });
});

// ============================================================================
// TASK CONTEXT FEEDBACK & STATE (Hypothesis correction, approvals, dismissals)
// ============================================================================
app.post("/goal/converse", async (req, res) => {
  try {
    const { message = "", tiles = [], taskId = null, approvedDocsOnly = true } = req.body || {};
    const result = await handleGoalConversation({ message, tiles, taskId, approvedDocsOnly }, fileStore);
    if (!result.ok) {
      return res.status(400).json(result);
    }
    pushActivity({
      engine: `chat(${result.flow}:${result.mode})`,
      action: "goal_conversation",
      sources: (result.proposedSources || []).map((s) => s.label),
      details: `[${result.flow}/${result.mode}] "${String(message).slice(0, 80)}" -> ${result.proposedSources.length} proposed source(s)`
    });
    res.json(result);
  } catch (err) {
    console.error("[server] /goal/converse error:", err);
    res.status(500).json({ ok: false, error: err.message });
  }
});

app.get("/task/state", (req, res) => {
  res.json({
    tasks: taskContextStore.getAllStates().map((t) => taskContextStore.getPromptSummary(t))
  });
});

app.post("/task/feedback", (req, res) => {
  try {
    const { taskId, kind, text = "", actionTitle = "", actionKind = "" } = req.body || {};
    if (!taskId || !kind) {
      return res.status(400).json({ ok: false, error: "Missing taskId or kind" });
    }
    const updated = taskContextStore.applyUserFeedback({ taskId, kind, text, actionTitle, actionKind });
    if (!updated) {
      return res.status(404).json({ ok: false, error: `Unknown taskId: ${taskId}` });
    }
    pushActivity({
      engine: "task-context",
      action: `feedback_${kind}`,
      sources: updated.activeSourceIds || [],
      details:
        kind === "correct_goal"
          ? `User corrected task hypothesis -> "${updated.userCorrectedGoal}"`
          : kind === "reject_hypothesis"
          ? `User rejected inferred hypothesis for ${taskId}`
          : `${kind}: ${actionTitle || updated.hypothesis}`
    });
    res.json({ ok: true, taskContext: taskContextStore.getPromptSummary(updated) });
  } catch (err) {
    res.status(500).json({ ok: false, error: err.message });
  }
});

// Serve raw Safe-Folder file bytes
app.get("/docs/raw", (req, res) => {
  const name = String(req.query.name || "").trim();
  const reqPath = String(req.query.path || "").trim();
  let matched = null;
  for (const record of fileStore.filesMap.values()) {
    if ((name && record.name === name) || (reqPath && record.path === reqPath)) {
      matched = record;
      break;
    }
  }
  if (!matched) return res.status(404).send("Document not found in Safe Vault.");
  return res.sendFile(matched.path);
});

const pdfPagesCache = new Map();

async function getPdfPages(filePath) {
  if (pdfPagesCache.has(filePath)) return pdfPagesCache.get(filePath);
  const pages = [];
  try {
    const buf = fs.readFileSync(filePath);
    await pdfParse(buf, {
      pagerender: async (pageData) => {
        const tc = await pageData.getTextContent();
        const text = tc.items.map((it) => it.str).join(" ").replace(/\s+/g, " ").trim();
        pages.push(text);
        return text;
      }
    });
  } catch (_) {}
  if (pages.length > 0) pdfPagesCache.set(filePath, pages);
  return pages;
}

// Serve a clean HTML viewer page so PDFs, images & text render reliably inside CDP tiles and stay page-aware for Gemini
app.get("/docs/view", async (req, res) => {
  const name = String(req.query.name || "").trim();
  const reqPath = String(req.query.path || "").trim();
  let matched = null;
  for (const record of fileStore.filesMap.values()) {
    if ((name && record.name === name) || (reqPath && record.path === reqPath)) {
      matched = record;
      break;
    }
  }
  if (!matched) {
    return res.status(404).send("Document not found in Safe Vault.");
  }
  pushActivity({
    engine: "vault",
    action: "doc_viewed_on_board",
    sources: [matched.name],
    details: `Opened ${matched.name} directly on MirrorCanvas board`
  });

  const esc = (s) =>
    String(s || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  const ext = path.extname(matched.name).toLowerCase();
  const rawUrl = `/docs/raw?name=${encodeURIComponent(matched.name)}`;
  const isImg = [".png", ".jpg", ".jpeg", ".webp", ".gif"].includes(ext);
  const isPdf = ext === ".pdf";
  const pages = isPdf ? await getPdfPages(matched.path) : [matched.text || matched.snippet || ""];
  const safePagesJson = JSON.stringify(pages.length ? pages : [matched.text || ""]).replace(/<\//g, "<\\/");

  const factsHtml = (matched.fields || [])
    .map((f) => `<span class="pill"><b>${esc(f.key)}:</b> ${esc(f.value)}</span>`)
    .join("");

  return res.type("html").send(`<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><title>${esc(matched.name)} — MirrorCanvas Vault</title>
<style>
  body{margin:0;background:#0f172a;color:#e2e8f0;font-family:system-ui,sans-serif;display:flex;flex-direction:column;height:100vh}
  header{padding:10px 14px;background:#1e293b;border-bottom:1px solid #334155;display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap}
  header h1{margin:0;font-size:14px}
  .pager{display:flex;align-items:center;gap:6px}
  .pager button{background:#334155;color:#fff;border:1px solid #475569;border-radius:6px;padding:4px 9px;cursor:pointer;font-size:12px}
  .pager button:hover{background:#475569}
  .pager input{width:44px;text-align:center;background:#0f172a;color:#fff;border:1px solid #475569;border-radius:6px;padding:3px;font-size:12px}
  .badge{font-size:11px;padding:3px 8px;border-radius:999px;background:#0ea5e933;color:#38bdf8;border:1px solid #38bdf855}
  .facts{padding:8px 14px;display:flex;flex-wrap:wrap;gap:6px;background:#111827;border-bottom:1px solid #1f2937}
  .pill{font-size:12px;padding:3px 8px;border-radius:8px;background:#1e293b;border:1px solid #334155}
  main{flex:1;overflow:auto;padding:12px;display:flex;flex-direction:column;gap:10px}
  img{max-width:100%;border-radius:10px;display:block;margin:0 auto;box-shadow:0 10px 30px #0008}
  iframe.pdf-frame{width:100%;height:70vh;border-radius:8px;border:1px solid #334155;background:#fff}
  pre{white-space:pre-wrap;word-break:break-word;font-family:inherit;line-height:1.5;font-size:12.5px;background:#1e293b;padding:12px;border-radius:10px;border:1px solid #334155;margin:0}
</style></head><body>
  <header>
    <h1>📄 ${esc(matched.name)}</h1>
    ${isPdf && pages.length > 1 ? `<div class="pager"><button id="prevBtn">◀ Prev</button><span style="font-size:12px">Page</span><input id="pageInput" type="number" min="1" max="${pages.length}" value="1" /><span style="font-size:12px">/ ${pages.length}</span><button id="nextBtn">Next ▶</button></div>` : ""}
    <span class="badge">Safe Vault · Page-Aware</span>
  </header>
  ${factsHtml ? `<div class="facts">${factsHtml}</div>` : ""}
  <main>
    ${isImg ? `<img src="${rawUrl}" alt="${esc(matched.name)}" />` : ""}
    ${isPdf ? `<iframe id="pdfFrame" class="pdf-frame" src="${rawUrl}#page=1"></iframe>` : ""}
    <pre id="pageTextBox"></pre>
  </main>
  <script>
    const DOC_NAME = ${JSON.stringify(matched.name)};
    const RAW_URL = ${JSON.stringify(rawUrl)};
    const PAGES = ${safePagesJson};
    let curPage = 1;
    const pdfFrame = document.getElementById("pdfFrame");
    const pageTextBox = document.getElementById("pageTextBox");
    const pageInput = document.getElementById("pageInput");

    function setPage(p) {
      curPage = Math.max(1, Math.min(PAGES.length, Number(p) || 1));
      if (pageInput) pageInput.value = curPage;
      if (pdfFrame) pdfFrame.src = RAW_URL + "#page=" + curPage;
      const txt = PAGES[curPage - 1] || "";
      if (pageTextBox) pageTextBox.textContent = "Page " + curPage + " text:\\n" + txt;
      try {
        window.parent.postMessage({ type: "VAULT_DOC_PAGE", name: DOC_NAME, page: curPage, totalPages: PAGES.length, text: txt }, "*");
      } catch (_) {}
    }

    const prevBtn = document.getElementById("prevBtn");
    const nextBtn = document.getElementById("nextBtn");
    if (prevBtn) prevBtn.onclick = () => setPage(curPage - 1);
    if (nextBtn) nextBtn.onclick = () => setPage(curPage + 1);
    if (pageInput) pageInput.onchange = () => setPage(pageInput.value);
    setPage(1);
  </script>
</body></html>`);
});

// ============================================================================
// REAL-TIME APPLICATION OBSERVABILITY DASHBOARD & TELEMETRY ENDPOINTS
// ============================================================================
app.get("/observability", (_req, res) => {
  res.sendFile(path.join(__dirname, "observability.html"));
});

app.get("/telemetry/metrics", (_req, res) => {
  res.json(telemetry.getMetricsSnapshot());
});

app.get("/telemetry/stream", (req, res) => {
  res.setHeader("Content-Type", "text/event-stream");
  res.setHeader("Cache-Control", "no-cache");
  res.setHeader("Connection", "keep-alive");
  res.flushHeaders?.();

  telemetry.addSseClient(res);
  req.on("close", () => {
    telemetry.removeSseClient(res);
  });
});

app.post("/telemetry/event", (req, res) => {
  const { action = "ui_action", detail = "", ok = true, durationMs = 0, status } = req.body || {};
  const clientId = String(req.headers["x-mc-client-id"] || req.body?.clientId || req.ip || "local-client").trim();
  const userAgent = String(req.headers["user-agent"] || "");
  const isError = ok === false || (Number(status) >= 400);
  const entry = telemetry.record({
    kind: "ui_action",
    route: `/${String(action).replace(/^\/+/, "")}`,
    method: "UI",
    status: Number(status) || (isError ? 500 : 200),
    durationMs: Number(durationMs) || 0,
    isError,
    clientId,
    userAgent,
    detail: String(detail || "").slice(0, 200)
  });
  res.json({ ok: true, id: entry.id });
});

app.post("/telemetry/heartbeat", (req, res) => {
  const clientId = String(req.headers["x-mc-client-id"] || req.body?.clientId || req.ip || "local-client").trim();
  const userAgent = String(req.headers["user-agent"] || "");
  telemetry.touchClient(clientId, { userAgent, action: "heartbeat" });
  res.json({ ok: true });
});

async function start() {
  await fileStore.init();
  const server = app.listen(PORT, "127.0.0.1", () => {
    console.log(`[server] MirrorCanvas Local Helper listening on http://localhost:${PORT}`);
    console.log(`[server] AI Mode: ${isMockMode() ? "USE_MOCK_AI=true (rules + mock)" : `Gemini 2.0 Flash (${getConfiguredKeys().length} key(s))`}`);
    console.log(`[server] Opt-In Safe Folder: ${fileStore.safeFolder}`);
  });

  server.on("error", (err) => {
    if (err.code === "EACCES") {
      console.error(
        `[server] Port ${PORT} is blocked by Windows (likely reserved by WinNAT/Hyper-V). ` +
        `Either run 'net stop winnat && net start winnat' in an Admin terminal, or set PORT=4335 in local-helper/.env.`
      );
    } else if (err.code === "EADDRINUSE") {
      console.error(`[server] Port ${PORT} is already in use. Is MirrorCanvas Local Helper already running?`);
    } else {
      console.error("[server] Listen error:", err);
    }
    process.exit(1);
  });
}

start().catch((err) => {
  console.error("[server] Fatal startup error:", err);
  process.exit(1);
});
