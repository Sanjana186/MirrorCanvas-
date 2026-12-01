const path = require("path");
require("dotenv").config({ path: path.join(__dirname, ".env") });

const express = require("express");
const cors = require("cors");
const { SafeFolderStore } = require("./files");
const {
  analyzeWorkspace,
  resolveIntentUrls,
  getConfiguredKeys,
  isMockMode
} = require("./gemini");

const PORT = parseInt(process.env.PORT || "4310", 10);
const SAFE_FOLDER_PATH = (process.env.SAFE_FOLDER_PATH || "").trim() || undefined;

const app = express();

// Allow Chrome extension origins & localhost UI
app.use(
  cors({
    origin: true,
    methods: ["GET", "POST", "OPTIONS"],
    allowedHeaders: ["Content-Type"]
  })
);
app.use(express.json({ limit: "2mb" }));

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
    const { goal = "", tiles = [], approvedDocsOnly = true } = req.body || {};
    const result = await analyzeWorkspace({ goal, tiles, approvedDocsOnly }, fileStore);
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

// Serve an indexed Safe-Folder / picked document (PDF, image, text) safely by name or path
app.get("/docs/view", (req, res) => {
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
  return res.sendFile(matched.path);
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
