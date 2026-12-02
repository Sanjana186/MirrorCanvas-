const HELPER_BASE_URL = "http://127.0.0.1:4310";
const MOBILE_VIEWPORT = { width: 412, height: 600 };
const DESKTOP_VIEWPORT = { width: 850, height: 620 };
const WIDE_VIEWPORT = { width: 1024, height: 650 };
const MAX_TILES = 10;
const CHECKOUT_PATTERN =
  /(\/checkout|\/cart|\/bag|\/pay|\/payment|\/billing|\/order-review|\/gp\/buy|\/viewcart|razorpay|stripe\.com|paytm|phonepe|cashfree|billdesk)/i;

const ICONS = {
  archive: `<svg class="lucide-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="3" width="20" height="5" rx="1"/><path d="M4 8v11a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8"/><path d="M10 12h4"/></svg>`,
  externalLink: `<svg class="lucide-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><polyline points="15 3 21 3 21 9"/><line x1="10" y1="14" x2="21" y2="3"/></svg>`,
  x: `<svg class="lucide-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>`,
  smartphone: `<svg class="lucide-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="2" width="14" height="20" rx="2" ry="2"/><line x1="12" y1="18" x2="12.01" y2="18"/></svg>`,
  monitor: `<svg class="lucide-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="3" width="20" height="14" rx="2" ry="2"/><line x1="8" y1="21" x2="16" y2="21"/><line x1="12" y1="17" x2="12" y2="21"/></svg>`,
  cornerUpLeft: `<svg class="lucide-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="9 14 4 9 9 4"/><path d="M20 20v-7a4 4 0 0 0-4-4H4"/></svg>`,
  zap: `<svg class="lucide-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/></svg>`,
  sparkles: `<svg class="lucide-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l1.9 5.8a2 2 0 0 0 1.3 1.3L21 12l-5.8 1.9a2 2 0 0 0-1.3 1.3L12 21l-1.9-5.8a2 2 0 0 0-1.3-1.3L3 12l5.8-1.9a2 2 0 0 0 1.3-1.3z"/></svg>`,
  lock: `<svg class="lucide-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="11" width="18" height="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>`,
  fileText: `<svg class="lucide-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/></svg>`,
  alertTriangle: `<svg class="lucide-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>`,
  shoppingBag: `<svg class="lucide-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z"/><line x1="3" y1="6" x2="21" y2="6"/><path d="M16 10a4 4 0 0 1-8 0"/></svg>`,
  check: `<svg class="lucide-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>`,
  volumeOn: `<svg class="lucide-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/><path d="M19.07 4.93a10 10 0 0 1 0 14.14"/></svg>`,
  volumeOff: `<svg class="lucide-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><line x1="23" y1="9" x2="17" y2="15"/><line x1="17" y1="9" x2="23" y2="15"/></svg>`
};

function setHudBadge(color, text) {
  if (!hudBadge) return;
  hudBadge.className = `hud-badge ${color}`;
  hudBadge.innerHTML = `<span class="badge-dot"></span><span>${escapeHtml(text)}</span>`;
}

function createPreviewPortBridge() {
  // Localhost UI preview shim when opened outside chrome-extension://
  const listeners = new Set();
  let mockVoiceEnabled = true;
  const emit = (payload) => {
    for (const fn of listeners) {
      try {
        fn(payload);
      } catch (_) {}
    }
  };

  function paintPreviewCanvas(tileId, url, width, height, mode) {
    const card = document.getElementById(`tile-${tileId}`);
    const canvas = card?.querySelector("canvas");
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    const w = width || canvas.width;
    const h = height || canvas.height;
    ctx.clearRect(0, 0, w, h);

    const grad = ctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, "#f8fafc");
    grad.addColorStop(1, "#e2e8f0");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    ctx.fillStyle = "#e2e8f0";
    ctx.fillRect(0, 0, w, 40);
    ctx.fillStyle = "#334155";
    ctx.font = "600 13px sans-serif";
    ctx.fillText(`Preview (${mode}) — ${url}`, 14, 25);

    ctx.fillStyle = "#ffffff";
    ctx.fillRect(18, 58, Math.max(120, w - 36), 110);
    ctx.strokeStyle = "#cbd5e1";
    ctx.strokeRect(18, 58, Math.max(120, w - 36), 110);

    ctx.fillStyle = "#1e293b";
    ctx.font = "700 16px sans-serif";
    ctx.fillText("Live CDP Stream Preview", 34, 92);
    ctx.fillStyle = "#475569";
    ctx.font = "13px sans-serif";
    ctx.fillText("Load this folder as an unpacked Chrome extension for live web tele-operation.", 34, 120);
    ctx.fillText(`Viewport: ${w} x ${h}px`, 34, 144);
  }

  function emitMockSnapshots() {
    const snapshots = Array.from(tiles.values()).map((t) => ({
      tileId: t.id,
      url: t.url || "",
      title: t.getDomain(t.url || ""),
      text: "",
      inputs: [
        { id: "mc-in-0", tag: "input", type: "text", name: "name", label: "Full Name", value: "" },
        { id: "mc-in-1", tag: "input", type: "email", name: "email", label: "Email Address", value: "" },
        { id: "mc-in-2", tag: "input", type: "tel", name: "phone", label: "Phone Number", value: "" }
      ],
      actions: []
    }));
    if (snapshots.length > 0) {
      emit({ type: "TILES_SNAPSHOT", tiles: snapshots });
    }
  }

  return {
    onMessage: {
      addListener(fn) {
        listeners.add(fn);
      }
    },
    postMessage(msg) {
      if (msg.type === "SPAWN_TILE") {
        const w = msg.mode === "desktop" ? DESKTOP_VIEWPORT.width : MOBILE_VIEWPORT.width;
        const h = msg.mode === "desktop" ? DESKTOP_VIEWPORT.height : MOBILE_VIEWPORT.height;
        setTimeout(() => {
          emit({ type: "TILE_READY", tileId: msg.tileId, tabId: Date.now(), url: msg.url, mode: msg.mode });
          paintPreviewCanvas(msg.tileId, msg.url, w, h, msg.mode);
          if (CHECKOUT_PATTERN.test(msg.url || "")) {
            emit({ type: "PAYMENT_DETECTED", tileId: msg.tileId, url: msg.url });
          }
          setTimeout(emitMockSnapshots, 180);
        }, 80);
      } else if (msg.type === "SPAWN_BATCH" && Array.isArray(msg.sites)) {
        msg.sites.slice(0, 4).forEach((site, idx) => {
          const tId = site.tileId || "tile_" + Math.random().toString(36).substring(2, 9);
          const mode = site.mode || "desktop";
          const w = mode === "desktop" ? DESKTOP_VIEWPORT.width : MOBILE_VIEWPORT.width;
          const h = mode === "desktop" ? DESKTOP_VIEWPORT.height : MOBILE_VIEWPORT.height;
          setTimeout(() => {
            emit({ type: "TILE_READY", tileId: tId, tabId: Date.now() + idx, url: site.url, mode });
            paintPreviewCanvas(tId, site.url, w, h, mode);
            if (idx === msg.sites.slice(0, 4).length - 1) {
              setTimeout(emitMockSnapshots, 180);
            }
          }, 80 * (idx + 1));
        });
      } else if (msg.type === "SET_VIEWPORT") {
        setTimeout(() => {
          emit({ type: "VIEWPORT_UPDATED", tileId: msg.tileId });
          const tile = tiles.get(msg.tileId);
          paintPreviewCanvas(msg.tileId, tile?.url || "", msg.width, msg.height, msg.mode);
        }, 80);
      } else if (msg.type === "EXTRACT_ALL_TILES") {
        setTimeout(emitMockSnapshots, 80);
      } else if (msg.type === "APPLY_FILL") {
        const results = (Array.isArray(msg.fields) ? msg.fields : []).map((f) => ({ id: f.id, ok: true }));
        setTimeout(() => {
          emit({ type: "FILL_RESULT", tileId: msg.tileId, results });
        }, 80);
      } else if (msg.type === "ASSISTED_ACTION") {
        setTimeout(() => {
          emit({ type: "ASSISTED_ACTION_RESULT", tileId: msg.tileId, ok: true });
        }, 80);
      } else if (msg.type === "UPLOAD_FILE") {
        setTimeout(() => {
          emit({ type: "UPLOAD_RESULT", tileId: msg.tileId, ok: true });
        }, 80);
      } else if (msg.type === "TOGGLE_VOICE") {
        mockVoiceEnabled = typeof msg.enabled === "boolean" ? msg.enabled : !mockVoiceEnabled;
        setTimeout(() => {
          emit({ type: "VOICE_STATE", enabled: mockVoiceEnabled });
        }, 30);
      } else if (msg.type === "SPEAK") {
        setTimeout(() => {
          emit({
            type: "SPEAK_RESULT",
            ok: false,
            reason: mockVoiceEnabled ? "preview_fallback" : "muted"
          });
        }, 30);
      }
    }
  };
}

function createResilientCdpPort() {
  if (!(typeof chrome !== "undefined" && chrome.runtime && typeof chrome.runtime.connect === "function")) {
    return createPreviewPortBridge();
  }

  const messageListeners = new Set();
  let rawPort = null;
  let keepaliveTimer = null;

  function attachPort() {
    if (!chrome.runtime || !chrome.runtime.id) {
      if (typeof setHudBadge === "function") setHudBadge("red", "RELOAD TAB");
      if (typeof hudMessage !== "undefined" && hudMessage) {
        hudMessage.textContent = "Extension was reloaded — press F5 to refresh this MirrorCanvas tab.";
      }
      return null;
    }
    try {
      rawPort = chrome.runtime.connect({ name: "cdp-stream" });
      rawPort.onMessage.addListener((m) => {
        for (const fn of messageListeners) {
          try {
            fn(m);
          } catch (_) {}
        }
      });
      rawPort.onDisconnect.addListener(() => {
        rawPort = null;
        // Auto-reconnect after MV3 5-minute port rotation if extension context is still valid
        if (chrome.runtime && chrome.runtime.id) {
          setTimeout(() => {
            if (!rawPort) attachPort();
          }, 250);
        } else {
          if (typeof setHudBadge === "function") setHudBadge("red", "RELOAD TAB");
          if (typeof hudMessage !== "undefined" && hudMessage) {
            hudMessage.textContent = "Extension was reloaded — press F5 to refresh this MirrorCanvas tab.";
          }
        }
      });
      return rawPort;
    } catch (_) {
      rawPort = null;
      return null;
    }
  }

  attachPort();

  // Keep Chrome MV3 service worker alive while MirrorCanvas tab is open
  keepaliveTimer = setInterval(() => {
    try {
      if (!rawPort && chrome.runtime && chrome.runtime.id) attachPort();
      if (rawPort) rawPort.postMessage({ type: "PING" });
    } catch (_) {
      rawPort = null;
      attachPort();
    }
  }, 20000);

  return {
    postMessage(msg) {
      if (!rawPort) attachPort();
      if (!rawPort) return;
      try {
        rawPort.postMessage(msg);
      } catch (_) {
        rawPort = null;
        attachPort();
        if (rawPort) {
          try {
            rawPort.postMessage(msg);
          } catch (_) {}
        }
      }
    },
    onMessage: {
      addListener(fn) {
        messageListeners.add(fn);
      },
      removeListener(fn) {
        messageListeners.delete(fn);
      }
    }
  };
}

const port = createResilientCdpPort();

const viewportStage = document.getElementById("viewportStage");
const tilesContainer = document.getElementById("tilesContainer");
const omniContainer = document.getElementById("omni");
const urlInput = document.getElementById("urlInput");
const spawnBtn = document.getElementById("spawnBtn");
const omniSuggestions = document.getElementById("omniSuggestions");
const omniSuggestionsLabel = document.getElementById("omniSuggestionsLabel");
const omniPills = document.getElementById("omniPills");
const openAllBtn = document.getElementById("openAllBtn");
const omniCloseBtn = document.getElementById("omniCloseBtn");
const activeCount = document.getElementById("activeCount");
const presetTech = document.getElementById("presetTech");
const presetWiki = document.getElementById("presetWiki");
const presetClear = document.getElementById("presetClear");
const hudMessage = document.getElementById("hudMessage");
const hudBadge = document.getElementById("hudBadge");
const tileRail = document.getElementById("tileRail");
const copilotDock = document.getElementById("copilotDock");
const copilotBanners = document.getElementById("copilotBanners");
const checkoutFlashBtn = document.getElementById("checkoutFlashBtn");
const sideShelf = document.getElementById("sideShelf");
const shelfItems = document.getElementById("shelfItems");
const shelfCount = document.getElementById("shelfCount");
const toggleShelfBtn = document.getElementById("toggleShelfBtn");
const collapseShelfBtn = document.getElementById("collapseShelfBtn");
const shelfToggleCount = document.getElementById("shelfToggleCount");
const globalMobileBtn = document.getElementById("globalMobileBtn");
const globalDesktopBtn = document.getElementById("globalDesktopBtn");
const openFileSearchBtn = document.getElementById("openFileSearchBtn");
const attachedFileChip = document.getElementById("attachedFileChip");
const fileSearchModal = document.getElementById("fileSearchModal");
const fileSearchSubtitle = document.getElementById("fileSearchSubtitle");
const closeFileSearchBtn = document.getElementById("closeFileSearchBtn");
const fileSearchInput = document.getElementById("fileSearchInput");
const deviceFileInput = document.getElementById("deviceFileInput");
const fileSearchResults = document.getElementById("fileSearchResults");
const voiceToggleBtn = document.getElementById("voiceToggleBtn");
const voiceToggleLabel = document.getElementById("voiceToggleLabel");
const activityDrawer = document.getElementById("activityDrawer");
const activityToggleBtn = document.getElementById("activityToggleBtn");
const collapseActivityBtn = document.getElementById("collapseActivityBtn");
const clearActivityBtn = document.getElementById("clearActivityBtn");
const activityFeed = document.getElementById("activityFeed");
const activityCount = document.getElementById("activityCount");
const activityEdgeCount = document.getElementById("activityEdgeCount");
const quickFillBtn = document.getElementById("quickFillBtn");
const quickFillCount = document.getElementById("quickFillCount");
const quickFillTray = document.getElementById("quickFillTray");
const quickFillTarget = document.getElementById("quickFillTarget");
const quickFillPills = document.getElementById("quickFillPills");
const quickFillRefreshBtn = document.getElementById("quickFillRefreshBtn");
const quickFillCloseBtn = document.getElementById("quickFillCloseBtn");
const pinnedStampsDock = document.getElementById("pinnedStampsDock");
const pinnedStamps = new Map(); // stampId -> { id, kind, sourceTileId, crop, canvas, ctx, dotEl, metricValEl }
let quickFillFacts = [];

// Active Tiles, Parked Shelf & Cross-Tab Copilot State
const tiles = new Map(); // tileId -> TileInstance
const parkedTiles = new Map(); // tileId -> { id, url, mode, title }
const tileContexts = new Map(); // tileId -> { url, title, text, inputs, actions }
const paymentDetectedTiles = new Map(); // tileId -> paymentUrl
const dismissedBanners = new Set();
const approvedBanners = new Set();
const activityEntries = [];
let selectedLocalFile = null;
let pendingFileChooser = null; // { tileId, backendNodeId, mode } when FILE_CHOOSER_OPENED fires
let currentGoal = "";
let latestAnalysis = null;
let voiceEnabled = true;
let lastSpokenMessage = "";
let pendingSpeechText = "";
let activeSuggestions = [];
let activeCheckoutTileId = null;
let focusedTileId = null;
let currentDefaultMode = "desktop";

function speakWithWebSpeechFallback(text) {
  if (!voiceEnabled || !text || typeof window === "undefined" || !("speechSynthesis" in window)) return;
  try {
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(String(text).slice(0, 220));
    utter.rate = 1.03;
    utter.pitch = 1.0;
    window.speechSynthesis.speak(utter);
  } catch (_) {}
}

function renderVoiceToggleState() {
  if (!voiceToggleBtn) return;
  voiceToggleBtn.classList.toggle("active", voiceEnabled);
  voiceToggleBtn.classList.toggle("muted", !voiceEnabled);
  voiceToggleBtn.setAttribute("aria-pressed", String(voiceEnabled));
  voiceToggleBtn.innerHTML = `${voiceEnabled ? ICONS.volumeOn : ICONS.volumeOff}<span id="voiceToggleLabel">${
    voiceEnabled ? "Voice" : "Muted"
  }</span>`;
}

if (voiceToggleBtn) {
  voiceToggleBtn.onclick = () => {
    port.postMessage({ type: "TOGGLE_VOICE" });
  };
}

// Global View Mode Toggle (Default Spawn Mode)
if (globalMobileBtn && globalDesktopBtn) {
  globalMobileBtn.onclick = () => {
    currentDefaultMode = "mobile";
    globalMobileBtn.classList.add("active");
    globalDesktopBtn.classList.remove("active");
  };
  globalDesktopBtn.onclick = () => {
    currentDefaultMode = "desktop";
    globalDesktopBtn.classList.add("active");
    globalMobileBtn.classList.remove("active");
  };
}

class TileInstance {
  constructor(tileId, initialUrl, initialMode = currentDefaultMode) {
    this.id = tileId;
    this.url = initialUrl;
    this.isLocalDoc = initialUrl.startsWith(`${HELPER_BASE_URL}/docs/view`);
    this.mode = initialMode;
    this.tabId = null;
    this.width = initialMode === "desktop" ? DESKTOP_VIEWPORT.width : MOBILE_VIEWPORT.width;
    this.height = initialMode === "desktop" ? DESKTOP_VIEWPORT.height : MOBILE_VIEWPORT.height;
    this.manualResized = false;
    this.hasInitialSize = false;

    // DOM Elements
    this.card = document.createElement("div");
    this.card.className = "tile-card" + (this.mode === "desktop" ? " desktop-mode" : "");
    this.card.id = `tile-${tileId}`;

    const domain = this.getDomain(initialUrl);

    this.card.innerHTML = `
      <div class="tile-header">
        <div class="tile-header-top">
          <div class="tile-title-group">
            <span class="tile-index">#1</span>
            <span class="status-dot"></span>
            <span class="tile-title" title="${initialUrl}">${domain}</span>
          </div>
          <div class="tile-top-actions">
            <button class="tile-btn pin-btn" title="Cut & Stamp: Drag to pin a live cropped widget or pin a key metric card"><span>📌 Pin</span></button>
            <button class="tile-btn park-btn" title="Park to Side Shelf (Put on hold)">${ICONS.archive}<span>Park</span></button>
            <button class="tile-btn jump-btn" title="Bring native Chrome tab to front">${ICONS.externalLink}<span>Jump</span></button>
            <button class="tile-btn close-btn" title="Close tile" aria-label="Close tile">${ICONS.x}</button>
          </div>
        </div>
        <div class="tile-toolbar">
          <div class="toolbar-left">
            <span class="toolbar-label">VIEW:</span>
            <div class="view-switch-group">
              <button class="view-switch-btn btn-phone ${this.mode === 'mobile' ? 'active' : ''}" title="Switch to Mobile Phone view">${ICONS.smartphone}<span>Phone</span></button>
              <button class="view-switch-btn btn-desktop ${this.mode === 'desktop' ? 'active' : ''}" title="Switch to Desktop view">${ICONS.monitor}<span>Desktop</span></button>
            </div>
          </div>
          <div class="toolbar-right">
            <span class="toolbar-label">SIZE:</span>
            <div class="size-presets">
              <button class="size-chip btn-mobile-size" title="Resize to Phone (412x600)">412</button>
              <button class="size-chip btn-desktop-size" title="Resize to Desktop (850x620)">850</button>
              <button class="size-chip btn-wide-size" title="Resize to Wide (1024x650)">1024</button>
            </div>
          </div>
        </div>
        <div class="tile-drag-strip" title="Drag any snippet chip onto another tile to paste"></div>
      </div>
      <div class="canvas-container">
        ${this.isLocalDoc ? `<iframe src="${initialUrl}" style="width:100%;height:100%;border:0;background:#0f172a;display:block;position:relative;z-index:2;"></iframe>` : ""}
        <canvas width="${this.width}" height="${this.height}" tabindex="0" style="${this.isLocalDoc ? "display:none;" : ""}"></canvas>
        <div class="loader-overlay" style="${this.isLocalDoc ? "display:none;" : ""}">
          <div class="spinner"></div>
          <p>Connecting CDP stream...</p>
        </div>
        <div class="tile-crop-overlay hidden">
          <div class="tile-crop-toolbar">
            <span class="tile-crop-prompt">✂️ Drag across region to cut &amp; pin static stamp</span>
            <div class="tile-crop-actions">
              <button type="button" class="tile-crop-metric-btn">📌 Pin Key Metric</button>
              <button type="button" class="tile-crop-cancel-btn">Cancel</button>
            </div>
          </div>
          <div class="tile-crop-box hidden"></div>
        </div>
        <div class="tile-drop-overlay hidden"><span class="tile-drop-hint">📥 Drop on input box to Paste • Hold Shift for Paste + Enter ↵</span></div>
        <div class="tile-nudge-slot hidden" role="status" aria-live="polite"></div>
        <div class="resize-handle" title="Click & drag corner to resize freely"></div>
      </div>
    `;

    this.header = this.card.querySelector(".tile-header");
    this.dragStrip = this.card.querySelector(".tile-drag-strip");
    this.canvasContainer = this.card.querySelector(".canvas-container");
    this.canvas = this.card.querySelector("canvas");
    this.ctx = this.canvas.getContext("2d", { alpha: false, desynchronized: true }) || this.canvas.getContext("2d");
    this.loader = this.card.querySelector(".loader-overlay");
    this.cropOverlay = this.card.querySelector(".tile-crop-overlay");
    this.cropBox = this.card.querySelector(".tile-crop-box");
    this.cropMetricBtn = this.card.querySelector(".tile-crop-metric-btn");
    this.cropCancelBtn = this.card.querySelector(".tile-crop-cancel-btn");
    this.dropOverlay = this.card.querySelector(".tile-drop-overlay");
    this.dropHint = this.card.querySelector(".tile-drop-hint");
    this.nudgeSlot = this.card.querySelector(".tile-nudge-slot");
    this.btnPhone = this.card.querySelector(".btn-phone");
    this.btnDesktop = this.card.querySelector(".btn-desktop");
    this.pinBtn = this.card.querySelector(".pin-btn");
    this.parkBtn = this.card.querySelector(".park-btn");
    this.jumpBtn = this.card.querySelector(".jump-btn");
    this.closeBtn = this.card.querySelector(".close-btn");
    this.titleEl = this.card.querySelector(".tile-title");
    this.indexEl = this.card.querySelector(".tile-index");
    this.resizeHandle = this.card.querySelector(".resize-handle");

    this.btnMobileSize = this.card.querySelector(".btn-mobile-size");
    this.btnDesktopSize = this.card.querySelector(".btn-desktop-size");
    this.btnWideSize = this.card.querySelector(".btn-wide-size");

    this.img = new Image();

    // Event Listeners
    this.bindEvents();
    this.initHeaderDrag();
    this.initCornerResize();
    this.initCropTool();
    this.initDropTarget();
    this.updateDragChips();
  }

  getDomain(urlStr) {
    try {
      const u = new URL(/^https?:\/\//i.test(urlStr) ? urlStr : "https://" + urlStr);
      return u.hostname;
    } catch (_) {
      return urlStr;
    }
  }

  drawCurrentImage() {
    if (!this.img || !this.img.complete || !this.img.naturalWidth || !this.img.naturalHeight) return;
    const nw = this.img.naturalWidth;
    const nh = this.img.naturalHeight;
    const bw = this.canvas.width;
    const bh = this.canvas.height;
    const exactMatch = Math.abs(nw - bw) <= 2 && Math.abs(nh - bh) <= 2;
    this.ctx.imageSmoothingEnabled = !exactMatch;
    if (!exactMatch) this.ctx.imageSmoothingQuality = "medium";
    // Opaque JPEG covers full canvas — skip redundant clearRect!
    const targetAspect = bw / Math.max(1, bh);
    const frameAspect = nw / Math.max(1, nh);
    if (Math.abs(frameAspect - targetAspect) > 0.08) {
      if (frameAspect > targetAspect) {
        const sourceW = Math.round(nh * targetAspect);
        this.ctx.drawImage(this.img, 0, 0, sourceW, nh, 0, 0, bw, bh);
      } else {
        const sourceH = Math.round(nw / targetAspect);
        this.ctx.drawImage(this.img, 0, 0, nw, sourceH, 0, 0, bw, bh);
      }
    } else {
      this.ctx.drawImage(this.img, 0, 0, bw, bh);
    }
  }

  setSize(w, h, mode, { showLoader = true, manual = true, explicitModeSwitch = false } = {}) {
    const targetMode = mode || this.mode || (w > 550 ? "desktop" : "mobile");
    const headerH = this.header ? this.header.offsetHeight || 42 : 42;
    this.dpr = 1;

    // Avoid wiping <canvas> bitmap or firing redundant SET_VIEWPORT on minor UI banner/tray height shifts
    if (
      this.hasInitialSize &&
      !manual &&
      !explicitModeSwitch &&
      this.mode === targetMode &&
      Math.abs(this.width - w) <= 4 &&
      Math.abs(this.height - h) <= 12
    ) {
      this.card.style.height = `${this.height + headerH}px`;
      return;
    }

    this.hasInitialSize = true;
    this.mode = targetMode;
    this.width = w;
    this.height = h;
    if (manual) {
      this.manualResized = true;
    }

    this.card.style.width = `${w}px`;
    this.card.style.height = `${h + headerH}px`;

    if (targetMode === "desktop") {
      this.card.classList.add("desktop-mode");
      if (this.btnDesktop) this.btnDesktop.classList.add("active");
      if (this.btnPhone) this.btnPhone.classList.remove("active");
    } else {
      this.card.classList.remove("desktop-mode");
      if (this.btnPhone) this.btnPhone.classList.add("active");
      if (this.btnDesktop) this.btnDesktop.classList.remove("active");
    }

    // Virtual full-desktop viewport (>= 1280px wide, exact same aspect ratio) so multi-column apps
    // like Notion, MakeMyTrip, and Booking.com NEVER squish into broken single-letter columns!
    const vw = targetMode === "desktop" ? Math.max(1280, Math.round(w)) : Math.round(w);
    const vh = targetMode === "desktop" ? Math.max(720, Math.round(h * (vw / Math.max(1, w)))) : Math.round(h);
    this.virtualWidth = vw;
    this.virtualHeight = vh;

    // Backing store matches card at 1.25x in desktop mode so 1280px downscales crisply
    const backingScale = targetMode === "desktop" ? 1.25 : 1;
    const backingW = Math.round(w * backingScale);
    const backingH = Math.round(h * backingScale);
    this.canvas.style.width = `${w}px`;
    this.canvas.style.height = `${h}px`;
    if (this.canvas.width !== backingW || this.canvas.height !== backingH) {
      this.canvas.width = backingW;
      this.canvas.height = backingH;
      this.drawCurrentImage();
    }

    if (this.isLocalDoc) return;

    if (showLoader) {
      this.loader.style.display = "flex";
      this.loader.querySelector("p").textContent = `Switching to ${targetMode} view & updating...`;
    }

    port.postMessage({
      type: "SET_VIEWPORT",
      tileId: this.id,
      width: vw,
      height: vh,
      streamWidth: backingW,
      streamHeight: backingH,
      dpr: 1,
      mode: targetMode,
      explicitModeSwitch: Boolean(explicitModeSwitch)
    });
  }

  toggleMode() {
    if (this.mode === "desktop") {
      this.setSize(MOBILE_VIEWPORT.width, MOBILE_VIEWPORT.height, "mobile", { explicitModeSwitch: true });
    } else {
      this.setSize(DESKTOP_VIEWPORT.width, DESKTOP_VIEWPORT.height, "desktop", { explicitModeSwitch: true });
    }
  }

  bindEvents() {
    // Focus on click
    this.card.addEventListener("pointerdown", () => {
      setFocusedTile(this.id);
    });

    // View Switch Buttons (explicit user mode switches)
    this.btnPhone.onclick = (e) => {
      e.stopPropagation();
      if (this.mode !== "mobile") {
        this.setSize(MOBILE_VIEWPORT.width, MOBILE_VIEWPORT.height, "mobile", { explicitModeSwitch: true });
      }
    };
    this.btnDesktop.onclick = (e) => {
      e.stopPropagation();
      if (this.mode !== "desktop") {
        this.setSize(DESKTOP_VIEWPORT.width, DESKTOP_VIEWPORT.height, "desktop", { explicitModeSwitch: true });
      }
    };

    // Quick Size Presets
    this.btnMobileSize.onclick = (e) => {
      e.stopPropagation();
      this.setSize(MOBILE_VIEWPORT.width, MOBILE_VIEWPORT.height, "mobile", { explicitModeSwitch: this.mode !== "mobile" });
    };
    this.btnDesktopSize.onclick = (e) => {
      e.stopPropagation();
      this.setSize(DESKTOP_VIEWPORT.width, DESKTOP_VIEWPORT.height, "desktop", { explicitModeSwitch: this.mode !== "desktop" });
    };
    this.btnWideSize.onclick = (e) => {
      e.stopPropagation();
      this.setSize(WIDE_VIEWPORT.width, WIDE_VIEWPORT.height, "desktop", { explicitModeSwitch: this.mode !== "desktop" });
    };

    // Cut & Stamp (Pin live cropped region or key metric widget)
    if (this.pinBtn) {
      this.pinBtn.onclick = (e) => {
        e.stopPropagation();
        if (this.isLocalDoc || e.shiftKey) {
          createMetricStamp(this.id);
          return;
        }
        this.setCropMode(!this.isCropping);
      };
    }

    // Park to Shelf
    this.parkBtn.onclick = (e) => {
      e.stopPropagation();
      parkTile(this.id);
    };

    // Jump to native checkout
    this.jumpBtn.onclick = (e) => {
      e.stopPropagation();
      port.postMessage({ type: "FOCUS_TAB", tileId: this.id });
    };

    // Close tile
    this.closeBtn.onclick = (e) => {
      e.stopPropagation();
      destroyTile(this.id);
    };

    // 1:1 Pointer Lifecycle Relay (Hover, Click, Drag-Select, Dropdowns, Date Pickers — isolated per tile via setPointerCapture)
    let isPointerDown = false;
    let lastMoveSentAt = 0;

    const getPointerRatios = (e) => {
      const rect = this.canvas.getBoundingClientRect();
      return {
        ratioX: Math.max(0, Math.min(1, (e.clientX - rect.left) / Math.max(1, rect.width))),
        ratioY: Math.max(0, Math.min(1, (e.clientY - rect.top) / Math.max(1, rect.height)))
      };
    };

    const getModifiers = (e) =>
      (e.altKey ? 1 : 0) | (e.ctrlKey ? 2 : 0) | (e.metaKey ? 4 : 0) | (e.shiftKey ? 8 : 0);

    const buttonName = (b) => (b === 2 ? "right" : b === 1 ? "middle" : "left");

    this.canvas.addEventListener("contextmenu", (e) => e.preventDefault());

    this.canvas.addEventListener("pointerdown", (e) => {
      this.canvas.focus({ preventScroll: true });
      isPointerDown = true;
      try {
        this.canvas.setPointerCapture(e.pointerId);
      } catch (_) {}
      const { ratioX, ratioY } = getPointerRatios(e);

      if (this.mode === "desktop") {
        port.postMessage({
          type: "POINTER_EVENT",
          tileId: this.id,
          pointerType: "mousePressed",
          ratioX,
          ratioY,
          button: buttonName(e.button),
          buttons: e.buttons || 1,
          clickCount: Math.max(1, e.detail || 1),
          modifiers: getModifiers(e)
        });
      } else {
        port.postMessage({
          type: "TOUCH_EVENT",
          tileId: this.id,
          touchType: "touchStart",
          touchPoints: [{ ratioX, ratioY }]
        });
      }
    });

    this.canvas.addEventListener("pointermove", (e) => {
      // Never send hover IPC to unfocused tiles!
      if (!isPointerDown && focusedTileId !== this.id) return;
      const now = Date.now();
      const moveInterval = isPointerDown ? 36 : 140;
      if (now - lastMoveSentAt < moveInterval) return;
      lastMoveSentAt = now;
      const { ratioX, ratioY } = getPointerRatios(e);

      if (this.mode === "desktop") {
        port.postMessage({
          type: "POINTER_EVENT",
          tileId: this.id,
          pointerType: "mouseMoved",
          ratioX,
          ratioY,
          buttons: isPointerDown ? e.buttons || 1 : 0,
          modifiers: getModifiers(e)
        });
      } else if (isPointerDown) {
        port.postMessage({
          type: "TOUCH_EVENT",
          tileId: this.id,
          touchType: "touchMove",
          touchPoints: [{ ratioX, ratioY }]
        });
      }
    });

    const handlePointerEnd = (e) => {
      if (!isPointerDown) return;
      isPointerDown = false;
      try {
        if (this.canvas.hasPointerCapture(e.pointerId)) {
          this.canvas.releasePointerCapture(e.pointerId);
        }
      } catch (_) {}
      const { ratioX, ratioY } = getPointerRatios(e);

      if (this.mode === "desktop") {
        port.postMessage({
          type: "POINTER_EVENT",
          tileId: this.id,
          pointerType: "mouseReleased",
          ratioX,
          ratioY,
          button: buttonName(e.button),
          buttons: 0,
          clickCount: Math.max(1, e.detail || 1),
          modifiers: getModifiers(e)
        });
      } else {
        port.postMessage({
          type: "TOUCH_EVENT",
          tileId: this.id,
          touchType: "touchEnd",
          touchPoints: [{ ratioX, ratioY }]
        });
      }
    };

    this.canvas.addEventListener("pointerup", handlePointerEnd);
    this.canvas.addEventListener("pointercancel", handlePointerEnd);

    // Zero-latency Leading-Edge Wheel Scroll Relay (immediate first tick + 16ms 60Hz coalescing)
    let scrollTimer = null;
    let pendingDeltaX = 0;
    let pendingDeltaY = 0;
    let lastWheelRatioX = 0.5;
    let lastWheelRatioY = 0.5;
    let lastWheelSentAt = 0;

    const flushWheel = () => {
      if (pendingDeltaX === 0 && pendingDeltaY === 0) return;
      lastWheelSentAt = performance.now();
      port.postMessage({
        type: "SCROLL",
        tileId: this.id,
        ratioX: lastWheelRatioX,
        ratioY: lastWheelRatioY,
        deltaX: pendingDeltaX,
        deltaY: pendingDeltaY
      });
      pendingDeltaX = 0;
      pendingDeltaY = 0;
    };

    this.canvas.addEventListener(
      "wheel",
      (e) => {
        e.preventDefault();
        e.stopPropagation();
        if (focusedTileId !== this.id) {
          setFocusedTile(this.id);
        }
        const { ratioX, ratioY } = getPointerRatios(e);
        lastWheelRatioX = ratioX;
        lastWheelRatioY = ratioY;

        const scale = e.deltaMode === 1 ? 32 : e.deltaMode === 2 ? this.height : 1;
        pendingDeltaX += e.deltaX * scale;
        pendingDeltaY += e.deltaY * scale;

        const now = performance.now();
        if (!scrollTimer && now - lastWheelSentAt >= 16) {
          flushWheel();
        } else if (!scrollTimer) {
          scrollTimer = setTimeout(() => {
            scrollTimer = null;
            flushWheel();
          }, 16);
        }
      },
      { passive: false }
    );

    // Full Keyboard Relay with CDP Modifiers (supports Ctrl+A/Z/X, Delete, Tab, Shift+Arrow, Escape, etc.)
    this.canvas.addEventListener("keydown", (e) => {
      if (["Shift", "Control", "Alt", "Meta", "CapsLock"].includes(e.key)) return;
      const lowerKey = e.key.toLowerCase();
      // Let browser native paste/copy event fire for Ctrl+V (handled by 'paste' listener -> INSERT_TEXT)
      if ((e.ctrlKey || e.metaKey) && lowerKey === "v") return;

      const modifiers = getModifiers(e);
      const isControlShortcut = (e.ctrlKey || e.metaKey) && ["a", "z", "y", "x", "c"].includes(lowerKey);
      const isNavKey = [
        "Backspace", "Delete", "Tab", "Escape", "Enter", " ",
        "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Home", "End", "PageUp", "PageDown"
      ].includes(e.key);
      const isPrintable = e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey;

      if (isNavKey || isPrintable || isControlShortcut) {
        e.preventDefault();
      }

      port.postMessage({
        type: "KEY",
        tileId: this.id,
        key: e.key,
        code: e.code,
        modifiers,
        text: isPrintable ? e.key : undefined,
        keyCode: e.keyCode
      });
    });

    // Paste Relay
    this.canvas.addEventListener("paste", (e) => {
      const text = e.clipboardData?.getData("text");
      if (text) {
        e.preventDefault();
        port.postMessage({ type: "INSERT_TEXT", tileId: this.id, text });
      }
    });
  }

  // Non-Overlapping Header Drag-to-Reorder (keeps consistent spacing and never piles tiles on top of each other)
  initHeaderDrag() {
    let isDragging = false;
    let startX = 0;

    this.header.addEventListener("mousedown", (e) => {
      if (e.target.closest("button") || e.target.closest(".tile-drag-chip")) return;
      isDragging = true;
      startX = e.clientX;
      setFocusedTile(this.id);
      this.card.classList.add("reordering");

      const onMouseMove = (ev) => {
        if (!isDragging || !tilesContainer) return;
        const siblings = Array.from(tilesContainer.children).filter(
          (el) => el !== this.card && el.style.display !== "none"
        );
        for (const sib of siblings) {
          const rect = sib.getBoundingClientRect();
          const midX = rect.left + rect.width / 2;
          if (ev.clientX < midX && this.card.compareDocumentPosition(sib) & Node.DOCUMENT_POSITION_PRECEDING) {
            tilesContainer.insertBefore(this.card, sib);
            refreshTileIndices();
            renderTileRail();
            break;
          } else if (ev.clientX > midX && this.card.compareDocumentPosition(sib) & Node.DOCUMENT_POSITION_FOLLOWING) {
            tilesContainer.insertBefore(this.card, sib.nextSibling);
            refreshTileIndices();
            renderTileRail();
            break;
          }
        }
      };

      const onMouseUp = () => {
        isDragging = false;
        this.card.classList.remove("reordering");
        window.removeEventListener("mousemove", onMouseMove);
        window.removeEventListener("mouseup", onMouseUp);
      };

      window.addEventListener("mousemove", onMouseMove);
      window.addEventListener("mouseup", onMouseUp);
    });
  }

  // Freeform Corner Resizer (with sensible min/max bounds & preserved viewport sync)
  initCornerResize() {
    let isResizing = false;
    let startW = 0;
    let startH = 0;
    let startX = 0;
    let startY = 0;

    this.resizeHandle.addEventListener("mousedown", (e) => {
      e.stopPropagation();
      e.preventDefault();
      isResizing = true;
      setFocusedTile(this.id);

      startW = this.card.offsetWidth;
      startH = this.card.offsetHeight;
      startX = e.clientX;
      startY = e.clientY;

      const onMouseMove = (ev) => {
        if (!isResizing) return;
        const isDesktop = (this.mode || "desktop") === "desktop";
        const minW = isDesktop ? 760 : 390;
        const maxW = isDesktop ? 1280 : 460;
        const minH = isDesktop ? 480 : 540;
        const maxH = 920;
        const newW = Math.max(minW, Math.min(maxW, startW + (ev.clientX - startX)));
        const newH = Math.max(minH, Math.min(maxH, startH + (ev.clientY - startY)));
        this.card.style.width = `${newW}px`;
        this.card.style.height = `${newH}px`;
      };

      const onMouseUp = () => {
        if (!isResizing) return;
        isResizing = false;
        window.removeEventListener("mousemove", onMouseMove);
        window.removeEventListener("mouseup", onMouseUp);

        const headerH = this.header ? this.header.offsetHeight || 42 : 42;
        const isDesktop = (this.mode || "desktop") === "desktop";
        const minW = isDesktop ? 760 : 390;
        const maxW = isDesktop ? 1280 : 460;
        const minH = isDesktop ? 440 : 500;
        const curW = Math.max(minW, Math.min(maxW, this.card.offsetWidth));
        const curH = Math.max(minH, Math.min(900, this.card.offsetHeight - headerH));
        // Preserve current desktop/mobile mode on resize so user's form state is never reloaded
        this.setSize(curW, curH, this.mode || "desktop", { showLoader: false, manual: true, explicitModeSwitch: false });
      };

      window.addEventListener("mousemove", onMouseMove);
      window.addEventListener("mouseup", onMouseUp);
    });
  }

  setCropMode(enabled) {
    this.isCropping = Boolean(enabled);
    if (this.pinBtn) this.pinBtn.classList.toggle("active", this.isCropping);
    if (this.cropOverlay) this.cropOverlay.classList.toggle("hidden", !this.isCropping);
    if (this.cropBox) this.cropBox.classList.add("hidden");
  }

  initCropTool() {
    this.isCropping = false;
    if (!this.cropOverlay) return;

    if (this.cropMetricBtn) {
      this.cropMetricBtn.onclick = (e) => {
        e.stopPropagation();
        this.setCropMode(false);
        createMetricStamp(this.id);
      };
    }
    if (this.cropCancelBtn) {
      this.cropCancelBtn.onclick = (e) => {
        e.stopPropagation();
        this.setCropMode(false);
      };
    }

    let draggingCrop = false;
    let startX = 0;
    let startY = 0;

    this.cropOverlay.addEventListener("mousedown", (e) => {
      if (e.target.closest(".tile-crop-toolbar")) return;
      e.stopPropagation();
      e.preventDefault();
      draggingCrop = true;
      const rect = this.cropOverlay.getBoundingClientRect();
      startX = Math.max(0, Math.min(rect.width, e.clientX - rect.left));
      startY = Math.max(0, Math.min(rect.height, e.clientY - rect.top));

      if (this.cropBox) {
        this.cropBox.style.left = `${startX}px`;
        this.cropBox.style.top = `${startY}px`;
        this.cropBox.style.width = "0px";
        this.cropBox.style.height = "0px";
        this.cropBox.classList.remove("hidden");
      }

      const onMove = (ev) => {
        if (!draggingCrop) return;
        const r = this.cropOverlay.getBoundingClientRect();
        const curX = Math.max(0, Math.min(r.width, ev.clientX - r.left));
        const curY = Math.max(0, Math.min(r.height, ev.clientY - r.top));
        const x = Math.min(startX, curX);
        const y = Math.min(startY, curY);
        const w = Math.abs(curX - startX);
        const h = Math.abs(curY - startY);
        if (this.cropBox) {
          this.cropBox.style.left = `${x}px`;
          this.cropBox.style.top = `${y}px`;
          this.cropBox.style.width = `${w}px`;
          this.cropBox.style.height = `${h}px`;
        }
      };

      const onUp = (ev) => {
        if (!draggingCrop) return;
        draggingCrop = false;
        window.removeEventListener("mousemove", onMove);
        window.removeEventListener("mouseup", onUp);

        const r = this.cropOverlay.getBoundingClientRect();
        const curX = Math.max(0, Math.min(r.width, ev.clientX - r.left));
        const curY = Math.max(0, Math.min(r.height, ev.clientY - r.top));
        const x = Math.min(startX, curX);
        const y = Math.min(startY, curY);
        const w = Math.abs(curX - startX);
        const h = Math.abs(curY - startY);

        this.setCropMode(false);
        if (w >= 24 && h >= 20 && r.width > 0 && r.height > 0) {
          createCropStamp(this.id, {
            rx: x / r.width,
            ry: y / r.height,
            rw: w / r.width,
            rh: h / r.height
          });
        }
      };

      window.addEventListener("mousemove", onMove);
      window.addEventListener("mouseup", onUp);
    });
  }

  // Build draggable snippet chips from current tile context (Title, Price/Time, URL)
  updateDragChips() {
    if (!this.dragStrip) return;
    const ctx = tileContexts.get(this.id) || {};
    const domain = this.getDomain(this.url || "");
    const rawTitle = String(ctx.title || "")
      .replace(/\s*[-|:]\s*(amazon|flipkart|croma|booking|wikipedia|reddit|youtube).*$/i, "")
      .trim();
    const cleanTitle = rawTitle || domain;
    const text = String(ctx.text || "");

    const snippets = [];
    if (cleanTitle) {
      snippets.push({
        display: cleanTitle.slice(0, 34) + (cleanTitle.length > 34 ? "…" : ""),
        value: cleanTitle,
        label: "Title"
      });
    }

    const priceMatch = text.match(/(?:₹|Rs\.?\s*)[\d,]{2,9}/i);
    if (priceMatch) {
      snippets.push({
        display: priceMatch[0].replace(/\s+/g, " ").trim(),
        value: priceMatch[0].replace(/\s+/g, " ").trim(),
        label: "Price"
      });
    }

    const timeMatch = text.match(/\b\d{1,2}:\d{2}\s*(?:AM|PM|am|pm)?\b/);
    if (timeMatch && !priceMatch) {
      snippets.push({
        display: timeMatch[0].trim(),
        value: timeMatch[0].trim(),
        label: "Time"
      });
    }

    if (this.url && !this.isLocalDoc) {
      snippets.push({
        display: "🔗 URL",
        value: this.url,
        label: "URL"
      });
    }

    this.dragStrip.innerHTML = `<span class="toolbar-label">DRAG:</span>`;
    for (const item of snippets) {
      const chip = document.createElement("span");
      chip.className = "tile-drag-chip";
      chip.draggable = true;
      chip.title = `Drag "${item.value}" onto another tile to paste (hold Shift on drop to press Enter)`;
      chip.innerHTML = `<span class="tile-drag-grip">⠿</span><span>${escapeHtml(item.display)}</span>`;

      chip.addEventListener("dragstart", (e) => {
        e.stopPropagation();
        if (e.dataTransfer) {
          e.dataTransfer.effectAllowed = "copy";
          e.dataTransfer.setData("text/plain", item.value);
          e.dataTransfer.setData(
            "application/x-mc-snippet",
            JSON.stringify({ text: item.value, label: item.label, from: domain, sourceTileId: this.id })
          );
        }
        document.body.classList.add("mc-dragging-snippet");
      });

      chip.addEventListener("dragend", () => {
        document.body.classList.remove("mc-dragging-snippet");
      });

      this.dragStrip.appendChild(chip);
    }
  }

  showDropEnterPrompt(droppedText) {
    if (!this.nudgeSlot) return;
    const shortVal = droppedText.length > 26 ? droppedText.slice(0, 26) + "…" : droppedText;
    this.nudgeSlot.innerHTML = "";

    const pill = document.createElement("div");
    pill.className = "tile-nudge-pill";
    pill.innerHTML = `
      <span class="tile-nudge-text">📥 Pasted "${escapeHtml(shortVal)}"</span>
      <button type="button" class="tile-nudge-action-btn">↵ Enter</button>
      <button type="button" class="tile-nudge-dismiss-btn" title="Dismiss" aria-label="Dismiss">${ICONS.x}</button>
    `;

    ["pointerdown", "mousedown", "click"].forEach((evt) => {
      pill.addEventListener(evt, (ev) => ev.stopPropagation());
    });

    pill.querySelector(".tile-nudge-action-btn").onclick = (ev) => {
      ev.stopPropagation();
      if (this.canvas) this.canvas.focus({ preventScroll: true });
      port.postMessage({
        type: "KEY",
        tileId: this.id,
        key: "Enter",
        code: "Enter",
        keyCode: 13
      });
      logActivity("FILLED", `Sent Enter ↵ on ${this.getDomain(this.url)} after drop`);
      evaluateProactiveCopilot();
    };

    pill.querySelector(".tile-nudge-dismiss-btn").onclick = (ev) => {
      ev.stopPropagation();
      evaluateProactiveCopilot();
    };

    this.nudgeSlot.appendChild(pill);
    this.nudgeSlot.classList.remove("hidden");

    clearTimeout(this._dropPillTimer);
    this._dropPillTimer = setTimeout(() => {
      if (this.nudgeSlot && this.nudgeSlot.contains(pill)) {
        evaluateProactiveCopilot();
      }
    }, 5500);
  }

  // Cross-Site Drop Target (accepts Pocket pills, Tile snippet chips, or any dragged text)
  initDropTarget() {
    let dragDepth = 0;

    const clearHover = () => {
      dragDepth = 0;
      this.card.classList.remove("drop-hover");
      if (this.dropOverlay) {
        this.dropOverlay.classList.add("hidden");
        this.dropOverlay.classList.remove("shift-enter");
      }
    };

    this.card.addEventListener("dragenter", (e) => {
      const types = Array.from(e.dataTransfer?.types || []);
      if (!types.includes("text/plain") && !types.includes("application/x-mc-snippet")) return;
      e.preventDefault();
      dragDepth += 1;
      this.card.classList.add("drop-hover");
      if (this.dropOverlay && !this.isLocalDoc) {
        this.dropOverlay.classList.remove("hidden");
      }
    });

    this.card.addEventListener("dragover", (e) => {
      const types = Array.from(e.dataTransfer?.types || []);
      if (!types.includes("text/plain") && !types.includes("application/x-mc-snippet")) return;
      e.preventDefault();
      if (e.dataTransfer) e.dataTransfer.dropEffect = "copy";

      if (this.dropOverlay && this.dropHint && !this.isLocalDoc) {
        this.dropOverlay.classList.remove("hidden");
        this.dropOverlay.classList.toggle("shift-enter", Boolean(e.shiftKey));
        this.dropHint.textContent = e.shiftKey
          ? "⚡ Release to Paste + Press Enter ↵"
          : "📥 Drop on input box to Paste • Hold Shift for Paste + Enter ↵";
      }
    });

    this.card.addEventListener("dragleave", () => {
      dragDepth = Math.max(0, dragDepth - 1);
      if (dragDepth === 0) clearHover();
    });

    this.card.addEventListener("drop", (e) => {
      const rawCustom = e.dataTransfer?.getData("application/x-mc-snippet") || "";
      const plainText = e.dataTransfer?.getData("text/plain") || "";
      clearHover();
      document.body.classList.remove("mc-dragging-snippet");

      let meta = null;
      if (rawCustom) {
        try {
          meta = JSON.parse(rawCustom);
        } catch (_) {}
      }

      const droppedText = String((meta && meta.text) || plainText || "").trim();
      if (!droppedText) return;
      e.preventDefault();
      e.stopPropagation();

      if (this.isLocalDoc) return;

      const sendEnter = Boolean(e.shiftKey);
      setFocusedTile(this.id);

      // Focus the exact input/search box under the drop coordinates first
      if (this.canvas) {
        const rect = this.canvas.getBoundingClientRect();
        if (rect.width > 0 && rect.height > 0) {
          const ratioX = Math.max(0.02, Math.min(0.98, (e.clientX - rect.left) / rect.width));
          const ratioY = Math.max(0.02, Math.min(0.98, (e.clientY - rect.top) / rect.height));
          port.postMessage({ type: "CLICK", tileId: this.id, ratioX, ratioY });
        }
        this.canvas.focus({ preventScroll: true });
      }

      const domain = this.getDomain(this.url);
      const fromSource = (meta && meta.from) || "Selection";
      const shortPreview = droppedText.length > 34 ? droppedText.slice(0, 34) + "…" : droppedText;

      setTimeout(() => {
        port.postMessage({ type: "INSERT_TEXT", tileId: this.id, text: droppedText });

        if (sendEnter) {
          setTimeout(() => {
            port.postMessage({
              type: "KEY",
              tileId: this.id,
              key: "Enter",
              code: "Enter",
              keyCode: 13
            });
          }, 140);
          logActivity("FILLED", `Cross-Site Drop (${fromSource} → ${domain}): "${shortPreview}" + Enter ↵`);
          setHudBadge("green", "DROPPED + ENTER");
          hudMessage.textContent = `Dropped "${shortPreview}" into ${domain} and pressed Enter.`;
        } else {
          this.showDropEnterPrompt(droppedText);
          logActivity("FILLED", `Cross-Site Drop (${fromSource} → ${domain}): "${shortPreview}"`);
          setHudBadge("green", "SNIPPET DROPPED");
          hudMessage.textContent = `Dropped "${shortPreview}" into ${domain} (click ↵ Enter on tile if searching).`;
        }
        syncCopilotDockVisibility();

        setTimeout(() => {
          port.postMessage({ type: "SET_ACTIVE_TILE", tileId: this.id });
        }, 520);
      }, 130);
    });
  }

  // Stage 1: Honest tile status / slow-load / error / disconnect overlay with 1-click recovery
  setTileStatus(state, detail = "") {
    const host = this.viewportEl || (this.canvas && this.canvas.parentElement) || this.card;
    if (!host) return;
    if (this._slowLoadTimer) {
      clearTimeout(this._slowLoadTimer);
      this._slowLoadTimer = null;
    }

    let banner = host.querySelector(".tile-status-banner");
    if (state === "live") {
      this.tileState = "live";
      if (banner) banner.remove();
      return;
    }

    this.tileState = state;
    if (!banner) {
      banner = document.createElement("div");
      banner.className = "tile-status-banner";
      host.appendChild(banner);
    }

    if (state === "loading") {
      banner.className = "tile-status-banner loading";
      banner.innerHTML = `<span class="tile-status-dot"></span><span>Loading ${escapeHtml(this.getDomain(this.url))}…</span>`;
      this._slowLoadTimer = setTimeout(() => {
        if (this.tileState === "loading") {
          this.setTileStatus("slow", "Site is taking longer than usual to respond.");
        }
      }, 9000);
      return;
    }

    if (state === "slow") {
      banner.className = "tile-status-banner warn";
      banner.innerHTML = `
        <span>⏳ Slow page — still loading ${escapeHtml(this.getDomain(this.url))}</span>
        <div class="tile-status-actions">
          <button type="button" class="tile-status-btn retry-btn">↻ Retry</button>
          <button type="button" class="tile-status-btn open-tab-btn">↗ Tab</button>
        </div>
      `;
    } else if (state === "error" || state === "disconnected") {
      banner.className = `tile-status-banner ${state === "error" ? "error" : "disconnected"}`;
      const heading = state === "error" ? "Navigation failed" : "Tile disconnected";
      const msg = detail || (state === "error" ? "Could not load this URL." : "The live browser tab closed or detached.");
      banner.innerHTML = `
        <span>⚠️ <b>${heading}:</b> ${escapeHtml(msg)}</span>
        <div class="tile-status-actions">
          <button type="button" class="tile-status-btn retry-btn">↻ Reconnect</button>
          <button type="button" class="tile-status-btn open-tab-btn">↗ Open URL</button>
        </div>
      `;
    }

    const retryBtn = banner.querySelector(".retry-btn");
    if (retryBtn) {
      retryBtn.onclick = (e) => {
        e.stopPropagation();
        this.reconnect();
      };
    }
    const openBtn = banner.querySelector(".open-tab-btn");
    if (openBtn) {
      openBtn.onclick = (e) => {
        e.stopPropagation();
        if (this.url) window.open(this.url, "_blank", "noopener");
      };
    }
  }

  reconnect() {
    if (this.isLocalDoc) return;
    this.setTileStatus("loading");
    if (this.loader) this.loader.style.display = "flex";
    port.postMessage({
      type: "RECONNECT_TILE",
      tileId: this.id,
      url: this.url,
      mode: this.mode,
      width: this.width,
      height: this.height,
      dpr: Math.min(1.25, window.devicePixelRatio || 1)
    });
    logActivity("BOARD", `Reconnecting tile ${this.getDomain(this.url)}`);
  }

  // Latest-frame-wins renderer with CDP FRAME_ACK backpressure (zero queued frame lag!)
  renderFrame(base64Data, metadata = null, sessionId = null) {
    this.loader.style.display = "none";
    if (this.tileState === "disconnected" || this.tileState === "error" || this.tileState === "slow") {
      this.setTileStatus("live");
    }
    const ackNow = (sid) => {
      if (sid !== null && sid !== undefined) {
        port.postMessage({ type: "FRAME_ACK", tileId: this.id, sessionId: sid });
      }
    };
    if (this.decodingFrame) {
      // Drop superseded pending frame immediately and ACK it
      if (this.pendingFrameSessionId !== null && this.pendingFrameSessionId !== undefined) {
        ackNow(this.pendingFrameSessionId);
      }
      this.pendingFrameData = base64Data;
      this.pendingFrameSessionId = sessionId;
      return;
    }
    this.decodingFrame = true;
    const finish = () => {
      ackNow(sessionId);
      this.decodingFrame = false;
      if (this.pendingFrameData) {
        const next = this.pendingFrameData;
        const nextSid = this.pendingFrameSessionId;
        this.pendingFrameData = null;
        this.pendingFrameSessionId = null;
        this.renderFrame(next, null, nextSid);
      }
    };
    this.img.onload = () => {
      this.drawCurrentImage();
      finish();
    };
    this.img.onerror = finish;
    this.img.src = "data:image/jpeg;base64," + base64Data;
  }
}

// Tile Management Functions
function refreshTileIndices() {
  let idx = 1;
  for (const tile of tiles.values()) {
    if (tile.indexEl) {
      tile.indexEl.textContent = `#${idx}`;
    }
    idx += 1;
  }
}

function renderTileRail() {
  if (!tileRail) return;
  tileRail.innerHTML = "";

  let idx = 1;
  for (const [id, tile] of tiles.entries()) {
    if (tile.card.style.display === "none") {
      idx += 1;
      continue;
    }
    const pill = document.createElement("button");
    pill.type = "button";
    pill.className = "rail-pill" + (id === focusedTileId ? " active" : "");
    pill.textContent = `#${idx} ${tile.getDomain(tile.url)}`;
    pill.title = `Scroll to card #${idx} (${tile.url})`;
    pill.onclick = () => {
      setFocusedTile(id);
      tile.card.scrollIntoView({ behavior: "smooth", block: "nearest", inline: "center" });
    };
    tileRail.appendChild(pill);
    idx += 1;
  }
}

function setFocusedTile(tileId) {
  const alreadyFocused = focusedTileId === tileId;
  focusedTileId = tileId;
  if (alreadyFocused) {
    const cur = tiles.get(tileId);
    if (cur && cur.canvas) cur.canvas.focus({ preventScroll: true });
    return;
  }
  for (const [id, tile] of tiles.entries()) {
    if (id === tileId) {
      tile.card.classList.add("focused");
      tile.canvas.focus({ preventScroll: true });
    } else {
      tile.card.classList.remove("focused");
    }
  }
  if (tileId) {
    port.postMessage({ type: "SET_ACTIVE_TILE", tileId });
  }
  renderTileRail();
  if (typeof updateQuickFillTargetLabel === "function") {
    updateQuickFillTargetLabel();
  }
}

// Zero-Dance Stable Board Layout:
// - Desktop tiles use a comfortable fixed width (880px default, 760-1280px manual bounds) so websites NEVER squish or dance!
// - Opening a new tile from Chat or toggling Side Chat NEVER shrinks or reflows existing tiles.
// - Only sizes uninitialized tiles (or resets all when user explicitly clicks Equal/Reset layout).
function getStableTileSize(tileMode = "desktop") {
  const availW = viewportStage ? Math.max(760, viewportStage.clientWidth - 28) : 920;
  const availH = viewportStage ? Math.max(500, viewportStage.clientHeight - 20) : 680;
  const headerH = 44;
  const canvasH = Math.max(460, Math.min(860, availH - headerH));
  if (tileMode !== "desktop") {
    return { width: 412, height: Math.max(540, Math.min(860, canvasH)) };
  }
  const width = Math.max(780, Math.min(920, availW));
  return { width, height: canvasH };
}

function layoutEqualWidths(forceResetManual = false) {
  if (!viewportStage) return;
  const visibleTiles = Array.from(tiles.values()).filter((t) => t.card.style.display !== "none");
  if (visibleTiles.length === 0) return;

  for (const tile of visibleTiles) {
    // CRITICAL: Never reflow/resize already-sized tiles unless user explicitly requests a reset!
    if (!forceResetManual && (tile.hasInitialSize || tile.manualResized)) continue;
    if (forceResetManual) tile.manualResized = false;
    const tileMode = tile.mode || currentDefaultMode || "desktop";
    const { width, height } = getStableTileSize(tileMode);
    tile.setSize(width, height, tileMode, { showLoader: false, manual: false, explicitModeSwitch: false });
  }
}

let stageResizeTimer = null;
let lastStageHeight = viewportStage ? viewportStage.clientHeight : 0;
if (viewportStage && typeof ResizeObserver !== "undefined") {
  const ro = new ResizeObserver(() => {
    // Ignore horizontal shifts caused by Side Chat / Shelf opening — NEVER dance existing tiles!
    const curH = viewportStage.clientHeight;
    if (Math.abs(curH - lastStageHeight) < 48) return;
    lastStageHeight = curH;
    clearTimeout(stageResizeTimer);
    stageResizeTimer = setTimeout(() => {
      for (const tile of tiles.values()) {
        if (tile.card.style.display === "none" || tile.manualResized) continue;
        const headerH = tile.header ? tile.header.offsetHeight || 42 : 42;
        const nextH = Math.max(460, Math.min(860, curH - 20 - headerH));
        tile.setSize(tile.width, nextH, tile.mode || "desktop", { showLoader: false, manual: false, explicitModeSwitch: false });
      }
    }, 240);
  });
  ro.observe(viewportStage);
}

function spawnTile(url, mode = currentDefaultMode) {
  const targetUrl = (url || "").trim();
  if (!targetUrl) return;

  if (tiles.size >= MAX_TILES) {
    setHudBadge("red", `${MAX_TILES} / ${MAX_TILES} LIMIT`);
    hudMessage.textContent = `Canvas holds up to ${MAX_TILES} browser tab cards side-by-side. Close a card to open another.`;
    return null;
  }

  const tileId = "tile_" + Math.random().toString(36).substring(2, 9);
  const tile = new TileInstance(tileId, targetUrl, mode);

  tiles.set(tileId, tile);
  tilesContainer.appendChild(tile.card);
  refreshTileIndices();

  updateUIState();
  setFocusedTile(tileId);
  // Preserve existing manually resized tiles & positions when opening a new tile!
  layoutEqualWidths(false);
  tile.card.scrollIntoView({ behavior: "smooth", block: "nearest", inline: "end" });

  if (!tile.isLocalDoc) {
    const tMode = tile.mode || mode;
    const vw = tile.virtualWidth || (tMode === "desktop" ? Math.max(1280, Math.round(tile.width)) : Math.round(tile.width));
    const vh = tile.virtualHeight || (tMode === "desktop" ? Math.max(720, Math.round(tile.height * (vw / Math.max(1, tile.width)))) : Math.round(tile.height));
    port.postMessage({
      type: "SPAWN_TILE",
      tileId,
      url: targetUrl,
      mode: tMode,
      width: vw,
      height: vh,
      streamWidth: tile.canvas ? tile.canvas.width : tile.width,
      streamHeight: tile.canvas ? tile.canvas.height : tile.height,
      dpr: 1
    });
  }

  return tileId;
}

function destroyTile(tileId) {
  const tile = tiles.get(tileId);
  if (!tile) return;

  tile.card.remove();
  tiles.delete(tileId);
  tileContexts.delete(tileId);
  paymentDetectedTiles.delete(tileId);
  if (typeof markStampsFrozenForTile === "function") {
    markStampsFrozenForTile(tileId);
  }
  if (pendingFileChooser && pendingFileChooser.tileId === tileId) {
    pendingFileChooser = null;
  }
  refreshTileIndices();

  port.postMessage({ type: "CLOSE_TILE", tileId });
  updateUIState();

  if (focusedTileId === tileId) {
    const remaining = Array.from(tiles.keys());
    if (remaining.length > 0) {
      setFocusedTile(remaining[remaining.length - 1]);
    } else {
      focusedTileId = null;
      renderTileRail();
    }
  }
  layoutEqualWidths(false);
  evaluateProactiveCopilot();
}

// Side Shelf Parking Mechanism
function parkTile(tileId) {
  const tile = tiles.get(tileId);
  if (!tile) return;

  parkedTiles.set(tileId, {
    id: tile.id,
    url: tile.url,
    mode: tile.mode,
    title: tile.getDomain(tile.url)
  });

  tile.card.style.display = "none";
  renderSideShelf();
  updateUIState();
  layoutEqualWidths(true);
}

function restoreTile(tileId) {
  const tile = tiles.get(tileId);
  if (tile) {
    tile.card.style.display = "flex";
    parkedTiles.delete(tileId);
    renderSideShelf();
    setFocusedTile(tileId);
    updateUIState();
    layoutEqualWidths(true);
    tile.card.scrollIntoView({ behavior: "smooth", block: "nearest", inline: "center" });
  }
}

// Collapsible Parked Shelf Sidebar Toggle
function setParkedShelfCollapsed(collapsed) {
  if (!sideShelf) return;
  sideShelf.classList.toggle("collapsed", collapsed);
  if (toggleShelfBtn) {
    toggleShelfBtn.classList.toggle("active", !collapsed);
    toggleShelfBtn.setAttribute("aria-expanded", String(!collapsed));
  }
  setTimeout(() => layoutEqualWidths(false), 260);
}

if (toggleShelfBtn && sideShelf) {
  toggleShelfBtn.onclick = () => {
    setParkedShelfCollapsed(!sideShelf.classList.contains("collapsed"));
  };
}
if (collapseShelfBtn) {
  collapseShelfBtn.onclick = () => setParkedShelfCollapsed(true);
}

function renderSideShelf() {
  shelfCount.textContent = parkedTiles.size;
  if (shelfToggleCount) shelfToggleCount.textContent = parkedTiles.size;
  shelfItems.innerHTML = "";

  if (parkedTiles.size === 0) {
    shelfItems.innerHTML = `<div class="shelf-empty">Park any tile to hold its live session off-stage.</div>`;
    return;
  }

  for (const [id, item] of parkedTiles.entries()) {
    const card = document.createElement("div");
    card.className = "shelf-card";
    card.title = "Click to restore back to canvas";
    card.innerHTML = `
      <div class="shelf-card-title">${escapeHtml(item.title)}</div>
      <div class="shelf-card-meta">
        <span>${item.mode === "desktop" ? "Desktop" : "Phone"}</span>
        <span class="shelf-restore-badge">${ICONS.cornerUpLeft}<span>Restore</span></span>
      </div>
    `;
    card.onclick = () => restoreTile(id);
    shelfItems.appendChild(card);
  }
}

function clearAllTiles() {
  for (const [id, tile] of tiles.entries()) {
    tile.card.remove();
  }
  tiles.clear();
  parkedTiles.clear();
  tileContexts.clear();
  paymentDetectedTiles.clear();
  pendingFileChooser = null;
  latestAnalysis = null;
  dismissedBanners.clear();
  approvedBanners.clear();
  focusedTileId = null;
  renderSideShelf();
  updateUIState();
  evaluateProactiveCopilot();
  port.postMessage({ type: "CLEAR_ALL_TILES" });
}

function syncCopilotDockVisibility() {
  if (!copilotDock) return;
  copilotDock.classList.remove("hidden");
}

function updateUIState() {
  const visibleCount = Array.from(tiles.values()).filter((t) => t.card.style.display !== "none").length;
  activeCount.textContent = `${visibleCount} / ${MAX_TILES}`;
  if (typeof updateQuickFillTargetLabel === "function") {
    updateQuickFillTargetLabel();
  }
  renderTileRail();

  if (tiles.size === 0) {
    setHudBadge("green", "STANDBY");
    hudMessage.textContent = `Ready. Type a goal or open up to ${MAX_TILES} tabs side-by-side.`;
  } else {
    if (visibleCount > 1) {
      setHudBadge("yellow", `${visibleCount}/${MAX_TILES} EQUAL-WIDTH SYNC`);
      hudMessage.innerHTML = `Running <b>${visibleCount} of ${MAX_TILES} browser tab cards</b> side-by-side (${Math.round(
        100 / visibleCount
      )}% width each).`;
    } else {
      setHudBadge("green", "1 LIVE TILE");
      hudMessage.textContent = `1 of ${MAX_TILES} slots used (100% width). Add more tabs to auto-split or drag corner to resize.`;
    }
  }
  syncCopilotDockVisibility();
}

// ============================================================
// TOP #OMNI BAR: /intent-urls + MULTI-SITE GOAL OPEN
// ============================================================
function isLikelyUrl(input) {
  const s = (input || "").trim();
  if (!s || /\s/.test(s)) return false;
  return /^https?:\/\//i.test(s) || /^[a-z0-9-]+(\.[a-z0-9-]+)+([/:?#].*)?$/i.test(s);
}

function getDomainBadge(urlStr) {
  try {
    const u = new URL(/^https?:\/\//i.test(urlStr) ? urlStr : "https://" + urlStr);
    return u.hostname.replace(/^www\./i, "");
  } catch (_) {
    return "Site";
  }
}

function getMockOmniPlan(goalRaw) {
  const goal = (goalRaw || "").trim();
  const q = goal.toLowerCase();
  const encoded = encodeURIComponent(goal);

  if (!goal || isLikelyUrl(goal)) {
    return { intentLabel: "", suggestions: [] };
  }

  if (/pc\s*build|gpu|rtx|radeon|chassis|cabinet|motherboard|psu|ddr5|ssd|monitor|hardware|clearance/i.test(q)) {
    const cleanQuery = goal.replace(/^(check|build|compare)\s+/i, "").trim() || "RTX 4070";
    const enc = encodeURIComponent(cleanQuery);
    return {
      intentLabel: `PC Build Compatibility: ${cleanQuery}`,
      suggestions: [
        {
          label: "MDComputers GPU",
          url: `https://mdcomputers.in/index.php?route=product/search&search=${enc}`,
          badge: "GPU Specs"
        },
        {
          label: "MDComputers Cases",
          url: "https://mdcomputers.in/index.php?route=product/search&search=ATX%20Cabinet",
          badge: "Clearance"
        },
        {
          label: "TechPowerUp DB",
          url: "https://www.techpowerup.com/gpu-specs/",
          badge: "Reference"
        }
      ]
    };
  }

  if (/job|career|intern|internship|swe|hire|resume|workday|greenhouse|lever/i.test(q)) {
    return {
      intentLabel: "Job Application & Autofill Suite",
      suggestions: [
        { label: "YC Engineering Jobs", url: "https://www.ycombinator.com/jobs", badge: "Roles" },
        { label: "Application Form", url: "https://httpbin.org/forms/post", badge: "Autofill" },
        { label: "GitHub Profile", url: "https://github.com/trending", badge: "Portfolio" }
      ]
    };
  }

  if (/trip|travel|train|flight|hotel|mysore|goa|bangalore|delhi|mumbai|irctc|stay|check-?in/i.test(q)) {
    return {
      intentLabel: "Travel & Stay Sync",
      suggestions: [
        { label: "IRCTC Trains", url: "https://www.irctc.co.in/nget/train-search", badge: "Transit" },
        { label: "Agoda Hotels", url: `https://www.agoda.com/search?text=${encoded}`, badge: "Lodging" },
        { label: "Google Maps", url: `https://www.google.com/maps/search/${encoded}`, badge: "Route" }
      ]
    };
  }

  if (/apply|form|register|passport|visa|scholarship|admission|job|portal|exam|id/i.test(q)) {
    return {
      intentLabel: "Application & Form Workspace",
      suggestions: [
        { label: "NSP Portal", url: "https://scholarships.gov.in/", badge: "Portal" },
        { label: "DigiLocker", url: "https://www.digilocker.gov.in/", badge: "Docs" },
        { label: "Google Search", url: `https://www.google.com/search?q=${encoded}`, badge: "Guide" }
      ]
    };
  }

  if (/code|github|react|ai|paper|wiki|research|tech|docs|learn/i.test(q)) {
    return {
      intentLabel: "Research & Dev Suite",
      suggestions: [
        { label: "GitHub", url: `https://github.com/search?q=${encoded}`, badge: "Code" },
        { label: "Wikipedia", url: `https://en.wikipedia.org/w/index.php?search=${encoded}`, badge: "Reference" },
        { label: "Hacker News", url: `https://hn.algolia.com/?q=${encoded}`, badge: "Discussion" }
      ]
    };
  }

  return {
    intentLabel: `Explore: ${goal}`,
    suggestions: [
      { label: "Google", url: `https://www.google.com/search?q=${encoded}`, badge: "Search" },
      { label: "Wikipedia", url: `https://en.wikipedia.org/w/index.php?search=${encoded}`, badge: "Knowledge" },
      { label: "Reddit", url: `https://old.reddit.com/search?q=${encoded}`, badge: "Community" }
    ]
  };
}

let omniDebounceTimer = null;
let omniRequestSeq = 0;
let lastResolvedGoal = "";

async function fetchIntentSites(goalRaw) {
  const goal = (goalRaw || "").trim();
  if (!goal || isLikelyUrl(goal)) return null;

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 3500);
  try {
    const resp = await fetch(`${HELPER_BASE_URL}/intent-urls`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      signal: controller.signal,
      body: JSON.stringify({ goal })
    });
    clearTimeout(timeout);
    if (!resp.ok) return null;
    const data = await resp.json();
    if (data && Array.isArray(data.sites) && data.sites.length > 0) {
      return data.sites.map((s) => ({
        label: s.label || getDomainBadge(s.url),
        url: s.url,
        badge: getDomainBadge(s.url)
      }));
    }
  } catch (_) {
    clearTimeout(timeout);
  }
  return null;
}

function hideOmniSuggestions() {
  activeSuggestions = [];
  lastResolvedGoal = "";
  if (omniSuggestions) omniSuggestions.classList.add("hidden");
  if (omniPills) omniPills.innerHTML = "";
}

function paintOmniSuggestionsList(intentLabel, suggestions, goalText) {
  activeSuggestions = suggestions;
  lastResolvedGoal = goalText;

  if (!omniSuggestions || !omniPills || activeSuggestions.length === 0) {
    hideOmniSuggestions();
    return;
  }

  if (omniSuggestionsLabel) {
    omniSuggestionsLabel.textContent = intentLabel;
  }
  if (openAllBtn) {
    openAllBtn.innerHTML = `${ICONS.zap}<span>Open All (${activeSuggestions.length})</span>`;
  }

  omniPills.innerHTML = "";
  for (const item of activeSuggestions) {
    const pill = document.createElement("button");
    pill.type = "button";
    pill.className = "omni-pill";
    pill.title = `Spawn ${item.url}`;
    pill.innerHTML = `<span>${escapeHtml(item.label)}</span><span class="omni-pill-badge">${escapeHtml(
      item.badge || getDomainBadge(item.url)
    )}</span>`;
    pill.onclick = () => {
      currentGoal = goalText || currentGoal;
      spawnTile(item.url, currentDefaultMode);
      hideOmniSuggestions();
      urlInput.value = "";
    };
    omniPills.appendChild(pill);
  }

  omniSuggestions.classList.remove("hidden");
}

function renderOmniSuggestions(goalRaw) {
  // Never auto-popup random site suggestions while typing natural-language goals or questions.
  // URLs spawn directly via Enter / Add Tile; goals & questions open the Side Chatbot Partner!
  clearTimeout(omniDebounceTimer);
  hideOmniSuggestions();
}

function openSitesForGoal(sites, goalText) {
  if (!Array.isArray(sites) || sites.length === 0) return;
  if (goalText) {
    currentGoal = goalText;
  }
  const toOpen = [...sites];
  hideOmniSuggestions();
  urlInput.value = "";

  toOpen.forEach((item, index) => {
    setTimeout(() => {
      spawnTile(item.url, currentDefaultMode);
    }, index * 140);
  });
}

function openAllSuggested() {
  if (activeSuggestions.length === 0) return;
  openSitesForGoal(activeSuggestions, lastResolvedGoal || urlInput.value.trim());
}

if (openAllBtn) {
  openAllBtn.onclick = openAllSuggested;
}
if (omniCloseBtn) {
  omniCloseBtn.onclick = hideOmniSuggestions;
}
document.addEventListener("click", (e) => {
  if (omniContainer && !omniContainer.contains(e.target)) {
    if (omniSuggestions) omniSuggestions.classList.add("hidden");
  }
});

// ============================================================
// PAYMENT GATE ALERT (PAYMENT_DETECTED -> FOCUS_TAB)
// ============================================================
function updateCheckoutFlashPill() {
  if (!checkoutFlashBtn) return;

  let matchedTile = null;
  let matchedUrl = "";

  for (const [tId, payUrl] of paymentDetectedTiles.entries()) {
    const t = tiles.get(tId);
    if (t) {
      matchedTile = t;
      matchedUrl = payUrl || t.url || "";
      break;
    }
  }

  if (!matchedTile) {
    for (const tile of tiles.values()) {
      const ctxUrl = tileContexts.get(tile.id)?.url || tile.url || "";
      if (CHECKOUT_PATTERN.test(ctxUrl) || CHECKOUT_PATTERN.test(tile.url || "")) {
        matchedTile = tile;
        matchedUrl = ctxUrl || tile.url || "";
        break;
      }
    }
  }

  if (matchedTile) {
    const domain = matchedTile.getDomain(matchedUrl || matchedTile.url);
    if (activeCheckoutTileId !== matchedTile.id) {
      logActivity("ALERT", `Payment page detected on ${domain} — ready for Official Tab jump`);
    }
    activeCheckoutTileId = matchedTile.id;
    checkoutFlashBtn.innerHTML = `<span>🔒 Pay on Official Tab • ${escapeHtml(domain)}</span>`;
    checkoutFlashBtn.classList.remove("hidden");
  } else {
    activeCheckoutTileId = null;
    checkoutFlashBtn.classList.add("hidden");
  }
  syncCopilotDockVisibility();
}

if (checkoutFlashBtn) {
  checkoutFlashBtn.onclick = () => {
    if (!activeCheckoutTileId) return;
    const tile = tiles.get(activeCheckoutTileId);
    port.postMessage({ type: "FOCUS_TAB", tileId: activeCheckoutTileId });
    logActivity("ALERT", `Jumped to official native tab (${tile ? tile.getDomain(tile.url) : "checkout"})`);
    setHudBadge("green", "OFFICIAL TAB FOCUSED");
    hudMessage.textContent = "Switched to the authentic native Chrome tab for secure payment.";
  };
}

// ============================================================
// COLLAPSIBLE ACTIVITY LOG DRAWER (RIGHT EDGE)
// ============================================================
function formatTimeNow() {
  const now = new Date();
  return now.toTimeString().slice(0, 8);
}

function renderActivityFeed() {
  if (activityCount) activityCount.textContent = activityEntries.length;
  if (activityEdgeCount) activityEdgeCount.textContent = activityEntries.length;
  if (!activityFeed) return;

  if (activityEntries.length === 0) {
    activityFeed.innerHTML = `<div class="activity-empty">Read &amp; filled actions will stream here live.</div>`;
    return;
  }

  activityFeed.innerHTML = "";
  for (const entry of activityEntries) {
    const item = document.createElement("div");
    item.className = "activity-item";
    const verbClass = entry.verb === "FILLED" ? "filled" : entry.verb === "ALERT" ? "alert" : "read";
    item.innerHTML = `
      <div class="activity-item-top">
        <span class="activity-verb ${verbClass}">${escapeHtml(entry.verb)}</span>
        <span class="activity-time">${escapeHtml(entry.time)}</span>
      </div>
      <div class="activity-detail">${escapeHtml(entry.detail)}</div>
    `;
    activityFeed.appendChild(item);
  }
}

function logActivity(verb, detail) {
  activityEntries.unshift({
    verb,
    detail,
    time: formatTimeNow()
  });
  if (activityEntries.length > 40) {
    activityEntries.length = 40;
  }
  renderActivityFeed();
}

if (activityToggleBtn && activityDrawer) {
  activityToggleBtn.onclick = () => {
    activityDrawer.classList.remove("collapsed");
    setTimeout(() => layoutEqualWidths(false), 240);
  };
}
if (collapseActivityBtn && activityDrawer) {
  collapseActivityBtn.onclick = () => {
    activityDrawer.classList.add("collapsed");
    setTimeout(() => layoutEqualWidths(false), 240);
  };
}
if (clearActivityBtn) {
  clearActivityBtn.onclick = () => {
    activityEntries.length = 0;
    renderActivityFeed();
  };
}

// ============================================================
// SAFE-FOLDER SEARCH MODAL (/docs/search + UPLOAD_FILE)
// ============================================================
const MOCK_LOCAL_FILES = [
  {
    name: "scan_04.pdf",
    path: "",
    size: "420 KB",
    location: "MirrorCanvas-Vault",
    content:
      "SSN College of Engineering — Verified Sem 6 grades transcript. Student: Aarav Sharma (Reg: 3122255002067). Semester VI CGPA: 9.14, Algorithms: A+, Computer Networks: A+, Operating Systems: A.",
    preview: "Name: Aarav Sharma • Reg: 3122255002067 • Sem 6 CGPA: 9.14 • Dept: CSE",
    fields: [
      { key: "name", keys: ["name", "fullname", "student", "applicant"], value: "Aarav Sharma" },
      { key: "usn", keys: ["reg", "roll", "id", "usn"], value: "3122255002067" },
      { key: "cgpa", keys: ["cgpa", "gpa", "grade", "score", "marks"], value: "9.14" },
      { key: "branch", keys: ["dept", "department", "branch", "course"], value: "Computer Science & Engineering" }
    ]
  },
  {
    name: "id_proof.pdf",
    path: "",
    size: "285 KB",
    location: "MirrorCanvas-Vault",
    content:
      "Official Student & Identity Card. Full Name: Aarav Sharma, DOB: 14-08-2003, ID Number: ID-2026-4821, Phone: +91 98400 12345, Email: aarav.sharma@ssn.edu.in, City: Chennai.",
    preview: "Name: Aarav Sharma • Phone: +91 98400 12345 • ID: ID-2026-4821 • Email: aarav.sharma@ssn.edu.in",
    fields: [
      { key: "name", keys: ["name", "fullname", "full_name", "applicant", "passenger"], value: "Aarav Sharma" },
      { key: "email", keys: ["email", "mail"], value: "aarav.sharma@ssn.edu.in" },
      { key: "phone", keys: ["phone", "mobile", "tel", "contact"], value: "+91 98400 12345" },
      { key: "usn", keys: ["id", "passport", "reg", "roll", "city"], value: "ID-2026-4821" }
    ]
  },
  {
    name: "train_ticket_mysore.pdf",
    path: "",
    size: "190 KB",
    location: "MirrorCanvas-Vault",
    content:
      "IRCTC Electronic Reservation Slip. PNR: 4521893012, Shatabdi Express (12007), Arrival 16:15 Mysore Junction, Coach B2, Berth 41, Passenger: Aarav Sharma.",
    preview: "Passenger: Aarav Sharma • PNR: 4521893012 • Arrival: 16:15 Mysore • Coach B2/41",
    fields: [
      { key: "name", keys: ["name", "passenger"], value: "Aarav Sharma" },
      { key: "usn", keys: ["pnr", "booking", "reference"], value: "4521893012" },
      { key: "city", keys: ["city", "destination", "station"], value: "Mysore Junction" }
    ]
  },
  {
    name: "resume_2026.pdf",
    path: "",
    size: "310 KB",
    location: "MirrorCanvas-Vault",
    content:
      "Aarav Sharma — Software Engineer Intern. Skills: React, TypeScript, Chrome Extensions MV3, CDP Tele-Operation, Python. GitHub: github.com/aaravsharma.",
    preview: "Name: Aarav Sharma • Skills: React, TypeScript, MV3 • Email: aarav.sharma@ssn.edu.in",
    fields: [
      { key: "name", keys: ["name", "fullname"], value: "Aarav Sharma" },
      { key: "email", keys: ["email", "mail"], value: "aarav.sharma@ssn.edu.in" }
    ]
  },
  {
    name: "macbook_quote.pdf",
    path: "",
    size: "155 KB",
    location: "MirrorCanvas-Vault",
    content:
      "Apple Education Store Price Quote: MacBook Air M3 13-inch, 16GB Unified Memory, 512GB SSD, Education Price ₹1,04,900 with instant bank cashback.",
    preview: "Model: MacBook Air M3 • RAM: 16GB • Quote: ₹1,04,900 • Student Verified",
    fields: [
      { key: "name", keys: ["name", "buyer"], value: "Aarav Sharma" },
      { key: "email", keys: ["email", "mail"], value: "aarav.sharma@ssn.edu.in" }
    ]
  }
];

function escapeHtml(str) {
  return String(str ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function buildSnippetHtml(content, query) {
  const safeContent = String(content || "");
  const q = (query || "").trim();
  if (!q) {
    return escapeHtml(safeContent.slice(0, 125)) + (safeContent.length > 125 ? "…" : "");
  }
  const lower = safeContent.toLowerCase();
  const idx = lower.indexOf(q.toLowerCase());
  if (idx === -1) {
    return escapeHtml(safeContent.slice(0, 125)) + (safeContent.length > 125 ? "…" : "");
  }
  const start = Math.max(0, idx - 32);
  const end = Math.min(safeContent.length, idx + q.length + 58);
  const before = (start > 0 ? "…" : "") + escapeHtml(safeContent.slice(start, idx));
  const match = `<mark>${escapeHtml(safeContent.slice(idx, idx + q.length))}</mark>`;
  const after = escapeHtml(safeContent.slice(idx + q.length, end)) + (end < safeContent.length ? "…" : "");
  return before + match + after;
}

function formatFilePreview(fileObj) {
  if (fileObj.preview) return fileObj.preview;
  if (Array.isArray(fileObj.fields) && fileObj.fields.length > 0) {
    return fileObj.fields
      .slice(0, 4)
      .map((f) => `${f.key || "field"}: ${f.value}`)
      .join(" • ");
  }
  return String(fileObj.snippet || fileObj.content || fileObj.name || "").slice(0, 96);
}

function closeFileModal() {
  if (fileSearchModal) fileSearchModal.classList.add("hidden");
  pendingFileChooser = null;
  if (fileSearchSubtitle) {
    fileSearchSubtitle.textContent =
      'Search local Vault files by content (e.g. "marksheet", "id_proof") to attach or upload.';
  }
}

async function selectLocalDocument(fileObj) {
  const chooser = pendingFileChooser;
  pendingFileChooser = null;
  selectedLocalFile = {
    ...fileObj,
    preview: formatFilePreview(fileObj)
  };

  if (attachedFileChip) {
    attachedFileChip.innerHTML = `${ICONS.fileText}<span>${escapeHtml(fileObj.name)}</span>${ICONS.x}`;
    attachedFileChip.classList.remove("hidden");
  }
  closeFileModal();

  // Opt file into SafeFolderStore if it has a real filesystem path
  if (fileObj.path) {
    fetch(`${HELPER_BASE_URL}/docs/pick`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ path: fileObj.path })
    })
      .then(() => {
        if (typeof loadQuickFillFacts === "function") loadQuickFillFacts();
      })
      .catch(() => {});
  } else if (typeof loadQuickFillFacts === "function") {
    loadQuickFillFacts();
  }

  // If opened from FILE_CHOOSER_OPENED intercept, upload directly via CDP DOM.setFileInputFiles
  if (chooser && chooser.tileId) {
    if (fileObj.path) {
      port.postMessage({
        type: "UPLOAD_FILE",
        tileId: chooser.tileId,
        backendNodeId: chooser.backendNodeId,
        files: [fileObj.path]
      });
      const tile = tiles.get(chooser.tileId);
      const domain = tile ? tile.getDomain(tile.url) : chooser.tileId;
      logActivity("FILLED", `Uploading ${fileObj.name} to ${domain} via Safe-Folder intercept`);
      setHudBadge("green", "UPLOADING FILE");
      hudMessage.textContent = `Sending ${fileObj.name} into ${domain} file input...`;
      syncCopilotDockVisibility();
      return;
    } else {
      logActivity(
        "ALERT",
        `Selected ${fileObj.name} (sample preview). Start local-helper with Vault files to upload real disk paths.`
      );
    }
  }

  logActivity("READ", `Selected ${fileObj.name} (${selectedLocalFile.preview})`);
  setHudBadge("green", "DOC ATTACHED");
  hudMessage.textContent = `Attached ${fileObj.name} locally for Approve-only form fill.`;

  if (tiles.size > 0) {
    port.postMessage({ type: "EXTRACT_ALL_TILES" });
  }
  evaluateProactiveCopilot();
}

let docSearchSeq = 0;

async function renderFileSearchResults(query = "") {
  if (!fileSearchResults) return;
  const seq = ++docSearchSeq;
  const trimmed = query.trim();

  let helperFiles = null;
  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 2500);
    const resp = await fetch(`${HELPER_BASE_URL}/docs/search?q=${encodeURIComponent(trimmed)}`, {
      signal: controller.signal
    });
    clearTimeout(timeout);
    if (resp.ok) {
      const data = await resp.json();
      if (data && Array.isArray(data.files)) {
        helperFiles = data.files.map((f) => ({
          name: f.name,
          path: f.path || "",
          size: Array.isArray(f.fields) ? `${f.fields.length} facts` : "Vault",
          location: f.path ? "Safe Folder" : "Vault",
          content: f.snippet || "",
          snippet: f.snippet || "",
          preview: formatFilePreview(f),
          fields: Array.isArray(f.fields) ? f.fields : []
        }));
      }
    }
  } catch (_) {}

  if (seq !== docSearchSeq) return;

  let matches = helperFiles;
  if (!matches || matches.length === 0) {
    const q = trimmed.toLowerCase();
    const terms = q.split(/\s+/).filter(Boolean);
    const mockMatches = MOCK_LOCAL_FILES.filter((f) => {
      if (terms.length === 0) return true;
      const haystack = `${f.name} ${f.location} ${f.content}`.toLowerCase();
      return terms.every((t) => haystack.includes(t));
    });
    if (!matches) {
      matches = mockMatches;
    } else if (matches.length === 0 && mockMatches.length > 0 && !trimmed) {
      matches = mockMatches;
    }
  }

  if (!matches || matches.length === 0) {
    fileSearchResults.innerHTML = `<div class="activity-empty">No Safe-Folder files matched "<b>${escapeHtml(
      query
    )}</b>". Try "marksheet", "sem 6 grades", or "id_proof".</div>`;
    return;
  }

  const actionText = pendingFileChooser ? "Upload" : "Select";
  fileSearchResults.innerHTML = "";
  for (const fileObj of matches) {
    const card = document.createElement("div");
    card.className = "file-result-card";
    card.innerHTML = `
      <div class="file-result-info">
        <div class="file-result-top">
          <span class="file-result-name">${ICONS.fileText}<span>${escapeHtml(fileObj.name)}</span></span>
          <span class="file-result-meta">${escapeHtml(fileObj.size || "Vault")} • ${escapeHtml(
      fileObj.location || "Safe Folder"
    )}</span>
        </div>
        <div class="file-result-snippet">${buildSnippetHtml(fileObj.snippet || fileObj.content || "", query)}</div>
      </div>
      <div style="display:flex;gap:8px;align-items:center;">
        <button type="button" class="file-select-btn file-view-btn" title="Open document/image as a tile on the board">Open</button>
        <button type="button" class="file-select-btn">${actionText}</button>
      </div>
    `;
    const btns = card.querySelectorAll(".file-select-btn");
    btns[0].onclick = () => {
      const viewUrl = `${HELPER_BASE_URL}/docs/view?name=${encodeURIComponent(fileObj.name)}`;
      spawnTile(viewUrl, "desktop");
      if (typeof closeFileModal === "function") closeFileModal();
      logActivity("VAULT", `Opened ${fileObj.name} directly on canvas`);
    };
    btns[1].onclick = () => selectLocalDocument(fileObj);
    fileSearchResults.appendChild(card);
  }
}

function openFileSearchModal() {
  if (!fileSearchModal) return;
  if (pendingFileChooser && fileSearchSubtitle) {
    const t = tiles.get(pendingFileChooser.tileId);
    const domain = t ? t.getDomain(t.url) : "active tile";
    fileSearchSubtitle.textContent = `File upload requested by ${domain} — pick a Safe-Folder file to inject directly.`;
  }
  fileSearchModal.classList.remove("hidden");
  renderFileSearchResults(fileSearchInput ? fileSearchInput.value : "");
  if (fileSearchInput) {
    fileSearchInput.focus();
  }
}

if (openFileSearchBtn) {
  openFileSearchBtn.onclick = () => {
    pendingFileChooser = null;
    openFileSearchModal();
  };
}
if (attachedFileChip) {
  attachedFileChip.onclick = () => {
    selectedLocalFile = null;
    attachedFileChip.classList.add("hidden");
    evaluateProactiveCopilot();
  };
}
if (closeFileSearchBtn && fileSearchModal) {
  closeFileSearchBtn.onclick = closeFileModal;
}
if (fileSearchModal) {
  fileSearchModal.addEventListener("click", (e) => {
    if (e.target === fileSearchModal) closeFileModal();
  });
}
if (fileSearchInput) {
  fileSearchInput.addEventListener("input", () => {
    renderFileSearchResults(fileSearchInput.value);
  });
}
document.querySelectorAll(".quick-file-chip").forEach((btn) => {
  btn.addEventListener("click", () => {
    const q = btn.getAttribute("data-query") || "";
    if (fileSearchInput) {
      fileSearchInput.value = q;
      fileSearchInput.focus();
    }
    renderFileSearchResults(q);
  });
});
if (deviceFileInput) {
  deviceFileInput.addEventListener("change", (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    selectLocalDocument({
      name: file.name,
      path: file.path || "",
      size: `${Math.max(1, Math.round(file.size / 1024))} KB`,
      location: "Local Device",
      content: `Attached local file ${file.name}`,
      preview: `Local file: ${file.name}`,
      fields: []
    });
    deviceFileInput.value = "";
  });
}

// ============================================================
// CROSS-TAB AI COPILOT (TILES_SNAPSHOT -> POST /analyze)
// ============================================================
let analyzeSeq = 0;
let pendingManualAnalyze = false;
const vaultDocPageState = new Map(); // docName -> { page, totalPages, text }
const sourceScreenshotCache = new Map(); // tileId -> { url, data }
const screenshotRequestedKey = new Set(); // `${tileId}::${url}` to avoid infinite Vision loops
let lastMergedSnapshots = [];

window.addEventListener("message", (ev) => {
  const d = ev.data;
  if (d && d.type === "VAULT_DOC_PAGE" && d.name) {
    vaultDocPageState.set(d.name, {
      page: d.page || 1,
      totalPages: d.totalPages || 1,
      text: String(d.text || "")
    });
  }
});

async function analyzeTilesSnapshot(snapshotTiles) {
  if (!Array.isArray(snapshotTiles)) snapshotTiles = [];
  const mergedTiles = snapshotTiles.map((s) => {
    const cachedShot = sourceScreenshotCache.get(s.tileId);
    const shotData = cachedShot && cachedShot.url === s.url ? cachedShot.data : undefined;
    return {
      ...s,
      focused: s.tileId === focusedTileId,
      visible: true,
      screenshotBase64: shotData
    };
  });

  // Include any open local Vault document tiles using the EXACT active page the user is viewing
  for (const [tId, tile] of tiles.entries()) {
    if (!tile.isLocalDoc) continue;
    if (mergedTiles.some((t) => t.tileId === tId)) continue;
    let docName = "Vault Document";
    try {
      const u = new URL(tile.url);
      docName = u.searchParams.get("name") || docName;
    } catch (_) {}

    const pageState = vaultDocPageState.get(docName);
    let docText = pageState && pageState.text ? pageState.text : "";
    const pageLabel = pageState && pageState.totalPages > 1 ? ` (Page ${pageState.page} of ${pageState.totalPages})` : "";

    if (!docText) {
      try {
        const r = await fetch(`${HELPER_BASE_URL}/docs/search?q=${encodeURIComponent(docName)}`);
        if (r.ok) {
          const d = await r.json();
          const match = (d.files || []).find((f) => f.name === docName);
          if (match) docText = match.snippet || "";
        }
      } catch (_) {}
    }

    mergedTiles.push({
      tileId: tId,
      url: tile.url,
      isLocalDoc: true,
      focused: tId === focusedTileId,
      title: `Open Document: ${docName}${pageLabel}`,
      text: docText.slice(0, 4000),
      inputs: [],
      actions: []
    });
  }

  lastMergedSnapshots = mergedTiles;
  if (mergedTiles.length === 0 && !currentGoal) return;
  const isManual = pendingManualAnalyze;
  pendingManualAnalyze = false;
  const seq = ++analyzeSeq;

  try {
    const resp = await fetch(`${HELPER_BASE_URL}/analyze`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        goal: currentGoal,
        tiles: mergedTiles,
        approvedDocsOnly: true,
        manual: isManual
      })
    });
    if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
    const res = await resp.json();
    if (seq !== analyzeSeq || res.stale) return;

    latestAnalysis = res;

    // Selective Vision Fallback: ONLY capture screenshot when Agent 1 explicitly requests it
    // for a non-sensitive weak-DOM tab (and max once per tileId+url)
    if (Array.isArray(res.needsScreenshotTileIds) && res.needsScreenshotTileIds.length > 0) {
      const targetId = res.needsScreenshotTileIds.find((id) => {
        const snap = mergedTiles.find((m) => m.tileId === id);
        if (!snap) return false;
        const k = `${id}::${snap.url || ""}`;
        if (screenshotRequestedKey.has(k)) return false;
        screenshotRequestedKey.add(k);
        return true;
      });
      if (targetId) {
        logActivity("VISION", `Requesting safe screenshot fallback for weak-DOM tile ${targetId}`);
        port.postMessage({ type: "CAPTURE_SOURCE_SCREENSHOT", tileId: targetId });
      }
    }

    if (res.activityLogEntry && res.activityLogEntry.details) {
      const verb =
        res.uiState === "INCOMPLETE" || res.type === "conflict" ? "ALERT" : "READ";
      logActivity(
        verb,
        `[${res.activityLogEntry.engine || "copilot"}] ${res.activityLogEntry.details}`
      );
    }

    // Honest UI States in HUD bar (never collapse 'not analyzed', 'all clear', and 'unreadable')
    const uiState = res.uiState || "";
    const findings = Array.isArray(res.findings) ? res.findings : [];
    if (uiState === "WATCHING") {
      setHudBadge("slate", "WATCHING");
      hudMessage.textContent = res.checkedSummary || "Watching workspace — no cross-source task inferred yet.";
    } else if (uiState === "CHECKED") {
      setHudBadge("green", "CHECKED — NOTHING TO FLAG");
      hudMessage.textContent = res.checkedSummary || "Checked active sources; no issues to flag.";
    } else if (uiState === "INCOMPLETE") {
      setHudBadge("red", "INCOMPLETE");
      hudMessage.textContent =
        (Array.isArray(res.limitations) && res.limitations[0]) ||
        res.checkedSummary ||
        "One or more relevant sources could not be read.";
    } else if (uiState === "PARTIAL") {
      setHudBadge("yellow", "PARTIAL READ");
      hudMessage.textContent =
        (Array.isArray(res.limitations) && res.limitations[0]) ||
        res.checkedSummary ||
        "Partial content extracted; conclusions are qualified.";
    } else if (findings.length > 0) {
      const top = findings[0];
      if (top.type === "CONFLICT" || top.severity === "critical") {
        setHudBadge("red", `${top.type} (${findings.length})`);
      } else if (top.type === "GAP" || top.severity === "warning") {
        setHudBadge("yellow", `${top.type} (${findings.length})`);
      } else {
        setHudBadge("green", `${top.type} (${findings.length})`);
      }
      hudMessage.textContent = `${top.title} — ${top.message}`;
    } else if (res.summary || res.message) {
      hudMessage.textContent = res.message || res.summary;
    }

    evaluateProactiveCopilot();

    // Proactive ElevenLabs voice alert only for high-value findings (never spam on WATCHING)
    const topFinding = findings[0];
    const spokenText = topFinding ? `${topFinding.title}. ${topFinding.message}` : "";
    if (
      voiceEnabled &&
      topFinding &&
      (topFinding.severity === "critical" || topFinding.type === "CONFLICT" || topFinding.type === "ANSWER" || isManual) &&
      spokenText &&
      spokenText !== lastSpokenMessage
    ) {
      lastSpokenMessage = spokenText;
      pendingSpeechText = spokenText.slice(0, 220);
      port.postMessage({ type: "SPEAK", text: pendingSpeechText });
    }
  } catch (_) {
    // Graceful offline fallback if local-helper (127.0.0.1:4310) is not running
    if (seq !== analyzeSeq) return;
    evaluateProactiveCopilot();
  }
}

function getTileIndexNumber(targetTileId) {
  if (!targetTileId) return null;
  let idx = 1;
  for (const id of tiles.keys()) {
    if (id === targetTileId) return idx;
    idx += 1;
  }
  return null;
}

function resolveInTileNudgeMeta(res) {
  if (!res || !res.type || res.type === "none") return { tileId: null, inTileText: "", inTileBtnLabel: "" };
  const p = res.payload || {};

  if (res.type === "autofill") {
    const tileId = p.tileId || null;
    const count = Array.isArray(p.fields) ? p.fields.length : 0;
    const rawSrc =
      (Array.isArray(p.sources) && p.sources[0]) ||
      (Array.isArray(res.activityLogEntry?.sources) && res.activityLogEntry.sources[0]) ||
      "Vault";
    const shortSrc = String(rawSrc).split(/[\\/]/).pop();
    const inTileText =
      count > 0 ? `💡 ${count} field${count === 1 ? "" : "s"} match ${shortSrc}` : `💡 ${res.message}`;
    return { tileId, inTileText, inTileBtnLabel: "Fill" };
  }

  if (res.type === "conflict") {
    const tileId =
      p.tileId ||
      p.checkinTileId ||
      p.arrivalTileId ||
      (Array.isArray(p.items) && p.items[0]?.tileId) ||
      focusedTileId ||
      Array.from(tiles.keys())[0] ||
      null;
    let inTileText = `⚠️ ${res.message}`;
    if (p.arrivalTileId && p.checkinTileId) {
      const otherId = tileId === p.checkinTileId ? p.arrivalTileId : p.checkinTileId;
      const otherNum = getTileIndexNumber(otherId);
      if (otherNum) {
        const timeDetail =
          p.arrivalTime && p.checkinCutoff ? ` (${p.arrivalTime} vs ${p.checkinCutoff})` : "";
        inTileText = `⚠️ Clashes with Tile #${otherNum}${timeDetail}`;
      }
    }
    const inTileBtnLabel = res.actionLabel && res.actionLabel.length <= 14 ? res.actionLabel : "Fix";
    return { tileId, inTileText, inTileBtnLabel };
  }

  if (res.type === "assisted_action") {
    const tileId = p.tileId || focusedTileId || null;
    const inTileBtnLabel = res.actionLabel && res.actionLabel.length <= 14 ? res.actionLabel : "Insert";
    return { tileId, inTileText: `💡 ${res.message}`, inTileBtnLabel };
  }

  if (res.type === "compare") {
    if (!res.actionLabel && !p.url && !p.bestTileId) {
      return { tileId: null, inTileText: "", inTileBtnLabel: "" };
    }
    const tileId =
      p.tileId || p.bestTileId || (tiles.size === 1 ? Array.from(tiles.keys())[0] : focusedTileId || null);
    let inTileText = `💡 ${res.message}`;
    let inTileBtnLabel = res.actionLabel && res.actionLabel.length <= 16 ? res.actionLabel : "Compare";
    if (p.bestTileId && p.savings) {
      inTileText = `💡 Best deal • Saves ₹${Number(p.savings).toLocaleString("en-IN")}`;
      inTileBtnLabel = "Focus";
    }
    return { tileId, inTileText, inTileBtnLabel };
  }

  return { tileId: p.tileId || null, inTileText: `💡 ${res.message}`, inTileBtnLabel: res.actionLabel || "Approve" };
}

function buildBannerFromAnalysis(res) {
  if (!res || !res.message || res.type === "none") return null;

  const nudgeMeta = resolveInTileNudgeMeta(res);
  const idSeed = `${res.type}:${res.message}:${nudgeMeta.tileId || res.payload?.tileId || ""}`;
  if (dismissedBanners.has(idSeed) || approvedBanners.has(idSeed)) return null;

  const sources = Array.isArray(res.activityLogEntry?.sources) && res.activityLogEntry.sources.length > 0
    ? res.activityLogEntry.sources.join(", ")
    : res.type.toUpperCase();

  let icon = ICONS.sparkles;
  let severity = "info";
  if (res.type === "conflict") {
    icon = ICONS.alertTriangle;
    severity = "warn";
  } else if (res.type === "autofill") {
    icon = ICONS.fileText;
  } else if (res.type === "compare") {
    icon = ICONS.shoppingBag;
  }

  let preview = res.summary || "Approve-only · Never auto-submits";
  if (res.type === "autofill" && Array.isArray(res.payload?.fields) && res.payload.fields.length > 0) {
    preview = res.payload.fields
      .map((f) => `${f.label || f.key || f.id}: ${f.value}`)
      .join(" • ");
  } else if (res.type === "assisted_action") {
    const drafted = res.payload?.value ?? res.payload?.text;
    if (drafted) preview = `Prompt: "${drafted}"`;
  }

  const hasApproveAction = Boolean(
    res.actionLabel ||
      res.type === "autofill" ||
      res.type === "assisted_action" ||
      res.payload?.url ||
      res.payload?.bestTileId ||
      res.payload?.arrivalTileId
  );

  return {
    id: idSeed,
    tileId: nudgeMeta.tileId,
    inTileText: nudgeMeta.inTileText,
    inTileBtnLabel: nudgeMeta.inTileBtnLabel,
    severity,
    sourceTag: `${icon}<span>${escapeHtml(sources)}</span>`,
    title: res.message,
    preview,
    hasApproveAction,
    approveLabel: res.actionLabel || "Approve",
    onApprove: () => {
      if (res.type === "autofill" && res.payload) {
        port.postMessage({
          type: "APPLY_FILL",
          tileId: res.payload.tileId,
          fields: res.payload.fields
        });
        logActivity(
          "FILLED",
          `Approved ${Array.isArray(res.payload.fields) ? res.payload.fields.length : 0} field(s) on ${
            res.payload.tileId
          }`
        );
        setHudBadge("green", "AUTOFILL APPROVED");
        hudMessage.textContent = "Injecting approved fields (never auto-submits)...";
      } else if (res.type === "assisted_action" && res.payload) {
        const drafted = res.payload.value ?? res.payload.text;
        if (drafted && navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(String(drafted)).catch(() => {});
        }
        port.postMessage({
          type: "ASSISTED_ACTION",
          ...res.payload
        });
        logActivity("FILLED", `Approved assisted action on ${res.payload.tileId || "tile"}`);
        setHudBadge("green", "ACTION APPROVED");
        hudMessage.textContent = drafted ? `Sent & copied: "${String(drafted).slice(0, 70)}..."` : "Executing user-approved assisted action...";
      } else if (res.type === "compare" && res.payload) {
        if (res.payload.url) {
          spawnTile(res.payload.url, currentDefaultMode);
        } else if (res.payload.bestTileId && tiles.has(res.payload.bestTileId)) {
          setFocusedTile(res.payload.bestTileId);
          tiles.get(res.payload.bestTileId)?.card.scrollIntoView({
            behavior: "smooth",
            block: "nearest",
            inline: "center"
          });
        }
      } else if (res.type === "conflict" && res.payload) {
        if (res.payload.url) {
          spawnTile(res.payload.url, currentDefaultMode);
        } else if (res.payload.arrivalTileId && tiles.has(res.payload.arrivalTileId)) {
          setFocusedTile(res.payload.arrivalTileId);
          tiles.get(res.payload.arrivalTileId)?.card.scrollIntoView({
            behavior: "smooth",
            block: "nearest",
            inline: "center"
          });
        }
      }
    }
  };
}

function getFallbackCopilotBanners() {
  if (tiles.size === 0) return [];

  const tileEntries = Array.from(tiles.values()).map((t) => {
    const ctx = tileContexts.get(t.id) || {};
    return {
      tileId: t.id,
      url: ctx.url || t.url || "",
      title: ctx.title || t.getDomain(t.url || ""),
      text: ctx.text || "",
      inputs: Array.isArray(ctx.inputs) ? ctx.inputs : []
    };
  });

  const banners = [];
  const doc = selectedLocalFile;

  // Offline local-doc autofill mapping onto tagged data-mc-id inputs
  if (doc && Array.isArray(doc.fields) && doc.fields.length > 0) {
    for (const t of tileEntries) {
      if (t.inputs.length === 0) continue;
      const matched = [];
      for (const inp of t.inputs) {
        if (!inp.id || (inp.value && String(inp.value).trim())) continue;
        const hay = `${inp.label || ""} ${inp.name || ""} ${inp.type || ""}`.toLowerCase();
        const fact = doc.fields.find((f) => {
          const candidates = Array.isArray(f.keys) ? f.keys : f.key ? [f.key] : [];
          return candidates.some((k) => hay.includes(String(k).toLowerCase()));
        });
        if (fact) {
          matched.push({ id: inp.id, label: inp.label || inp.name || inp.id, value: fact.value, source: doc.name });
        }
      }
      if (matched.length > 0) {
        const bannerId = `offline-autofill-${doc.name}-${t.tileId}`;
        banners.push({
          id: bannerId,
          tileId: t.tileId,
          inTileText: `💡 ${matched.length} field${matched.length > 1 ? "s" : ""} match ${doc.name}`,
          inTileBtnLabel: "Fill",
          severity: "info",
          sourceTag: `${ICONS.fileText}<span>${escapeHtml(doc.name)}</span>`,
          title: `Fill ${matched.length} field${matched.length > 1 ? "s" : ""} from ${doc.name}?`,
          preview: matched.map((m) => `${m.label}: ${m.value}`).join(" • "),
          hasApproveAction: true,
          approveLabel: `Fill ${matched.length} Field${matched.length > 1 ? "s" : ""}`,
          onApprove: () => {
            port.postMessage({
              type: "APPLY_FILL",
              tileId: t.tileId,
              fields: matched
            });
            logActivity("FILLED", `Approved ${matched.length} field(s) from ${doc.name} → ${t.title}`);
          }
        });
        break;
      }
    }
  }

  return banners.filter((b) => !dismissedBanners.has(b.id) && !approvedBanners.has(b.id));
}

function renderInTileNudges(banners) {
  for (const tile of tiles.values()) {
    if (tile.nudgeSlot) {
      tile.nudgeSlot.innerHTML = "";
      tile.nudgeSlot.classList.add("hidden");
    }
  }

  for (const banner of banners) {
    if (!banner.tileId || !tiles.has(banner.tileId)) continue;
    const tile = tiles.get(banner.tileId);
    if (!tile || !tile.nudgeSlot) continue;

    const pill = document.createElement("div");
    pill.className = `tile-nudge-pill${banner.severity === "warn" ? " warn" : ""}`;
    pill.title = banner.preview || banner.title || "";

    const actionBtnHtml = banner.hasApproveAction
      ? `<button type="button" class="tile-nudge-action-btn">${escapeHtml(
          banner.inTileBtnLabel || banner.approveLabel || "Approve"
        )}</button>`
      : "";

    pill.innerHTML = `
      <span class="tile-nudge-text">${escapeHtml(banner.inTileText || banner.title)}</span>
      ${actionBtnHtml}
      <button type="button" class="tile-nudge-dismiss-btn" title="Dismiss nudge" aria-label="Dismiss nudge">${ICONS.x}</button>
    `;

    ["pointerdown", "mousedown", "click"].forEach((evt) => {
      pill.addEventListener(evt, (e) => e.stopPropagation());
    });

    const actBtn = pill.querySelector(".tile-nudge-action-btn");
    if (actBtn) {
      actBtn.onclick = (e) => {
        e.stopPropagation();
        approvedBanners.add(banner.id);
        banner.onApprove();
        evaluateProactiveCopilot();
      };
    }

    const dismissBtn = pill.querySelector(".tile-nudge-dismiss-btn");
    if (dismissBtn) {
      dismissBtn.onclick = (e) => {
        e.stopPropagation();
        dismissedBanners.add(banner.id);
        evaluateProactiveCopilot();
      };
    }

    tile.nudgeSlot.appendChild(pill);
    tile.nudgeSlot.classList.remove("hidden");
  }
}

function buildV2BannersFromAnalysis(res) {
  if (!res || res.version !== 2 || !Array.isArray(res.findings) || res.findings.length === 0) {
    return [];
  }

  const out = [];
  for (const f of res.findings) {
    const idSeed = `v2:${f.type}:${f.title}:${f.groupId || ""}`;
    if (dismissedBanners.has(idSeed) || approvedBanners.has(idSeed)) continue;

    const act = f.action || null;
    const targetTileId =
      (act && act.tileId && tiles.has(act.tileId) && act.tileId) ||
      (Array.isArray(f.evidence) &&
        f.evidence.find((e) => e.source_id && tiles.has(e.source_id))?.source_id) ||
      null;

    let icon = ICONS.sparkles;
    let severityClass = "info";
    if (f.severity === "critical" || f.type === "CONFLICT") {
      icon = ICONS.alertTriangle;
      severityClass = "critical";
    } else if (f.severity === "warning" || f.type === "GAP") {
      icon = ICONS.alertTriangle;
      severityClass = "warn";
    } else if (f.type === "NEXT_STEP") {
      icon = ICONS.fileText;
    }

    const evList = Array.isArray(f.evidence) ? f.evidence : [];
    const hasApproveAction = Boolean(act && act.kind);
    const approveLabel = act?.label || "Approve";
    const inTilePrefix = f.type === "CONFLICT" ? "⚠️" : f.type === "GAP" ? "🔎" : "💡";

    out.push({
      id: idSeed,
      tileId: targetTileId,
      inTileText: `${inTilePrefix} ${f.title}`,
      inTileBtnLabel: approveLabel.length <= 16 ? approveLabel : "Approve",
      severity: severityClass,
      sourceTag: `${icon}<span>${escapeHtml(f.type)}</span>`,
      title: f.title,
      preview: f.message,
      reason: f.reason || "",
      qualification: f.qualification || "",
      evidence: evList,
      hasApproveAction,
      approveLabel,
      onApprove: () => {
        if (!act) return;
        if (act.kind === "fill" && act.tileId && Array.isArray(act.fields)) {
          port.postMessage({ type: "APPLY_FILL", tileId: act.tileId, fields: act.fields });
          logActivity("FILLED", `Approved ${act.fields.length} field(s) on ${act.tileId}`);
          setHudBadge("green", "AUTOFILL APPROVED");
          hudMessage.textContent = "Injecting approved fields (never auto-submits)...";
        } else if (act.kind === "prompt" && act.tileId && act.value) {
          if (navigator.clipboard && navigator.clipboard.writeText) {
            navigator.clipboard.writeText(String(act.value)).catch(() => {});
          }
          port.postMessage({ type: "ASSISTED_ACTION", tileId: act.tileId, value: act.value, text: act.value });
          logActivity("FILLED", `Approved drafted prompt on ${act.tileId}`);
          setHudBadge("green", "PROMPT SENT");
          hudMessage.textContent = `Inserted & copied prompt: "${String(act.value).slice(0, 70)}..."`;
        } else if (act.kind === "focus" && act.tileId && tiles.has(act.tileId)) {
          setFocusedTile(act.tileId);
          tiles.get(act.tileId)?.card.scrollIntoView({ behavior: "smooth", block: "nearest", inline: "center" });
        }
      }
    });
  }
  return out;
}

function evaluateProactiveCopilot() {
  updateCheckoutFlashPill();
  if (!copilotBanners) return;

  let banners = [];
  if (latestAnalysis && latestAnalysis.version === 2) {
    banners = buildV2BannersFromAnalysis(latestAnalysis);
  } else {
    const primaryBanner = buildBannerFromAnalysis(latestAnalysis);
    if (primaryBanner) {
      banners.push(primaryBanner);
    } else {
      banners.push(...getFallbackCopilotBanners());
    }
  }

  renderInTileNudges(banners.slice(0, 2));
  copilotBanners.innerHTML = "";

  // Render inspectable source readability & ignored-source transparency strip when V2 analysis is present
  if (latestAnalysis && latestAnalysis.version === 2 && Array.isArray(latestAnalysis.sources) && latestAnalysis.sources.length > 0) {
    const notable = latestAnalysis.sources.filter(
      (s) =>
        s.status === "INCLUDED" ||
        s.readability?.status === "UNREADABLE" ||
        s.readability?.status === "PARTIAL" ||
        s.kind === "tab"
    );
    if (notable.length > 0) {
      const strip = document.createElement("div");
      strip.className = "v2-sources-strip";
      const stateLabel = latestAnalysis.uiState === "CHECKED" ? "CHECKED — NOTHING TO FLAG" : latestAnalysis.uiState || "WATCHING";
      strip.innerHTML = `<span style="font-weight:700;color:var(--slate-ink);">${escapeHtml(stateLabel)}:</span>`;
      for (const s of notable.slice(0, 8)) {
        const readSt = s.readability?.status || "READABLE";
        const chip = document.createElement("span");
        let cls = "v2-source-chip";
        let tag = s.role || "SOURCE";
        if (readSt === "UNREADABLE") {
          cls += " unreadable";
          tag = `UNREADABLE (${s.readability?.failureReason || "blocked"})`;
        } else if (readSt === "PARTIAL") {
          cls += " partial";
          tag = `PARTIAL (${s.readability?.method || "partial"})`;
        } else if (s.status === "IGNORED") {
          cls += " ignored";
          tag = "IGNORED";
        }
        chip.className = cls;
        chip.title = `${s.title} • Role: ${s.role} • Readability: ${readSt} (${s.readability?.method || "NONE"})`;
        const shortName = s.title.length > 24 ? s.title.slice(0, 24) + "…" : s.title;
        chip.textContent = `${shortName} · ${tag}`;
        strip.appendChild(chip);
      }
      copilotBanners.appendChild(strip);
    }
  }

  for (const banner of banners) {
    const el = document.createElement("div");
    el.className = `copilot-banner${banner.severity === "critical" ? " critical" : banner.severity === "warn" ? " warn" : ""}`;
    const approveBtnHtml = banner.hasApproveAction
      ? `<button type="button" class="banner-approve-btn">${ICONS.check}<span>${escapeHtml(
          banner.approveLabel || "Approve"
        )}</span></button>`
      : "";

    const qualHtml = banner.qualification
      ? `<div class="banner-qual">⚠️ ${escapeHtml(banner.qualification)}</div>`
      : "";

    let evidenceHtml = "";
    if (Array.isArray(banner.evidence) && banner.evidence.length > 0) {
      const items = banner.evidence
        .map((ev) => {
          const pageInfo = ev.page_number ? ` p.${ev.page_number}` : "";
          const methodInfo = ev.read_method && ev.read_method !== "DOM" ? ` [${ev.read_method}]` : "";
          return `<div class="banner-evidence-item"><span class="banner-evidence-src">${escapeHtml(
            ev.source_title || ev.source_id
          )}${escapeHtml(pageInfo)}${escapeHtml(methodInfo)}:</span> “${escapeHtml(ev.quote)}”</div>`;
        })
        .join("");
      evidenceHtml = `<details class="banner-evidence"><summary>Verified evidence (${banner.evidence.length})</summary><div class="banner-evidence-list">${items}</div></details>`;
    }

    el.innerHTML = `
      <div class="banner-main">
        <div class="banner-head">
          <span class="banner-source-tag">${banner.sourceTag}</span>
          <span class="banner-title">${escapeHtml(banner.title)}</span>
        </div>
        <div class="banner-preview">${escapeHtml(banner.preview)}</div>
        ${qualHtml}
        ${evidenceHtml}
      </div>
      <div class="banner-actions">
        ${approveBtnHtml}
        <button type="button" class="banner-chat-btn" title="Continue discussing this in the Side Chat">💬 Discuss</button>
        <button type="button" class="banner-dismiss-btn">${ICONS.x}<span>Dismiss</span></button>
      </div>
    `;

    const approveBtn = el.querySelector(".banner-approve-btn");
    if (approveBtn) {
      approveBtn.onclick = () => {
        approvedBanners.add(banner.id);
        banner.onApprove();
        evaluateProactiveCopilot();
      };
    }
    const discussBtn = el.querySelector(".banner-chat-btn");
    if (discussBtn) {
      discussBtn.onclick = () => {
        if (typeof openChatWithPrompt === "function") {
          openChatWithPrompt(`Let's discuss "${banner.title}" in detail and what I should do next.`);
        }
      };
    }
    el.querySelector(".banner-dismiss-btn").onclick = () => {
      dismissedBanners.add(banner.id);
      const tid = latestAnalysis?.activeTaskContext?.taskId;
      if (tid) {
        fetch(`${HELPER_BASE_URL}/task/feedback`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ taskId: tid, kind: "dismiss_action", actionTitle: banner.title, actionKind: "finding" })
        }).catch(() => {});
      }
      evaluateProactiveCopilot();
    };

    copilotBanners.appendChild(el);
  }
  syncSuggestionsMinimizeUI(banners.length);
  syncCopilotDockVisibility();
}

let suggestionsMinimized = false;
const toggleSuggestionsBtn = document.getElementById("toggleSuggestionsBtn");

function syncSuggestionsMinimizeUI(findingsCount = 0) {
  if (!copilotBanners) return;
  const hasContent = copilotBanners.children.length > 0;
  const collapsed = suggestionsMinimized || !hasContent;
  copilotBanners.classList.toggle("minimized", collapsed);
  if (copilotDock) {
    copilotDock.classList.toggle("collapsed", collapsed);
  }
  if (toggleSuggestionsBtn) {
    toggleSuggestionsBtn.classList.toggle("hidden", !hasContent);
    toggleSuggestionsBtn.classList.toggle("has-items", hasContent && suggestionsMinimized);
    toggleSuggestionsBtn.setAttribute("aria-expanded", String(!collapsed));
    const badge = findingsCount > 0 ? ` (${findingsCount})` : "";
    toggleSuggestionsBtn.textContent = collapsed ? `▴ Show Findings${badge}` : `▾ Hide Findings${badge}`;
  }
}

if (toggleSuggestionsBtn) {
  toggleSuggestionsBtn.onclick = () => {
    suggestionsMinimized = !suggestionsMinimized;
    const count = Array.isArray(latestAnalysis?.findings) ? latestAnalysis.findings.length : 0;
    syncSuggestionsMinimizeUI(count);
    // Immediately reclaim or adjust vertical tile space
    requestAnimationFrame(() => layoutEqualWidths(false));
  };
}

// Horizontal wheel panning ONLY on empty canvas backdrop (never steals wheel events inside a tile card!)
if (viewportStage) {
  viewportStage.addEventListener(
    "wheel",
    (e) => {
      if (e.target.closest(".tile-card")) return;
      if (Math.abs(e.deltaY) > Math.abs(e.deltaX) && viewportStage.scrollWidth > viewportStage.clientWidth) {
        viewportStage.scrollLeft += e.deltaY;
        e.preventDefault();
      }
    },
    { passive: false }
  );
}

// Port Message Listener
port.onMessage.addListener((m) => {
  if (m.type === "FRAME") {
    const tile = tiles.get(m.tileId);
    if (tile) {
      tile.renderFrame(m.data, m.metadata, m.sessionId);
    }
  }

  if (m.type === "TILE_READY") {
    let tile = tiles.get(m.tileId);
    if (!tile && tiles.size < MAX_TILES) {
      tile = new TileInstance(m.tileId, m.url || "about:blank", m.mode || currentDefaultMode);
      tiles.set(m.tileId, tile);
      tilesContainer.appendChild(tile.card);
      refreshTileIndices();
      updateUIState();
      setFocusedTile(m.tileId);
      layoutEqualWidths(false);
    }
    if (tile) {
      tile.tabId = m.tabId;
      tile.url = m.url || tile.url;
      tile.titleEl.textContent = tile.getDomain(tile.url);
      tile.titleEl.title = tile.url;
      tile.loader.style.display = "none";
      tile.setTileStatus("loading");
      tile.updateDragChips();
      renderTileRail();
      if (focusedTileId === m.tileId) {
        tile.canvas.focus({ preventScroll: true });
      }
      evaluateProactiveCopilot();
    }
  }

  if (m.type === "TILE_LOADING") {
    const tile = tiles.get(m.tileId);
    if (tile && tile.tileState !== "error" && tile.tileState !== "disconnected") {
      tile.setTileStatus("loading");
    }
  }

  if (m.type === "TILE_LOAD_COMPLETE") {
    const tile = tiles.get(m.tileId);
    if (tile && tile.tileState !== "error" && tile.tileState !== "disconnected") {
      tile.setTileStatus("live");
    }
  }

  if (m.type === "TILE_NAV_ERROR") {
    const tile = tiles.get(m.tileId);
    if (tile) {
      tile.loader.style.display = "none";
      tile.setTileStatus("error", m.errorText || "Page failed to load");
      logActivity("ALERT", `Navigation failed on ${tile.getDomain(m.url || tile.url)} (${m.errorText || "error"})`);
    }
  }

  if (m.type === "TILE_DISCONNECTED") {
    const tile = tiles.get(m.tileId);
    if (tile) {
      tile.loader.style.display = "none";
      const reasonText =
        m.reason === "tab_closed"
          ? "Backing Chrome tab was closed."
          : m.reason === "canceled_by_user"
          ? "Debugger detached by user."
          : `Live connection detached (${m.reason || "detached"}).`;
      tile.setTileStatus("disconnected", reasonText);
      logActivity("ALERT", `Tile disconnected: ${tile.getDomain(tile.url)} (${m.reason || "detached"})`);
    }
  }

  if (m.type === "ERROR" && m.tileId) {
    const tile = tiles.get(m.tileId);
    if (tile) {
      tile.loader.style.display = "none";
      tile.setTileStatus("error", m.error || "Could not start live tile");
    }
  }

  if (m.type === "TILES_SNAPSHOT" && Array.isArray(m.tiles)) {
    for (const snap of m.tiles) {
      tileContexts.set(snap.tileId, {
        url: snap.url || "",
        title: snap.title || "",
        text: snap.text || "",
        inputs: Array.isArray(snap.inputs) ? snap.inputs : [],
        actions: Array.isArray(snap.actions) ? snap.actions : []
      });
      const tile = tiles.get(snap.tileId);
      if (tile) {
        if (snap.url) {
          tile.url = snap.url;
          tile.titleEl.textContent = tile.getDomain(snap.url);
          tile.titleEl.title = snap.url;
        }
        tile.updateDragChips();
      }
    }
    renderTileRail();
    const totalInputs = m.tiles.reduce((acc, s) => acc + (Array.isArray(s.inputs) ? s.inputs.length : 0), 0);
    logActivity(
      "READ",
      `Snapshot across ${m.tiles.length} tile${m.tiles.length === 1 ? "" : "s"} (${totalInputs} safe input${
        totalInputs === 1 ? "" : "s"
      } tagged)`
    );
    analyzeTilesSnapshot(m.tiles);
  }

  if (m.type === "FILE_CHOOSER_OPENED") {
    pendingFileChooser = {
      tileId: m.tileId,
      backendNodeId: m.backendNodeId,
      mode: m.mode
    };
    const tile = tiles.get(m.tileId);
    const domain = tile ? tile.getDomain(tile.url) : m.tileId;
    logActivity("ALERT", `File upload intercepted on ${domain} — opened Safe-Folder Search`);
    openFileSearchModal();
  }

  if (m.type === "UPLOAD_RESULT") {
    const tile = tiles.get(m.tileId);
    const domain = tile ? tile.getDomain(tile.url) : "tile";
    if (m.ok) {
      logActivity("FILLED", `Uploaded Safe-Folder file into ${domain}`);
      setHudBadge("green", "FILE UPLOADED");
      hudMessage.textContent = `Uploaded selected file into ${domain} (never auto-submits).`;
    } else {
      logActivity("ALERT", `Could not attach file input on ${domain}`);
      setHudBadge("red", "UPLOAD FAILED");
      hudMessage.textContent = `File input was no longer open on ${domain}. Click upload again to retry.`;
    }
    syncCopilotDockVisibility();
  }

  if (m.type === "PAYMENT_DETECTED") {
    paymentDetectedTiles.set(m.tileId, m.url || "");
    activeCheckoutTileId = m.tileId;
    const tile = tiles.get(m.tileId);
    const domain = tile ? tile.getDomain(m.url || tile.url) : getDomainBadge(m.url || "");
    if (checkoutFlashBtn) {
      checkoutFlashBtn.innerHTML = `<span>🔒 Pay on Official Tab • ${escapeHtml(domain)}</span>`;
      checkoutFlashBtn.classList.remove("hidden");
    }
    logActivity("ALERT", `Payment gate detected on ${domain} — flashing Official Tab button`);
    setHudBadge("yellow", "PAYMENT GATE");
    hudMessage.textContent = `Payment page detected on ${domain}. Click "🔒 Pay on Official Tab" to finish securely.`;
    syncCopilotDockVisibility();
  }

  if (m.type === "FILL_RESULT") {
    const tile = tiles.get(m.tileId);
    const domain = tile ? tile.getDomain(tile.url) : "tab";
    const filledCount = Array.isArray(m.results)
      ? m.results.filter((r) => r && r.ok).length
      : Number(m.filledCount || 0);

    if (filledCount > 0) {
      logActivity("FILLED", `Injected ${filledCount} field${filledCount === 1 ? "" : "s"} on ${domain}`);
    }
    setHudBadge("green", "AUTOFILL COMPLETE");
    hudMessage.textContent =
      filledCount > 0
        ? `Populated ${filledCount} field${filledCount === 1 ? "" : "s"} on ${domain} (awaiting your review).`
        : "Approved fill sent; no matching open inputs found on this view.";
    syncCopilotDockVisibility();
  }

  if (m.type === "ASSISTED_ACTION_RESULT") {
    const tile = tiles.get(m.tileId);
    const domain = tile ? tile.getDomain(tile.url) : "tab";
    if (m.ok) {
      logActivity("FILLED", `Completed user-approved assisted action on ${domain}`);
      setHudBadge("green", "ACTION COMPLETE");
      hudMessage.textContent = `Completed assisted action on ${domain}.`;
    } else {
      logActivity("ALERT", `Assisted action target not found on ${domain}`);
      setHudBadge("yellow", "ACTION SKIPPED");
      hudMessage.textContent = `Target element changed on ${domain}; review the tile directly.`;
    }
    syncCopilotDockVisibility();
  }

  if (m.type === "SPEAK_RESULT") {
    if (!m.ok && m.reason !== "muted" && voiceEnabled && pendingSpeechText) {
      speakWithWebSpeechFallback(pendingSpeechText);
    }
    pendingSpeechText = "";
  }

  if (m.type === "VOICE_STATE") {
    voiceEnabled = Boolean(m.enabled);
    if (!voiceEnabled && typeof window !== "undefined" && "speechSynthesis" in window) {
      try {
        window.speechSynthesis.cancel();
      } catch (_) {}
    }
    renderVoiceToggleState();
    logActivity("READ", voiceEnabled ? "Voice alerts enabled" : "Voice alerts muted");
  }

  if (m.type === "VIEWPORT_UPDATED") {
    const tile = tiles.get(m.tileId);
    if (tile) {
      tile.loader.style.display = "none";
    }
  }

  if (m.type === "SOURCE_SCREENSHOT_RESULT" && m.tileId) {
    if (m.ok && m.data) {
      const tile = tiles.get(m.tileId);
      sourceScreenshotCache.set(m.tileId, { url: tile ? tile.url : "", data: m.data });
      logActivity("VISION", `Captured safe screenshot for ${m.tileId} — re-running Agent 1 + Agent 2`);
      pendingManualAnalyze = true;
      analyzeTilesSnapshot(lastMergedSnapshots);
    } else {
      logActivity("VISION", `Screenshot skipped for ${m.tileId} (${m.reason || "unavailable"})`);
    }
  }

  if (m.type === "TILE_LOAD_COMPLETE" && m.tileId) {
    if (pendingSearchAssists.has(m.tileId)) {
      // Allow 900ms for SPA search widgets to hydrate before inspecting editable fields
      setTimeout(() => triggerPendingSearchAssist(m.tileId), 900);
    }
  }

  if (m.type === "ASSIST_SEARCH_RESULT" && m.tileId) {
    const filled = Array.isArray(m.filled) ? m.filled : [];
    const manual = Array.isArray(m.manualRequired) ? m.manualRequired : [];
    const lines = [];
    const siteLabel = m.siteName || "the opened site";

    if (m.blockedReason) {
      lines.push(`⚠️ ${siteLabel} opened, but ${m.blockedReason}`);
    }
    if (filled.length > 0) {
      lines.push(
        `Populated on ${siteLabel} (not submitted):\n` +
          filled.map((f) => `• ${f.key}: ${f.value}`).join("\n")
      );
    }
    if (manual.length > 0) {
      lines.push(
        `Needs manual selection on ${siteLabel}:\n` +
          manual.map((f) => `• ${f.key} (${f.value}) — ${f.reason}`).join("\n")
      );
    }
    if (filled.length > 0 || manual.length > 0) {
      lines.push("Next step: Review the fields on the tile and click Search yourself when ready (MirrorCanvas never auto-submits or books).");
      appendChatMessage("assistant", lines.join("\n\n"));
      logActivity(
        "ASSIST",
        `${siteLabel}: populated ${filled.length} field(s), ${manual.length} require manual entry`
      );
    }
  }

  if (m.type === "ERROR") {
    const tile = tiles.get(m.tileId);
    if (tile) {
      tile.loader.innerHTML = `<p style="color:#ef4444;">Error: ${escapeHtml(m.error)}</p>`;
    }
  }
});

// Omni Bar & Preset Handlers
urlInput.addEventListener("input", () => {
  renderOmniSuggestions(urlInput.value);
});

urlInput.addEventListener("focus", () => {
  if (urlInput.value.trim()) {
    renderOmniSuggestions(urlInput.value);
  }
});

// ============================================================
// SIDE CHATBOT INTERFACE (FLOW 1 BOARD CONTEXT + FLOW 2 CLARIFICATION)
// ============================================================
const chatSidebar = document.getElementById("chatSidebar");
const toggleChatBtn = document.getElementById("toggleChatBtn");
const closeChatBtn = document.getElementById("closeChatBtn");
const chatNewBtn = document.getElementById("chatNewBtn");
const chatModePill = document.getElementById("chatModePill");
const chatHypothesisBar = document.getElementById("chatHypothesisBar");
const chatHypothesisText = document.getElementById("chatHypothesisText");
const chatTripCard = document.getElementById("chatTripCard");
const chatEditHypothesisBtn = document.getElementById("chatEditHypothesisBtn");
const chatRejectHypothesisBtn = document.getElementById("chatRejectHypothesisBtn");
const chatMessages = document.getElementById("chatMessages");
const chatForm = document.getElementById("chatForm");
const chatInput = document.getElementById("chatInput");
const chatSendBtn = document.getElementById("chatSendBtn");

let chatOpen = false;
let activeChatTaskId = null;
let chatInFlight = false;
const pendingSearchAssists = new Map(); // tileId -> { siteName, url, searchParams, triggered, fallbackTimer }

function triggerPendingSearchAssist(tileId) {
  const pending = pendingSearchAssists.get(tileId);
  if (!pending || pending.triggered) return;
  pending.triggered = true;
  if (pending.fallbackTimer) clearTimeout(pending.fallbackTimer);
  pendingSearchAssists.delete(tileId);

  const hasParams = pending.searchParams && Object.keys(pending.searchParams).length > 0;
  if (!hasParams) return;

  port.postMessage({
    type: "ASSIST_SEARCH_FORM",
    tileId,
    siteName: pending.siteName,
    searchParams: pending.searchParams
  });
}

function setChatSidebarOpen(open) {
  chatOpen = Boolean(open);
  if (chatSidebar) chatSidebar.classList.toggle("collapsed", !chatOpen);
  if (toggleChatBtn) {
    toggleChatBtn.classList.toggle("active", chatOpen);
    toggleChatBtn.setAttribute("aria-expanded", String(chatOpen));
  }
  if (chatOpen && chatInput) {
    setTimeout(() => chatInput.focus(), 120);
  }
}

if (toggleChatBtn) {
  toggleChatBtn.onclick = () => setChatSidebarOpen(!chatOpen);
}
if (closeChatBtn) {
  closeChatBtn.onclick = () => setChatSidebarOpen(false);
}

function updateChatHypothesisBar(hypothesis, taskId) {
  if (taskId) activeChatTaskId = taskId;
  if (!chatHypothesisBar || !chatHypothesisText) return;
  const clean = String(hypothesis || "").trim();
  if (!clean) {
    chatHypothesisBar.classList.add("hidden");
    return;
  }
  chatHypothesisText.innerHTML = `<b>Working goal:</b> ${escapeHtml(clean)}`;
  chatHypothesisBar.classList.remove("hidden");
}

function updateChatTripCard(taskContext) {
  if (!chatTripCard) return;
  const st = taskContext && taskContext.structuredState ? taskContext.structuredState : null;
  const p = st && st.parameters ? st.parameters : null;
  if (!st || !p || (st.domain !== "travel" && !p.destination && !p.origin)) {
    chatTripCard.classList.add("hidden");
    chatTripCard.innerHTML = "";
    return;
  }

  const route = p.origin && p.destination
    ? `${p.origin} → ${p.destination}`
    : p.destination || p.origin || "Active Trip";
  const startDate = p.departureDate || p.checkInDate || "";
  const endDate = p.returnDate || p.checkOutDate || "";
  const dates = startDate && endDate ? `${startDate} – ${endDate}` : startDate || endDate || "Dates pending";

  const pills = [];
  if (st.flights && st.flights.selected) {
    pills.push(`<span class="trip-pill confirmed" title="Selected flight (${escapeHtml(st.flights.selected.sourceTitle || "user")})">✈ ${escapeHtml(st.flights.selected.label)}</span>`);
  } else if (st.flights && Array.isArray(st.flights.shortlisted) && st.flights.shortlisted.length > 0) {
    pills.push(`<span class="trip-pill inferred">✈ ${st.flights.shortlisted.length} flight shortlisted</span>`);
  }
  if (st.hotels && st.hotels.selected) {
    pills.push(`<span class="trip-pill confirmed" title="Selected hotel (${escapeHtml(st.hotels.selected.sourceTitle || "user")})">🏨 ${escapeHtml(st.hotels.selected.label)}</span>`);
  } else if (st.hotels && Array.isArray(st.hotels.shortlisted) && st.hotels.shortlisted.length > 0) {
    pills.push(`<span class="trip-pill inferred">🏨 ${st.hotels.shortlisted.length} hotel shortlisted</span>`);
  }
  if (Array.isArray(st.itinerary) && st.itinerary.length > 0) {
    pills.push(`<span class="trip-pill confirmed">📍 ${st.itinerary.length} place${st.itinerary.length === 1 ? "" : "s"}</span>`);
  }
  for (const c of (st.confirmed || []).slice(0, 3)) {
    if (c.key === "origin" || c.key === "destination" || c.key === "departureDate" || c.key === "returnDate") continue;
    pills.push(`<span class="trip-pill confirmed" title="Confirmed (${escapeHtml(c.sourceTitle || c.sourceId)})">✓ ${escapeHtml(c.key)}: ${escapeHtml(c.value)}</span>`);
  }
  for (const inf of (st.inferred || []).slice(0, 2)) {
    pills.push(`<span class="trip-pill inferred" title="${escapeHtml(inf.note || "Assumed/inferred")}">~ ${escapeHtml(inf.key)}: ${escapeHtml(inf.value)} (assumed)</span>`);
  }
  for (const unv of (st.unverified || []).slice(0, 2)) {
    const label = typeof unv === "string" ? unv : unv.text;
    if (label) {
      pills.push(`<span class="trip-pill unverified">? ${escapeHtml(label)}</span>`);
    }
  }

  chatTripCard.innerHTML = `
    <div class="chat-trip-header">
      <span class="chat-trip-route">🧭 ${escapeHtml(route)}</span>
      <span class="chat-trip-dates">${escapeHtml(dates)}</span>
    </div>
    ${pills.length ? `<div class="chat-trip-pills">${pills.join("")}</div>` : ""}
  `;
  chatTripCard.classList.remove("hidden");
}

function appendChatMessage(role, text, extras = {}) {
  if (!chatMessages) return null;
  const wrap = document.createElement("div");
  wrap.className = `chat-msg ${role === "user" ? "user" : "assistant"}`;

  const bubble = document.createElement("div");
  bubble.className = "chat-msg-bubble";
  bubble.textContent = String(text || "");
  wrap.appendChild(bubble);

  // Quick-reply chips (e.g., clarifying question options)
  if (Array.isArray(extras.quickReplies) && extras.quickReplies.length > 0) {
    const row = document.createElement("div");
    row.className = "chat-quick-replies";
    for (const qr of extras.quickReplies) {
      const chip = document.createElement("button");
      chip.type = "button";
      chip.className = "chat-quick-chip";
      chip.textContent = qr;
      chip.onclick = () => {
        row.remove();
        sendChatMessage(qr);
      };
      row.appendChild(chip);
    }
    wrap.appendChild(row);
  }

  // Approval-gated Verified External Sources (NEVER auto-opened!)
  if (Array.isArray(extras.proposedSources) && extras.proposedSources.length > 0) {
    const box = document.createElement("div");
    box.className = "chat-sources-box";

    const head = document.createElement("div");
    head.className = "chat-sources-head";
    head.innerHTML = `<span>Suggested sources (${extras.proposedSources.length}) · Approve to open</span>`;

    if (extras.proposedSources.length > 1) {
      const openAll = document.createElement("button");
      openAll.type = "button";
      openAll.className = "chat-source-open-btn";
      openAll.textContent = "Approve & Open All";
      openAll.onclick = () => {
        openAll.disabled = true;
        openAll.classList.add("opened");
        openAll.textContent = "Opened";
        extras.proposedSources.forEach((src, i) => {
          setTimeout(() => {
            spawnTile(src.url, currentDefaultMode);
            if (activeChatTaskId) {
              fetch(`${HELPER_BASE_URL}/task/feedback`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ taskId: activeChatTaskId, kind: "approve_action", actionTitle: src.label, actionKind: "open_sources" })
              }).catch(() => {});
            }
          }, i * 160);
        });
        box.querySelectorAll(".chat-source-open-btn").forEach((b) => {
          b.disabled = true;
          b.classList.add("opened");
          b.textContent = "Opened";
        });
        logActivity("BOARD", `User approved opening ${extras.proposedSources.length} verified source(s)`);
      };
      head.appendChild(openAll);
    }
    box.appendChild(head);

    for (const src of extras.proposedSources) {
      const row = document.createElement("div");
      row.className = "chat-source-row";
      row.innerHTML = `
        <div class="chat-source-meta">
          <div class="chat-source-label">${escapeHtml(src.label)}</div>
          <div class="chat-source-why">${escapeHtml(src.why || "")}</div>
        </div>
        <button type="button" class="chat-source-open-btn">+ Open</button>
      `;
      const btn = row.querySelector(".chat-source-open-btn");
      btn.onclick = () => {
        btn.disabled = true;
        btn.classList.add("opened");
        btn.textContent = "Opened";
        spawnTile(src.url, currentDefaultMode);
        logActivity("BOARD", `User approved opening "${src.label}"`);
        if (activeChatTaskId) {
          fetch(`${HELPER_BASE_URL}/task/feedback`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ taskId: activeChatTaskId, kind: "approve_action", actionTitle: src.label, actionKind: "open_sources" })
          }).catch(() => {});
        }
      };
      box.appendChild(row);
    }
    wrap.appendChild(box);
  }

  chatMessages.appendChild(wrap);
  chatMessages.scrollTop = chatMessages.scrollHeight;
  return wrap;
}

function buildCurrentBoardSnapshotsForChat() {
  const out = [];
  for (const [tId, tile] of tiles.entries()) {
    const snap = lastMergedSnapshots.find((s) => s.tileId === tId) || tileContexts.get(tId) || {};
    if (tile.isLocalDoc) {
      let docName = "Vault Document";
      try {
        docName = new URL(tile.url).searchParams.get("name") || docName;
      } catch (_) {}
      const pageState = vaultDocPageState.get(docName);
      out.push({
        tileId: tId,
        url: tile.url,
        isLocalDoc: true,
        focused: tId === focusedTileId,
        title: `Open Document: ${docName}`,
        text: (pageState && pageState.text ? pageState.text : snap.text || "").slice(0, 4000),
        inputs: [],
        actions: []
      });
      continue;
    }
    out.push({
      tileId: tId,
      url: snap.url || tile.url || "",
      title: snap.title || tile.getDomain(tile.url || ""),
      text: snap.text || "",
      blocks: Array.isArray(snap.blocks) ? snap.blocks : undefined,
      structuredData: Array.isArray(snap.structuredData) ? snap.structuredData : undefined,
      structuredTypes: Array.isArray(snap.structuredTypes) ? snap.structuredTypes : undefined,
      selectedText: snap.selectedText || "",
      domHints: snap.domHints || undefined,
      inputs: Array.isArray(snap.inputs) ? snap.inputs : [],
      actions: Array.isArray(snap.actions) ? snap.actions : [],
      focused: tId === focusedTileId
    });
  }
  return out;
}

async function sendChatMessage(rawText) {
  const msg = String(rawText || "").trim();
  if (!msg || chatInFlight) return;

  setChatSidebarOpen(true);
  currentGoal = msg;
  dismissedBanners.clear();
  appendChatMessage("user", msg);

  if (chatInput) chatInput.value = "";
  chatInFlight = true;
  if (chatSendBtn) chatSendBtn.disabled = true;
  if (chatModePill) chatModePill.textContent = tiles.size > 0 ? "Analyzing board..." : "Thinking...";

  const thinkingEl = appendChatMessage(
    "assistant",
    tiles.size > 0
      ? "Reading your open tabs & Vault documents..."
      : "Thinking through your goal..."
  );

  try {
    const boardTiles = buildCurrentBoardSnapshotsForChat();
    const resp = await fetch(`${HELPER_BASE_URL}/goal/converse`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        message: msg,
        tiles: boardTiles,
        taskId: activeChatTaskId || latestAnalysis?.activeTaskContext?.taskId || null,
        approvedDocsOnly: true
      })
    });
    if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
    const data = await resp.json();

    if (thinkingEl) thinkingEl.remove();

    if (data.taskId) activeChatTaskId = data.taskId;
    if (data.hypothesis) updateChatHypothesisBar(data.hypothesis, data.taskId);
    if (data.taskContext) updateChatTripCard(data.taskContext);
    if (chatModePill) {
      chatModePill.textContent =
        data.flow === "trip_intake"
          ? "Trip Context"
          : data.flow === "existing_context"
          ? "Board Context"
          : data.mode === "research_plan"
          ? "Research Plan"
          : "Clarifying";
    }

    appendChatMessage("assistant", data.reply || "Done.", {
      quickReplies: data.quickReplies || [],
      proposedSources: data.proposedSources || []
    });

    // Stage 2: Execute explicit user-commanded direct booking website opening (single OR multi-provider batch!)
    if (
      data.browserAction &&
      (data.browserAction.kind === "open_and_assist" || data.browserAction.kind === "open_and_assist_batch")
    ) {
      const act = data.browserAction;
      const sitesToOpen =
        Array.isArray(act.sites) && act.sites.length > 0
          ? act.sites
          : act.url
          ? [{ siteName: act.siteName, url: act.url, searchExecutedDirectly: act.searchExecutedDirectly }]
          : [];

      sitesToOpen.forEach((site, idx) => {
        if (!site || !site.url) return;
        setTimeout(() => {
          const newTileId = spawnTile(site.url, currentDefaultMode);
          logActivity("BOARD", `Opened ${site.siteName || site.providerName || site.url} (${site.url})`);
          // Only run DOM form assist when the URL did NOT already execute the search directly
          if (newTileId && !site.searchExecutedDirectly && act.searchParams && Object.keys(act.searchParams).length > 0) {
            const fallbackTimer = setTimeout(() => {
              triggerPendingSearchAssist(newTileId);
            }, 5500);
            pendingSearchAssists.set(newTileId, {
              siteName: site.siteName || act.siteName,
              url: site.url,
              searchParams: act.searchParams,
              triggered: false,
              fallbackTimer
            });
          }
        }, idx * 240);
      });
    }

    // If Flow 1 also ran full V2 analysis, keep the bottom dock in sync too
    if (data.analysis && data.analysis.version === 2) {
      latestAnalysis = data.analysis;
      evaluateProactiveCopilot();
    }
  } catch (err) {
    if (thinkingEl) thinkingEl.remove();
    appendChatMessage(
      "assistant",
      `Could not reach the local helper on ${HELPER_BASE_URL} (${err.message}). Make sure node local-helper/server.js is running.`
    );
    if (chatModePill) chatModePill.textContent = "Offline";
  } finally {
    chatInFlight = false;
    if (chatSendBtn) chatSendBtn.disabled = false;
  }
}

function openChatWithPrompt(text) {
  setChatSidebarOpen(true);
  sendChatMessage(text);
}

if (chatForm) {
  chatForm.addEventListener("submit", (e) => {
    e.preventDefault();
    if (chatInput) sendChatMessage(chatInput.value);
  });
}

if (chatNewBtn) {
  chatNewBtn.onclick = () => {
    activeChatTaskId = null;
    currentGoal = "";
    if (chatHypothesisBar) chatHypothesisBar.classList.add("hidden");
    if (chatModePill) chatModePill.textContent = "Ready";
    if (chatMessages) {
      chatMessages.innerHTML = `<div class="chat-msg assistant"><div class="chat-msg-bubble">Started a fresh conversation. Tell me what you're working on or ask about your open tabs &amp; Vault docs.</div></div>`;
    }
  };
}

if (chatEditHypothesisBtn) {
  chatEditHypothesisBtn.onclick = async () => {
    const nextGoal = window.prompt("Correct what you're trying to accomplish:", currentGoal || "");
    if (!nextGoal || !nextGoal.trim()) return;
    const clean = nextGoal.trim();
    currentGoal = clean;
    updateChatHypothesisBar(clean, activeChatTaskId);
    if (activeChatTaskId) {
      await fetch(`${HELPER_BASE_URL}/task/feedback`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ taskId: activeChatTaskId, kind: "correct_goal", text: clean })
      }).catch(() => {});
    }
    sendChatMessage(`Actually, my goal is: ${clean}`);
  };
}

if (chatRejectHypothesisBtn) {
  chatRejectHypothesisBtn.onclick = async () => {
    if (activeChatTaskId) {
      await fetch(`${HELPER_BASE_URL}/task/feedback`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ taskId: activeChatTaskId, kind: "reject_hypothesis" })
      }).catch(() => {});
    }
    if (chatHypothesisBar) chatHypothesisBar.classList.add("hidden");
    appendChatMessage("assistant", "Got it — I've cleared that assumption. What are you actually working on?");
  };
}

const askBoardBtn = document.getElementById("askBoardBtn");
if (askBoardBtn) {
  askBoardBtn.onclick = () => {
    const val = urlInput.value.trim();
    if (!val) {
      setChatSidebarOpen(true);
      return;
    }
    hideOmniSuggestions();
    urlInput.value = "";
    openChatWithPrompt(val);
  };
}

const QUICK_SITE_MAP = {
  linkedin: "https://www.linkedin.com",
  youtube: "https://www.youtube.com",
  yt: "https://www.youtube.com",
  chatgpt: "https://chatgpt.com",
  gpt: "https://chatgpt.com",
  claude: "https://claude.ai",
  gemini: "https://gemini.google.com",
  github: "https://github.com",
  gmail: "https://mail.google.com",
  google: "https://www.google.com",
  amazon: "https://www.amazon.in",
  flipkart: "https://www.flipkart.com",
  reddit: "https://www.reddit.com",
  wikipedia: "https://en.wikipedia.org",
  wiki: "https://en.wikipedia.org",
  leetcode: "https://leetcode.com",
  lenovo: "https://www.lenovo.com",
  notion: "https://www.notion.so",
  figma: "https://www.figma.com",
  stackoverflow: "https://stackoverflow.com",
  mdn: "https://developer.mozilla.org",
  notebookcheck: "https://www.notebookcheck.net",
  rtings: "https://www.rtings.com",
  nykaa: "https://www.nykaa.com",
  myntra: "https://www.myntra.com"
};

function editDist(a, b) {
  if (Math.abs(a.length - b.length) > 2) return 3;
  const dp = Array.from({ length: a.length + 1 }, (_, i) => [i]);
  for (let j = 1; j <= b.length; j++) dp[0][j] = j;
  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      dp[i][j] = Math.min(
        dp[i - 1][j] + 1,
        dp[i][j - 1] + 1,
        dp[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)
      );
    }
  }
  return dp[a.length][b.length];
}

function resolveSingleWordSiteUrl(raw) {
  const s = String(raw || "").trim();
  if (!s || /\s/.test(s) || s.endsWith("?")) return null;
  const low = s.toLowerCase();
  if (QUICK_SITE_MAP[low]) return QUICK_SITE_MAP[low];
  // Catch common 1-2 char typos like "linedin" -> linkedin, "youtub" -> youtube, "chatgtp" -> chatgpt
  if (low.length >= 4 && /^[a-z0-9-]+$/.test(low)) {
    let bestUrl = null;
    let bestD = 3;
    for (const [k, url] of Object.entries(QUICK_SITE_MAP)) {
      if (k.length < 4) continue;
      const d = editDist(low, k);
      if (d <= 2 && d < bestD) {
        bestD = d;
        bestUrl = url;
      }
    }
    if (bestUrl) return bestUrl;
    return `https://www.${low}.com`;
  }
  return null;
}

spawnBtn.onclick = async () => {
  const val = urlInput.value.trim();
  if (!val) return;

  // 1. Direct URLs spawn immediately onto the canvas
  if (isLikelyUrl(val)) {
    hideOmniSuggestions();
    spawnTile(val);
    urlInput.value = "";
    return;
  }

  // 2. Single-word site name or typo (e.g. "linkedin", "linedin", "youtube", "chatgpt") -> open that site!
  const quickSiteUrl = resolveSingleWordSiteUrl(val);
  if (quickSiteUrl) {
    hideOmniSuggestions();
    spawnTile(quickSiteUrl);
    urlInput.value = "";
    return;
  }

  // 3. Multi-word goals & questions NEVER auto-open random websites:
  // open the Side Chatbot Partner to understand, clarify if needed, and ask approval before opening sources!
  hideOmniSuggestions();
  urlInput.value = "";
  openChatWithPrompt(val);
};

urlInput.addEventListener("keydown", (e) => {
  if (e.key === "Enter") {
    e.preventDefault();
    spawnBtn.click();
  }
});

// Workflows Demo Presets
presetTech.onclick = () => {
  clearAllTiles();
  currentGoal = "Apply for Software Engineering role using Vault resume and transcript";
  const stage = document.getElementById("viewportStage");
  if (stage) stage.scrollTo({ left: 0, top: 0, behavior: "instant" });

  spawnTile("https://www.ycombinator.com/jobs", "desktop");
  setTimeout(() => {
    spawnTile("https://httpbin.org/forms/post", "desktop");
  }, 150);

  setHudBadge("green", "JOB APPLY WORKFLOW");
  hudMessage.innerHTML =
    "Opened <b>YC Engineering Jobs</b> alongside a live <b>Application Form</b> — ready for 1-click Vault Autofill &amp; Quick-Fill.";
};

presetWiki.onclick = () => {
  clearAllTiles();
  currentGoal = "Check RTX 4070 GPU length mm vs ATX PC case max GPU clearance under ₹75000";
  const stage = document.getElementById("viewportStage");
  if (stage) stage.scrollTo({ left: 0, top: 0, behavior: "instant" });

  spawnTile("https://mdcomputers.in/index.php?route=product/search&search=RTX%204070", "desktop");
  setTimeout(() => {
    spawnTile("https://mdcomputers.in/index.php?route=product/search&search=ATX%20Cabinet", "desktop");
  }, 150);

  setHudBadge("yellow", "PC BUILD COMPATIBILITY");
  hudMessage.innerHTML =
    "Checking <b>GPU length (mm)</b> &amp; pricing against <b>PC Case clearance</b> across live hardware tabs.";
};

presetClear.onclick = clearAllTiles;

document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && fileSearchModal && !fileSearchModal.classList.contains("hidden")) {
    closeFileModal();
  }
});

// Initial state
renderVoiceToggleState();
updateUIState();
renderSideShelf();
renderActivityFeed();
evaluateProactiveCopilot();

// ============================================================
// ANALYZE NOW BUTTON + TAB GROUPS BRIDGE + ACTIVITY LOG SYNC
// ============================================================
const analyzeNowBtn = document.getElementById("analyzeNowBtn");
if (analyzeNowBtn) {
  analyzeNowBtn.onclick = () => {
    if (tiles.size === 0) {
      setHudBadge("amber", "NO TILES");
      hudMessage.textContent = "Open at least 1 website or document tile first, then click Analyze Now.";
      return;
    }
    setHudBadge("amber", "ANALYZING...");
    hudMessage.textContent = "Reading open tiles with Gemini...";
    pendingManualAnalyze = true;
    port.postMessage({ type: "EXTRACT_ALL_TILES" });
    logActivity("AI", "Triggered manual cross-tab analysis");
  };
}

const tabGroupsBtn = document.getElementById("tabGroupsBtn");
const tabGroupsModal = document.getElementById("tabGroupsModal");
const closeTabGroupsBtn = document.getElementById("closeTabGroupsBtn");
const tabGroupsList = document.getElementById("tabGroupsList");
const saveGroupNameInput = document.getElementById("saveGroupNameInput");
const saveTabGroupBtn = document.getElementById("saveTabGroupBtn");

const SAVED_GROUPS_KEY = "mc_saved_groups_v1";
let latestLiveChromeGroups = [];

async function loadSavedGroups() {
  try {
    if (typeof chrome !== "undefined" && chrome.storage && chrome.storage.local) {
      const data = await chrome.storage.local.get(SAVED_GROUPS_KEY);
      if (Array.isArray(data[SAVED_GROUPS_KEY])) return data[SAVED_GROUPS_KEY];
    }
  } catch (_) {}
  try {
    const raw = localStorage.getItem(SAVED_GROUPS_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch (_) {
    return [];
  }
}

async function persistSavedGroups(groups) {
  const clean = (Array.isArray(groups) ? groups : []).slice(0, 30);
  try {
    if (typeof chrome !== "undefined" && chrome.storage && chrome.storage.local) {
      await chrome.storage.local.set({ [SAVED_GROUPS_KEY]: clean });
    }
  } catch (_) {}
  try {
    localStorage.setItem(SAVED_GROUPS_KEY, JSON.stringify(clean));
  } catch (_) {}
  return clean;
}

async function saveReusableGroup({ title, items, taskId = null }) {
  const cleanTitle = String(title || "").trim().slice(0, 48) || "Saved Workspace";
  const cleanItems = (Array.isArray(items) ? items : [])
    .filter((it) => it && it.url && /^https?:\/\//i.test(it.url))
    .slice(0, 10)
    .map((it) => ({
      url: it.url,
      title: String(it.title || it.url).slice(0, 80),
      mode: it.mode === "mobile" ? "mobile" : "desktop",
      width: Number(it.width) || undefined,
      height: Number(it.height) || undefined
    }));
  if (cleanItems.length === 0) return null;

  const existing = await loadSavedGroups();
  const sig = cleanTitle.toLowerCase();
  const entry = {
    id: `grp_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
    title: cleanTitle,
    savedAt: Date.now(),
    taskId: taskId || activeChatTaskId || null,
    tiles: cleanItems
  };

  const idx = existing.findIndex((g) => String(g.title || "").toLowerCase() === sig);
  if (idx >= 0) {
    entry.id = existing[idx].id;
    existing.splice(idx, 1);
  }
  existing.unshift(entry);
  await persistSavedGroups(existing);
  return entry;
}

async function deleteReusableGroup(groupId) {
  const existing = await loadSavedGroups();
  const next = existing.filter((g) => g.id !== groupId);
  await persistSavedGroups(next);
  renderTabGroupsModal(latestLiveChromeGroups);
}

function openSavedGroup(group, { replaceBoard = false } = {}) {
  if (!group || !Array.isArray(group.tiles) || group.tiles.length === 0) return;
  if (replaceBoard && tiles.size > 0) {
    clearAllTiles();
  }
  currentGoal = group.title;
  if (group.taskId) activeChatTaskId = group.taskId;
  group.tiles.slice(0, MAX_TILES).forEach((t, idx) => {
    setTimeout(() => {
      const id = spawnTile(t.url, t.mode || currentDefaultMode);
      const tile = id ? tiles.get(id) : null;
      if (tile && t.width && t.height) {
        tile.setSize(t.width, t.height, t.mode || "desktop", { showLoader: false, manual: true, explicitModeSwitch: false });
      }
    }, idx * 180);
  });
  logActivity("BOARD", `Reopened saved group "${group.title}" (${group.tiles.length} site${group.tiles.length === 1 ? "" : "s"})`);
  setHudBadge("green", "GROUP RESTORED");
  hudMessage.textContent = `Reopened "${group.title}" (${group.tiles.length} site${group.tiles.length === 1 ? "" : "s"}).`;
  closeTabGroupsModal();
}

async function renderTabGroupsModal(liveGroups = []) {
  if (!tabGroupsList) return;
  latestLiveChromeGroups = Array.isArray(liveGroups) ? liveGroups : [];
  const saved = await loadSavedGroups();
  tabGroupsList.innerHTML = "";

  // 1. PERMANENT SAVED REUSABLE GROUPS (survive closing tabs & restarting Chrome!)
  const savedHeading = document.createElement("div");
  savedHeading.className = "toolbar-label";
  savedHeading.style.margin = "4px 2px 6px";
  savedHeading.textContent = `⭐ SAVED REUSABLE GROUPS (${saved.length}) — PERSISTS EVEN AFTER CLOSING TABS`;
  tabGroupsList.appendChild(savedHeading);

  if (saved.length === 0) {
    const empty = document.createElement("div");
    empty.className = "activity-empty";
    empty.style.marginBottom = "12px";
    empty.textContent = "No saved groups yet. Open websites on your board, type a name above, and click Save Board to reuse it anytime!";
    tabGroupsList.appendChild(empty);
  } else {
    for (const g of saved) {
      const card = document.createElement("div");
      card.className = "file-result-card";
      const domains = g.tiles.map((t) => getDomainBadge(t.url)).join(" • ").slice(0, 140);
      const when = g.savedAt ? new Date(g.savedAt).toLocaleDateString([], { month: "short", day: "numeric" }) : "";
      card.innerHTML = `
        <div class="file-result-info">
          <div class="file-result-top">
            <span class="file-result-name">⭐ <span>${escapeHtml(g.title)}</span></span>
            <span class="file-result-meta">${g.tiles.length} site(s)${when ? ` • Saved ${escapeHtml(when)}` : ""}</span>
          </div>
          <div class="file-result-snippet">${escapeHtml(domains)}</div>
        </div>
        <div style="display:flex;gap:6px;align-items:center;flex-shrink:0;">
          <button type="button" class="file-select-btn open-saved-btn" title="Replace board with this saved group">Open</button>
          <button type="button" class="activity-mini-btn add-saved-btn" title="Add these sites alongside open tiles">+ Add</button>
          <button type="button" class="activity-mini-btn del-saved-btn" title="Delete saved group">✕</button>
        </div>
      `;
      card.querySelector(".open-saved-btn").onclick = () => openSavedGroup(g, { replaceBoard: true });
      card.querySelector(".add-saved-btn").onclick = () => openSavedGroup(g, { replaceBoard: false });
      card.querySelector(".del-saved-btn").onclick = () => deleteReusableGroup(g.id);
      tabGroupsList.appendChild(card);
    }
  }

  // 2. LIVE CHROME TAB GROUPS (currently open in browser)
  const liveHeading = document.createElement("div");
  liveHeading.className = "toolbar-label";
  liveHeading.style.margin = "14px 2px 6px";
  liveHeading.textContent = `🗂️ LIVE CHROME TAB GROUPS (${latestLiveChromeGroups.length})`;
  tabGroupsList.appendChild(liveHeading);

  if (latestLiveChromeGroups.length === 0) {
    const emptyLive = document.createElement("div");
    emptyLive.className = "activity-empty";
    emptyLive.textContent = "No live Chrome Tab Groups open right now.";
    tabGroupsList.appendChild(emptyLive);
  } else {
    for (const g of latestLiveChromeGroups) {
      const card = document.createElement("div");
      card.className = "file-result-card";
      card.innerHTML = `
        <div class="file-result-info">
          <div class="file-result-top">
            <span class="file-result-name">🗂️ <span>${escapeHtml(g.title)}</span></span>
            <span class="file-result-meta">${g.tabs.length} tab(s) • ${escapeHtml(g.color)}</span>
          </div>
          <div class="file-result-snippet">${escapeHtml(g.tabs.map((t) => t.title).join(" • ").slice(0, 140))}</div>
        </div>
        <div style="display:flex;gap:6px;align-items:center;flex-shrink:0;">
          <button type="button" class="file-select-btn open-live-btn">Open</button>
          <button type="button" class="activity-mini-btn save-live-btn" title="Save permanently as a reusable group">💾 Save</button>
        </div>
      `;
      card.querySelector(".open-live-btn").onclick = () => {
        if (g.tabs.length === 0) return;
        currentGoal = g.title;
        g.tabs.slice(0, 6).forEach((t, idx) => {
          setTimeout(() => spawnTile(t.url, currentDefaultMode), idx * 160);
        });
        logActivity("BOARD", `Imported Chrome Tab Group "${g.title}" (${g.tabs.length} tabs)`);
        closeTabGroupsModal();
      };
      card.querySelector(".save-live-btn").onclick = async () => {
        const savedEntry = await saveReusableGroup({ title: g.title, items: g.tabs });
        if (savedEntry) {
          logActivity("BOARD", `Saved Chrome Tab Group "${g.title}" permanently for reuse`);
          renderTabGroupsModal(latestLiveChromeGroups);
        }
      };
      tabGroupsList.appendChild(card);
    }
  }
}

function closeTabGroupsModal() {
  if (tabGroupsModal) tabGroupsModal.classList.add("hidden");
}

if (tabGroupsBtn && tabGroupsModal) {
  tabGroupsBtn.onclick = () => {
    tabGroupsModal.classList.remove("hidden");
    renderTabGroupsModal(latestLiveChromeGroups);
    port.postMessage({ type: "GET_TAB_GROUPS" });
  };
}
if (closeTabGroupsBtn) closeTabGroupsBtn.onclick = closeTabGroupsModal;
if (tabGroupsModal) {
  tabGroupsModal.addEventListener("click", (e) => {
    if (e.target === tabGroupsModal) closeTabGroupsModal();
  });
}

if (saveTabGroupBtn) {
  saveTabGroupBtn.onclick = async () => {
    const title = (saveGroupNameInput && saveGroupNameInput.value.trim()) || currentGoal || "Saved Workspace";
    const boardItems = Array.from(tiles.values())
      .filter((t) => t.url && /^https?:\/\//i.test(t.url))
      .map((t) => ({
        url: t.url,
        title: (tileContexts.get(t.id)?.title) || t.getDomain(t.url),
        mode: t.mode || "desktop",
        width: t.width,
        height: t.height
      }));

    if (boardItems.length === 0) {
      setHudBadge("amber", "SAVE SKIPPED");
      hudMessage.textContent = "Open at least 1 website tile on the board before saving a reusable group.";
      return;
    }

    const saved = await saveReusableGroup({ title, items: boardItems, taskId: activeChatTaskId });
    if (saved) {
      if (saveGroupNameInput) saveGroupNameInput.value = "";
      setHudBadge("green", "GROUP SAVED");
      hudMessage.textContent = `Saved "${saved.title}" (${saved.tiles.length} site${saved.tiles.length === 1 ? "" : "s"}) permanently — you can close tabs and reopen anytime.`;
      logActivity("BOARD", `Saved reusable group "${saved.title}" (${saved.tiles.length} sites)`);
      renderTabGroupsModal(latestLiveChromeGroups);
    }
    // Also group live Chrome tabs if desired
    port.postMessage({ type: "SAVE_TAB_GROUP", title });
  };
}

port.onMessage.addListener((m) => {
  if (m.type === "TAB_GROUPS_LIST" && tabGroupsList) {
    const groups = Array.isArray(m.groups) ? m.groups : [];
    renderTabGroupsModal(groups);
  }

  if (m.type === "TAB_GROUP_SAVED") {
    if (m.ok) {
      port.postMessage({ type: "GET_TAB_GROUPS" });
    }
  }
});

// Sync backend Vault/Gemini activity log on startup
fetch(`${HELPER_BASE_URL}/activity-log`)
  .then((r) => (r.ok ? r.json() : null))
  .then((d) => {
    if (d && Array.isArray(d.entries) && d.entries.length > 0) {
      d.entries.slice(0, 8).reverse().forEach((e) => {
        logActivity(String(e.engine || "HELPER").toUpperCase(), e.details || e.action);
      });
    }
  })
  .catch(() => {});

// ============================================================
// QUICK-FILL POCKET (GET /docs/facts -> 1-CLICK INSERT_TEXT)
// ============================================================
const QUICK_FILL_KEY_ORDER = [
  "name",
  "email",
  "phone",
  "cgpa",
  "sgpa",
  "percentage",
  "usn",
  "college",
  "branch",
  "semester",
  "dob",
  "passport",
  "gender",
  "company",
  "address",
  "city",
  "pincode",
  "pnr"
];

const QUICK_FILL_ACRONYMS = new Set(["cgpa", "sgpa", "usn", "dob", "pnr", "id", "gpa"]);

function formatFactKeyLabel(rawKey) {
  const clean = String(rawKey || "fact").trim().toLowerCase();
  if (QUICK_FILL_ACRONYMS.has(clean)) return clean.toUpperCase();
  return clean
    .split(/[_\s-]+/)
    .filter(Boolean)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(" ");
}

function updateQuickFillTargetLabel() {
  if (!quickFillTarget) return;
  if (focusedTileId && tiles.has(focusedTileId)) {
    const t = tiles.get(focusedTileId);
    const num = getTileIndexNumber(focusedTileId) || 1;
    quickFillTarget.textContent = `Target: Tile #${num} (${t.getDomain(t.url)})`;
  } else {
    quickFillTarget.textContent = "Focus an input in any tile, then tap a pill";
  }
}

function renderQuickFillPocket() {
  if (quickFillCount) {
    quickFillCount.textContent = String(quickFillFacts.length);
  }
  updateQuickFillTargetLabel();
  if (!quickFillPills) return;

  if (quickFillFacts.length === 0) {
    quickFillPills.innerHTML = `<span class="quick-fill-empty">No Vault facts yet — drop PDFs/IDs into MirrorCanvas-Vault or click 📁 Docs.</span>`;
    return;
  }

  quickFillPills.innerHTML = "";
  for (const fact of quickFillFacts) {
    const label = formatFactKeyLabel(fact.key);
    const pill = document.createElement("button");
    pill.type = "button";
    pill.className = "quick-fill-pill";
    pill.draggable = true;
    pill.dataset.factKey = fact.key;
    pill.dataset.factValue = fact.value;
    pill.title = `Click to paste or drag onto any tile ("${fact.value}" • ${fact.sources.join(", ")})`;
    pill.innerHTML = `<span class="quick-fill-key">${escapeHtml(label)}</span><span class="quick-fill-val">${escapeHtml(
      fact.value
    )}</span>`;

    pill.addEventListener("dragstart", (e) => {
      if (e.dataTransfer) {
        e.dataTransfer.effectAllowed = "copy";
        e.dataTransfer.setData("text/plain", fact.value);
        e.dataTransfer.setData(
          "application/x-mc-snippet",
          JSON.stringify({ text: fact.value, label, from: fact.sources[0] || "Quick-Fill Pocket" })
        );
      }
      document.body.classList.add("mc-dragging-snippet");
    });

    pill.addEventListener("dragend", () => {
      document.body.classList.remove("mc-dragging-snippet");
    });

    pill.addEventListener("click", () => {
      let targetId = focusedTileId && tiles.has(focusedTileId) ? focusedTileId : null;
      if (!targetId) {
        const firstVisible = Array.from(tiles.values()).find((t) => t.card.style.display !== "none");
        if (firstVisible) {
          setFocusedTile(firstVisible.id);
          targetId = firstVisible.id;
        }
      }

      if (!targetId) {
        navigator.clipboard?.writeText(fact.value).catch(() => {});
        setHudBadge("yellow", "COPIED TO CLIPBOARD");
        hudMessage.textContent = `Copied ${label} ("${fact.value}") — open a tile & click an input box to paste directly.`;
        syncCopilotDockVisibility();
        return;
      }

      const tile = tiles.get(targetId);
      if (tile && tile.canvas) {
        tile.canvas.focus({ preventScroll: true });
      }
      port.postMessage({ type: "SET_ACTIVE_TILE", tileId: targetId });
      port.postMessage({ type: "INSERT_TEXT", tileId: targetId, text: fact.value });

      const domain = tile ? tile.getDomain(tile.url) : targetId;
      logActivity("FILLED", `Quick-Fill pasted ${label} (${fact.sources[0] || "Vault"}) → ${domain}`);
      setHudBadge("green", "QUICK-FILL PASTED");
      hudMessage.textContent = `Inserted ${label} ("${fact.value}") into ${domain}.`;
      syncCopilotDockVisibility();

      pill.classList.add("pasted");
      const keyEl = pill.querySelector(".quick-fill-key");
      const origKeyText = keyEl ? keyEl.textContent : label;
      if (keyEl) keyEl.textContent = `✓ ${label}`;
      setTimeout(() => {
        pill.classList.remove("pasted");
        if (keyEl) keyEl.textContent = origKeyText;
      }, 900);
    });

    quickFillPills.appendChild(pill);
  }
}

function normalizeAndDedupeFacts(rawFacts) {
  const map = new Map();
  for (const item of rawFacts) {
    if (!item || !item.value) continue;
    const key = String(item.key || (Array.isArray(item.keys) && item.keys[0]) || "fact")
      .trim()
      .toLowerCase();
    const value = String(item.value).trim();
    if (!key || !value) continue;
    const sig = `${key}::${value.toLowerCase()}`;
    if (!map.has(sig)) {
      map.set(sig, { key, value, sources: item.source ? [item.source] : ["Vault"] });
    } else if (item.source && !map.get(sig).sources.includes(item.source)) {
      map.get(sig).sources.push(item.source);
    }
  }

  return Array.from(map.values()).sort((a, b) => {
    const ia = QUICK_FILL_KEY_ORDER.indexOf(a.key);
    const ib = QUICK_FILL_KEY_ORDER.indexOf(b.key);
    if (ia === -1 && ib === -1) return a.key.localeCompare(b.key);
    if (ia === -1) return 1;
    if (ib === -1) return -1;
    return ia - ib;
  });
}

async function loadQuickFillFacts() {
  try {
    const resp = await fetch(`${HELPER_BASE_URL}/docs/facts`);
    if (resp.ok) {
      const data = await resp.json();
      if (data && Array.isArray(data.facts)) {
        quickFillFacts = normalizeAndDedupeFacts(data.facts);
        renderQuickFillPocket();
        return;
      }
    }
  } catch (_) {}

  // Offline fallback from attached or mock local files
  const fallbackRaw = [];
  const sourceDocs = selectedLocalFile ? [selectedLocalFile] : MOCK_LOCAL_FILES.slice(0, 2);
  for (const doc of sourceDocs) {
    for (const f of doc.fields || []) {
      fallbackRaw.push({
        key: f.key || (Array.isArray(f.keys) && f.keys[0]) || "fact",
        value: f.value,
        source: doc.name
      });
    }
  }
  quickFillFacts = normalizeAndDedupeFacts(fallbackRaw);
  renderQuickFillPocket();
}

function setQuickFillTrayOpen(open) {
  if (!quickFillTray) return;
  quickFillTray.classList.toggle("hidden", !open);
  if (quickFillBtn) {
    quickFillBtn.classList.toggle("active", open);
    quickFillBtn.setAttribute("aria-expanded", String(open));
  }
  if (open) {
    loadQuickFillFacts();
  }
  setTimeout(() => layoutEqualWidths(false), 60);
}

if (quickFillBtn && quickFillTray) {
  quickFillBtn.onclick = () => {
    setQuickFillTrayOpen(quickFillTray.classList.contains("hidden"));
  };
}
if (quickFillCloseBtn) {
  quickFillCloseBtn.onclick = () => setQuickFillTrayOpen(false);
}
if (quickFillRefreshBtn) {
  quickFillRefreshBtn.onclick = () => loadQuickFillFacts();
}

loadQuickFillFacts();

// ============================================================
// CUT & STAMP: PINNED LIVE CROP & METRIC MINI-WIDGETS
// ============================================================
function syncPinnedStampsDock() {
  if (!pinnedStampsDock) return;
  pinnedStampsDock.classList.toggle("hidden", pinnedStamps.size === 0);
}

function initStampFreeDrag(widgetEl, handleEl) {
  let dragging = false;
  let startX = 0;
  let startY = 0;

  handleEl.addEventListener("mousedown", (e) => {
    if (e.target.closest("button")) return;
    dragging = true;
    startX = e.clientX;
    startY = e.clientY;
    const matrix = new WebKitCSSMatrix(window.getComputedStyle(widgetEl).transform);
    const baseTx = matrix.m41;
    const baseTy = matrix.m42;

    const onMove = (ev) => {
      if (!dragging) return;
      widgetEl.style.transform = `translate(${baseTx + (ev.clientX - startX)}px, ${
        baseTy + (ev.clientY - startY)
      }px)`;
    };
    const onUp = () => {
      dragging = false;
      window.removeEventListener("mousemove", onMove);
      window.removeEventListener("mouseup", onUp);
    };
    window.addEventListener("mousemove", onMove);
    window.addEventListener("mouseup", onUp);
  });
}

function focusSourceTileFromStamp(sourceTileId) {
  if (parkedTiles.has(sourceTileId)) {
    restoreTile(sourceTileId);
    return;
  }
  const t = tiles.get(sourceTileId);
  if (t) {
    setFocusedTile(sourceTileId);
    t.card.scrollIntoView({ behavior: "smooth", block: "nearest", inline: "center" });
  }
}

function drawStampCropFrame(stamp) {
  if (!stamp || stamp.kind !== "crop" || !stamp.canvas || !stamp.ctx) return;
  const srcTile = tiles.get(stamp.sourceTileId);
  if (!srcTile || !srcTile.canvas || srcTile.canvas.width === 0 || srcTile.canvas.height === 0) return;

  const sx = Math.round(stamp.crop.rx * srcTile.canvas.width);
  const sy = Math.round(stamp.crop.ry * srcTile.canvas.height);
  const sw = Math.max(12, Math.round(stamp.crop.rw * srcTile.canvas.width));
  const sh = Math.max(12, Math.round(stamp.crop.rh * srcTile.canvas.height));

  const targetW = 212;
  const targetH = Math.max(48, Math.min(155, Math.round((sh / sw) * targetW)));
  if (stamp.canvas.width !== targetW || stamp.canvas.height !== targetH) {
    stamp.canvas.width = targetW;
    stamp.canvas.height = targetH;
  }

  stamp.ctx.clearRect(0, 0, targetW, targetH);
  stamp.ctx.drawImage(srcTile.canvas, sx, sy, sw, sh, 0, 0, targetW, targetH);
}

function refreshPinnedStampsForTile(tileId) {
  for (const stamp of pinnedStamps.values()) {
    if (stamp.sourceTileId !== tileId) continue;
    if (stamp.kind === "crop") {
      drawStampCropFrame(stamp);
    } else if (stamp.kind === "metric" && stamp.metricValEl) {
      const info = extractTileKeyMetric(tileId);
      if (info.metric) stamp.metricValEl.textContent = info.metric;
      if (stamp.metricTitleEl && info.title) stamp.metricTitleEl.textContent = info.title;
    }
  }
}

function markStampsFrozenForTile(tileId) {
  for (const stamp of pinnedStamps.values()) {
    if (stamp.sourceTileId === tileId && stamp.dotEl) {
      stamp.dotEl.classList.add("frozen");
      stamp.dotEl.title = "Snapshot (source tile closed)";
    }
  }
}

function extractTileKeyMetric(tileId) {
  const tile = tiles.get(tileId);
  const ctx = tileContexts.get(tileId) || {};
  const domain = tile ? tile.getDomain(tile.url) : "Tile";
  const cleanTitle =
    String(ctx.title || "")
      .replace(/\s*[-|:]\s*(amazon|flipkart|croma|booking|wikipedia|reddit).*$/i, "")
      .trim() || domain;
  const text = String(ctx.text || "");
  const priceMatch = text.match(/(?:₹|Rs\.?\s*)[\d,]{2,9}/i);
  const timeMatch = text.match(/\b\d{1,2}:\d{2}\s*(?:AM|PM|am|pm)?\b/);
  const metric = priceMatch
    ? priceMatch[0].replace(/\s+/g, " ").trim()
    : timeMatch
    ? `🕒 ${timeMatch[0].trim()}`
    : cleanTitle.slice(0, 28);
  return { domain, title: cleanTitle, metric };
}

function createCropStamp(tileId, crop) {
  if (!pinnedStampsDock) return;
  const tile = tiles.get(tileId);
  if (!tile) return;

  const stampId = "stamp_" + Math.random().toString(36).slice(2, 8);
  const tileNum = getTileIndexNumber(tileId) || 1;
  const domain = tile.getDomain(tile.url);

  const widget = document.createElement("div");
  widget.className = "stamp-widget";
  widget.innerHTML = `
    <div class="stamp-header" title="Drag to move this static screenshot stamp anywhere on screen">
      <button type="button" class="stamp-source-btn" title="Jump back to Tile #${tileNum} (${escapeHtml(domain)})">
        <span>📌 #${tileNum} ${escapeHtml(domain)}</span>
      </button>
      <div class="stamp-actions">
        <button type="button" class="tile-nudge-dismiss-btn stamp-close-btn" title="Unpin stamp" aria-label="Unpin stamp">${ICONS.x}</button>
      </div>
    </div>
    <div class="stamp-body">
      <canvas class="stamp-preview-canvas" width="212" height="90"></canvas>
    </div>
  `;

  const previewCanvas = widget.querySelector(".stamp-preview-canvas");
  const stampRecord = {
    id: stampId,
    kind: "crop",
    sourceTileId: tileId,
    crop,
    el: widget,
    canvas: previewCanvas,
    ctx: previewCanvas.getContext("2d"),
    dotEl: null
  };

  widget.querySelector(".stamp-source-btn").onclick = () => focusSourceTileFromStamp(tileId);
  widget.querySelector(".stamp-close-btn").onclick = () => {
    widget.remove();
    pinnedStamps.delete(stampId);
    syncPinnedStampsDock();
  };
  initStampFreeDrag(widget, widget.querySelector(".stamp-header"));

  pinnedStamps.set(stampId, stampRecord);
  pinnedStampsDock.appendChild(widget);
  // Capture static screenshot crop once at the moment of cutting so scrolling the website never changes it
  drawStampCropFrame(stampRecord);
  syncPinnedStampsDock();

  logActivity("READ", `Pinned static screenshot stamp from #${tileNum} ${domain}`);
  setHudBadge("green", "STAMP PINNED");
  hudMessage.textContent = `Pinned static cutout from #${tileNum} ${domain} — stays frozen on the side while you scroll.`;
}

function createMetricStamp(tileId) {
  if (!pinnedStampsDock) return;
  const tile = tiles.get(tileId);
  if (!tile) return;

  const stampId = "stamp_" + Math.random().toString(36).slice(2, 8);
  const tileNum = getTileIndexNumber(tileId) || 1;
  const { domain, title, metric } = extractTileKeyMetric(tileId);

  const widget = document.createElement("div");
  widget.className = "stamp-widget";
  widget.innerHTML = `
    <div class="stamp-header" title="Drag to reposition pinned widget">
      <button type="button" class="stamp-source-btn" title="Jump back to Tile #${tileNum} (${escapeHtml(domain)})">
        <span class="stamp-live-dot" title="Pinned from Tile #${tileNum}"></span>
        <span>#${tileNum} ${escapeHtml(domain)}</span>
      </button>
      <div class="stamp-actions">
        <button type="button" class="tile-nudge-dismiss-btn stamp-close-btn" title="Unpin widget" aria-label="Unpin widget">${ICONS.x}</button>
      </div>
    </div>
    <div class="stamp-body">
      <div class="stamp-metric-card" draggable="true" title="Drag onto another tile to paste this value">
        <div class="stamp-metric-value">${escapeHtml(metric)}</div>
        <div class="stamp-metric-title">${escapeHtml(title)}</div>
      </div>
    </div>
  `;

  const metricCard = widget.querySelector(".stamp-metric-card");
  metricCard.addEventListener("dragstart", (e) => {
    if (e.dataTransfer) {
      e.dataTransfer.effectAllowed = "copy";
      e.dataTransfer.setData("text/plain", metric);
      e.dataTransfer.setData(
        "application/x-mc-snippet",
        JSON.stringify({ text: metric, label: "Pinned Metric", from: domain, sourceTileId: tileId })
      );
    }
    document.body.classList.add("mc-dragging-snippet");
  });
  metricCard.addEventListener("dragend", () => {
    document.body.classList.remove("mc-dragging-snippet");
  });

  const stampRecord = {
    id: stampId,
    kind: "metric",
    sourceTileId: tileId,
    el: widget,
    dotEl: widget.querySelector(".stamp-live-dot"),
    metricValEl: widget.querySelector(".stamp-metric-value"),
    metricTitleEl: widget.querySelector(".stamp-metric-title")
  };

  widget.querySelector(".stamp-source-btn").onclick = () => focusSourceTileFromStamp(tileId);
  widget.querySelector(".stamp-close-btn").onclick = () => {
    widget.remove();
    pinnedStamps.delete(stampId);
    syncPinnedStampsDock();
  };
  initStampFreeDrag(widget, widget.querySelector(".stamp-header"));

  pinnedStamps.set(stampId, stampRecord);
  pinnedStampsDock.appendChild(widget);
  syncPinnedStampsDock();

  logActivity("READ", `Pinned key metric card (${metric}) from #${tileNum} ${domain}`);
  setHudBadge("green", "METRIC STAMP PINNED");
  hudMessage.textContent = `Pinned "${metric}" from #${tileNum} ${domain} onto the corner dock.`;
}

document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") {
    for (const t of tiles.values()) {
      if (t.isCropping) t.setCropMode(false);
    }
  }
});
