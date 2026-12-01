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

const port =
  typeof chrome !== "undefined" && chrome.runtime && typeof chrome.runtime.connect === "function"
    ? chrome.runtime.connect({ name: "cdp-stream" })
    : createPreviewPortBridge();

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
      </div>
      <div class="canvas-container">
        ${this.isLocalDoc ? `<iframe src="${initialUrl}" style="width:100%;height:100%;border:0;background:#0f172a;display:block;position:relative;z-index:2;"></iframe>` : ""}
        <canvas width="${this.width}" height="${this.height}" tabindex="0" style="${this.isLocalDoc ? "display:none;" : ""}"></canvas>
        <div class="loader-overlay" style="${this.isLocalDoc ? "display:none;" : ""}">
          <div class="spinner"></div>
          <p>Connecting CDP stream...</p>
        </div>
        <div class="resize-handle" title="Click & drag corner to resize freely"></div>
      </div>
    `;

    this.header = this.card.querySelector(".tile-header");
    this.canvas = this.card.querySelector("canvas");
    this.ctx = this.canvas.getContext("2d");
    this.loader = this.card.querySelector(".loader-overlay");
    this.btnPhone = this.card.querySelector(".btn-phone");
    this.btnDesktop = this.card.querySelector(".btn-desktop");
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
  }

  getDomain(urlStr) {
    try {
      const u = new URL(/^https?:\/\//i.test(urlStr) ? urlStr : "https://" + urlStr);
      return u.hostname;
    } catch (_) {
      return urlStr;
    }
  }

  setSize(w, h, mode, { showLoader = true, manual = true } = {}) {
    const targetMode = mode || (w > 550 ? "desktop" : "mobile");
    this.mode = targetMode;
    this.width = w;
    this.height = h;
    if (manual) {
      this.manualResized = true;
    }

    const headerH = this.header ? this.header.offsetHeight || 74 : 74;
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

    this.canvas.width = w;
    this.canvas.height = h;

    if (this.isLocalDoc) return;

    if (showLoader) {
      this.loader.style.display = "flex";
      this.loader.querySelector("p").textContent = `Switching to ${targetMode} view & updating...`;
    }

    port.postMessage({
      type: "SET_VIEWPORT",
      tileId: this.id,
      width: w,
      height: h,
      mode: targetMode
    });
  }

  toggleMode() {
    if (this.mode === "desktop") {
      this.setSize(MOBILE_VIEWPORT.width, MOBILE_VIEWPORT.height, "mobile");
    } else {
      this.setSize(DESKTOP_VIEWPORT.width, DESKTOP_VIEWPORT.height, "desktop");
    }
  }

  bindEvents() {
    // Focus on click
    this.card.addEventListener("pointerdown", () => {
      setFocusedTile(this.id);
    });

    // View Switch Buttons
    this.btnPhone.onclick = (e) => {
      e.stopPropagation();
      if (this.mode !== "mobile") {
        this.setSize(MOBILE_VIEWPORT.width, MOBILE_VIEWPORT.height, "mobile");
      }
    };
    this.btnDesktop.onclick = (e) => {
      e.stopPropagation();
      if (this.mode !== "desktop") {
        this.setSize(DESKTOP_VIEWPORT.width, DESKTOP_VIEWPORT.height, "desktop");
      }
    };

    // Quick Size Presets
    this.btnMobileSize.onclick = (e) => {
      e.stopPropagation();
      this.setSize(MOBILE_VIEWPORT.width, MOBILE_VIEWPORT.height, "mobile");
    };
    this.btnDesktopSize.onclick = (e) => {
      e.stopPropagation();
      this.setSize(DESKTOP_VIEWPORT.width, DESKTOP_VIEWPORT.height, "desktop");
    };
    this.btnWideSize.onclick = (e) => {
      e.stopPropagation();
      this.setSize(WIDE_VIEWPORT.width, WIDE_VIEWPORT.height, "desktop");
    };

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

    // Click / Tap Relay
    let isPointerDown = false;
    let startX = 0;
    let startY = 0;
    let wasDragging = false;

    this.canvas.addEventListener("click", (e) => {
      this.canvas.focus({ preventScroll: true });
      if (wasDragging) return;
      const rect = this.canvas.getBoundingClientRect();
      const ratioX = (e.clientX - rect.left) / rect.width;
      const ratioY = (e.clientY - rect.top) / rect.height;
      port.postMessage({ type: "CLICK", tileId: this.id, ratioX, ratioY });
    });

    // Touch Drag / Pointer Scroll
    this.canvas.addEventListener("pointerdown", (e) => {
      isPointerDown = true;
      wasDragging = false;
      startX = e.clientX;
      startY = e.clientY;
      const rect = this.canvas.getBoundingClientRect();
      const ratioX = (e.clientX - rect.left) / rect.width;
      const ratioY = (e.clientY - rect.top) / rect.height;

      if (this.mode !== "desktop") {
        port.postMessage({
          type: "TOUCH_EVENT",
          tileId: this.id,
          touchType: "touchStart",
          touchPoints: [{ ratioX, ratioY }]
        });
      }
    });

    window.addEventListener("pointermove", (e) => {
      if (!isPointerDown) return;
      const dist = Math.hypot(e.clientX - startX, e.clientY - startY);
      if (dist > 5) wasDragging = true;
      if (this.mode === "desktop") return;

      const rect = this.canvas.getBoundingClientRect();
      const ratioX = (e.clientX - rect.left) / rect.width;
      const ratioY = (e.clientY - rect.top) / rect.height;

      port.postMessage({
        type: "TOUCH_EVENT",
        tileId: this.id,
        touchType: "touchMove",
        touchPoints: [{ ratioX, ratioY }]
      });
    });

    window.addEventListener("pointerup", (e) => {
      if (!isPointerDown) return;
      isPointerDown = false;

      const rect = this.canvas.getBoundingClientRect();
      const ratioX = (e.clientX - rect.left) / rect.width;
      const ratioY = (e.clientY - rect.top) / rect.height;

      port.postMessage({
        type: "TOUCH_EVENT",
        tileId: this.id,
        touchType: "touchEnd",
        touchPoints: [{ ratioX, ratioY }]
      });
    });

    // Native Wheel Scroll Relay
    let scrollRaf = null;
    let pendingDeltaX = 0;
    let pendingDeltaY = 0;

    this.canvas.addEventListener(
      "wheel",
      (e) => {
        e.preventDefault();
        const rect = this.canvas.getBoundingClientRect();
        const ratioX = (e.clientX - rect.left) / rect.width;
        const ratioY = (e.clientY - rect.top) / rect.height;

        pendingDeltaX += e.deltaX;
        pendingDeltaY += e.deltaY;

        if (!scrollRaf) {
          scrollRaf = requestAnimationFrame(() => {
            port.postMessage({
              type: "SCROLL",
              tileId: this.id,
              ratioX,
              ratioY,
              deltaX: pendingDeltaX,
              deltaY: pendingDeltaY
            });
            pendingDeltaX = 0;
            pendingDeltaY = 0;
            scrollRaf = null;
          });
        }
      },
      { passive: false }
    );

    // Keyboard Relay
    this.canvas.addEventListener("keydown", (e) => {
      if ((e.ctrlKey || e.metaKey) && (e.key.toLowerCase() === "v" || e.key.toLowerCase() === "c")) return;
      if (["Backspace", "Tab", " ", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(e.key)) {
        e.preventDefault();
      }

      const isPrintable = e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey;

      port.postMessage({
        type: "KEY",
        tileId: this.id,
        key: e.key,
        code: e.code,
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

  // Draggable Window Header
  initHeaderDrag() {
    let isDragging = false;
    let startX = 0;
    let startY = 0;

    this.header.addEventListener("mousedown", (e) => {
      // Don't drag if clicking buttons
      if (e.target.closest("button")) return;
      isDragging = true;
      setFocusedTile(this.id);

      startX = e.clientX;
      startY = e.clientY;

      const style = window.getComputedStyle(this.card);
      const transform = new WebKitCSSMatrix(style.transform);
      const curTx = transform.m41;
      const curTy = transform.m42;

      const onMouseMove = (ev) => {
        if (!isDragging) return;
        const dx = ev.clientX - startX;
        const dy = ev.clientY - startY;
        this.card.style.position = "relative";
        this.card.style.transform = `translate(${curTx + dx}px, ${curTy + dy}px)`;
      };

      const onMouseUp = () => {
        isDragging = false;
        window.removeEventListener("mousemove", onMouseMove);
        window.removeEventListener("mouseup", onMouseUp);
      };

      window.addEventListener("mousemove", onMouseMove);
      window.addEventListener("mouseup", onMouseUp);
    });
  }

  // Freeform Corner Resizer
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
        const newW = Math.max(200, Math.min(1600, startW + (ev.clientX - startX)));
        const newH = Math.max(340, Math.min(1000, startH + (ev.clientY - startY)));
        this.card.style.width = `${newW}px`;
        this.card.style.height = `${newH}px`;
      };

      const onMouseUp = () => {
        if (!isResizing) return;
        isResizing = false;
        window.removeEventListener("mousemove", onMouseMove);
        window.removeEventListener("mouseup", onMouseUp);

        // Notify service worker of new viewport dimensions
        const headerH = this.header ? this.header.offsetHeight || 74 : 74;
        const curW = this.card.offsetWidth;
        const curH = this.card.offsetHeight - headerH; // exclude header
        const newMode = curW > 600 ? "desktop" : "mobile";
        this.setSize(curW, curH, newMode, { showLoader: false, manual: true });
      };

      window.addEventListener("mousemove", onMouseMove);
      window.addEventListener("mouseup", onMouseUp);
    });
  }

  // Frame Renderer with dynamic aspect ratio blitting
  renderFrame(base64Data, metadata) {
    this.loader.style.display = "none";
    this.img.onload = () => {
      this.ctx.clearRect(0, 0, this.width, this.height);
      const nw = this.img.naturalWidth;
      const nh = this.img.naturalHeight;

      if (this.mode === "desktop") {
        // Desktop view: draw full frame directly
        this.ctx.drawImage(this.img, 0, 0, this.width, this.height);
      } else {
        // Mobile view: crop out horizontal padding if Chromium captures wide host window
        const targetAspect = this.width / this.height;
        const frameAspect = nw / nh;

        if (frameAspect > targetAspect * 1.05) {
          const sourceW = Math.round(nh * targetAspect);
          this.ctx.drawImage(this.img, 0, 0, sourceW, nh, 0, 0, this.width, this.height);
        } else {
          this.ctx.drawImage(this.img, 0, 0, this.width, this.height);
        }
      }
    };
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
  focusedTileId = tileId;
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
  evaluateProactiveCopilot();
}

// Dynamic Equal-Width Resizing: divides canvas width equally (100% / count) among visible tiles
function layoutEqualWidths(forceResetManual = false) {
  if (!viewportStage) return;
  const visibleTiles = Array.from(tiles.values()).filter((t) => t.card.style.display !== "none");
  const count = visibleTiles.length;
  if (count === 0) return;

  const gap = 12;
  const stagePadX = 8; // 4px left + 4px right padding on .canvas-viewport
  const stagePadY = 12; // 4px top + 4px bottom padding + breathing room
  const availW = Math.max(300, viewportStage.clientWidth - stagePadX);
  const availH = Math.max(400, viewportStage.clientHeight - stagePadY);
  const equalW = Math.max(110, Math.floor((availW - gap * (count - 1)) / count));

  for (const tile of visibleTiles) {
    if (!forceResetManual && tile.manualResized) continue;
    tile.manualResized = false;
    const headerH = tile.header ? tile.header.offsetHeight || 74 : 74;
    const canvasH = Math.max(320, availH - headerH);
    const mode = equalW > 550 ? "desktop" : "mobile";
    tile.setSize(equalW, canvasH, mode, { showLoader: false, manual: false });
  }
}

let stageResizeTimer = null;
if (viewportStage && typeof ResizeObserver !== "undefined") {
  const ro = new ResizeObserver(() => {
    clearTimeout(stageResizeTimer);
    stageResizeTimer = setTimeout(() => layoutEqualWidths(false), 120);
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
  layoutEqualWidths(true);
  tile.card.scrollIntoView({ behavior: "smooth", block: "nearest", inline: "end" });

  if (!tile.isLocalDoc) {
    port.postMessage({
      type: "SPAWN_TILE",
      tileId,
      url: targetUrl,
      mode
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
  layoutEqualWidths(true);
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

  if (/macbook|laptop|iphone|ipad|airpods|gpu|rtx|ssd|monitor|headphone|compare|buy|price|deal/i.test(q)) {
    const cleanQuery = goal.replace(/^compare\s+/i, "").trim() || goal;
    const enc = encodeURIComponent(cleanQuery);
    const isApple = /macbook|iphone|ipad|airpods|apple/i.test(q);
    return {
      intentLabel: `Multi-Store Compare: ${cleanQuery}`,
      suggestions: [
        { label: "Amazon.in", url: `https://www.amazon.in/s?k=${enc}`, badge: "Retail" },
        { label: "Flipkart", url: `https://www.flipkart.com/search?q=${enc}`, badge: "Retail" },
        {
          label: isApple ? "Apple Store" : "Croma",
          url: isApple
            ? `https://www.apple.com/in/search/${enc}?src=globalnav`
            : `https://www.croma.com/searchB?q=${enc}%3Arelevance`,
          badge: "Official"
        },
        { label: "Reddit Reviews", url: `https://old.reddit.com/search?q=${enc}`, badge: "Reviews" }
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
  const goal = (goalRaw || "").trim();
  if (!goal || isLikelyUrl(goal)) {
    clearTimeout(omniDebounceTimer);
    hideOmniSuggestions();
    return;
  }

  // Show instant fallback pills first, then upgrade with /intent-urls
  const fallbackPlan = getMockOmniPlan(goal);
  paintOmniSuggestionsList(fallbackPlan.intentLabel, fallbackPlan.suggestions, goal);

  clearTimeout(omniDebounceTimer);
  const seq = ++omniRequestSeq;
  omniDebounceTimer = setTimeout(async () => {
    const helperSites = await fetchIntentSites(goal);
    if (seq !== omniRequestSeq || urlInput.value.trim() !== goal) return;
    if (helperSites && helperSites.length > 0) {
      paintOmniSuggestionsList(`Goal Plan: ${goal}`, helperSites, goal);
    }
  }, 240);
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
    }).catch(() => {});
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

async function analyzeTilesSnapshot(snapshotTiles) {
  if (!Array.isArray(snapshotTiles) || snapshotTiles.length === 0) return;
  const seq = ++analyzeSeq;

  try {
    const resp = await fetch(`${HELPER_BASE_URL}/analyze`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        goal: currentGoal,
        tiles: snapshotTiles,
        approvedDocsOnly: true
      })
    });
    if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
    const res = await resp.json();
    if (seq !== analyzeSeq) return;

    latestAnalysis = res;

    if (res.activityLogEntry && res.activityLogEntry.details) {
      const verb =
        res.type === "conflict" ? "ALERT" : res.type === "autofill" ? "READ" : "READ";
      logActivity(
        verb,
        `[${res.activityLogEntry.engine || "copilot"}] ${res.activityLogEntry.details}`
      );
    }

    if (res.summary || res.message) {
      if (res.type === "conflict") {
        setHudBadge("red", "CONFLICT DETECTED");
      } else if (res.type === "autofill") {
        setHudBadge("green", "AUTOFILL READY");
      } else if (res.type === "assisted_action") {
        setHudBadge("yellow", "ASSISTED ACTION");
      } else if (res.type === "compare") {
        setHudBadge("yellow", "CROSS-TAB COMPARE");
      }
      hudMessage.textContent = res.message || res.summary;
    }

    evaluateProactiveCopilot();

    // Proactive ElevenLabs voice alert (with automatic window.speechSynthesis fallback on SPEAK_RESULT)
    if (
      voiceEnabled &&
      res.type &&
      res.type !== "none" &&
      res.message &&
      res.message !== lastSpokenMessage
    ) {
      lastSpokenMessage = res.message;
      pendingSpeechText = res.message;
      port.postMessage({ type: "SPEAK", text: res.message });
    }
  } catch (_) {
    // Graceful offline fallback if local-helper (127.0.0.1:4310) is not running
    if (seq !== analyzeSeq) return;
    evaluateProactiveCopilot();
  }
}

function buildBannerFromAnalysis(res) {
  if (!res || !res.message || res.type === "none") return null;

  const idSeed = `${res.type}:${res.message}:${res.payload?.tileId || ""}`;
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
        port.postMessage({
          type: "ASSISTED_ACTION",
          ...res.payload
        });
        logActivity("FILLED", `Approved assisted action on ${res.payload.tileId || "tile"}`);
        setHudBadge("green", "ACTION APPROVED");
        hudMessage.textContent = "Executing user-approved assisted action...";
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

function evaluateProactiveCopilot() {
  updateCheckoutFlashPill();
  if (!copilotBanners) return;

  const banners = [];
  const primaryBanner = buildBannerFromAnalysis(latestAnalysis);
  if (primaryBanner) {
    banners.push(primaryBanner);
  } else {
    banners.push(...getFallbackCopilotBanners());
  }

  copilotBanners.innerHTML = "";

  for (const banner of banners) {
    const el = document.createElement("div");
    el.className = `copilot-banner${banner.severity === "warn" ? " warn" : ""}`;
    const approveBtnHtml = banner.hasApproveAction
      ? `<button type="button" class="banner-approve-btn">${ICONS.check}<span>${escapeHtml(
          banner.approveLabel || "Approve"
        )}</span></button>`
      : "";

    el.innerHTML = `
      <div class="banner-main">
        <div class="banner-head">
          <span class="banner-source-tag">${banner.sourceTag}</span>
          <span class="banner-title">${escapeHtml(banner.title)}</span>
        </div>
        <div class="banner-preview" title="${escapeHtml(banner.preview)}">${escapeHtml(banner.preview)}</div>
      </div>
      <div class="banner-actions">
        ${approveBtnHtml}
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
    el.querySelector(".banner-dismiss-btn").onclick = () => {
      dismissedBanners.add(banner.id);
      evaluateProactiveCopilot();
    };

    copilotBanners.appendChild(el);
  }
  syncCopilotDockVisibility();
}

// Horizontal wheel panning when scrolling over the frosted canvas backdrop (outside live <canvas> viewports)
if (viewportStage) {
  viewportStage.addEventListener(
    "wheel",
    (e) => {
      if (e.target.closest("canvas")) return;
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
      tile.renderFrame(m.data, m.metadata);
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
      layoutEqualWidths(true);
    }
    if (tile) {
      tile.tabId = m.tabId;
      tile.url = m.url || tile.url;
      tile.titleEl.textContent = tile.getDomain(tile.url);
      tile.titleEl.title = tile.url;
      tile.loader.style.display = "none";
      renderTileRail();
      if (focusedTileId === m.tileId) {
        tile.canvas.focus({ preventScroll: true });
      }
      evaluateProactiveCopilot();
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
      if (tile && snap.url) {
        tile.url = snap.url;
        tile.titleEl.textContent = tile.getDomain(snap.url);
        tile.titleEl.title = snap.url;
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

spawnBtn.onclick = async () => {
  const val = urlInput.value.trim();
  if (!val) return;

  if (isLikelyUrl(val)) {
    hideOmniSuggestions();
    spawnTile(val);
    urlInput.value = "";
    return;
  }

  currentGoal = val;
  const helperSites = await fetchIntentSites(val);
  if (helperSites && helperSites.length > 0) {
    openSitesForGoal(helperSites, val);
    return;
  }

  const fallback = getMockOmniPlan(val);
  if (fallback.suggestions.length > 0) {
    openSitesForGoal(fallback.suggestions, val);
  }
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
  currentGoal = "Tech news and GitHub trending";
  const stage = document.getElementById("viewportStage");
  if (stage) stage.scrollTo({ left: 0, top: 0, behavior: "instant" });

  spawnTile("https://news.ycombinator.com", "desktop");
  setTimeout(() => {
    spawnTile("https://github.com/trending", "desktop");
  }, 150);

  setHudBadge("yellow", "TECH WORKFLOW ACTIVE");
  hudMessage.innerHTML = "Monitoring <b>Hacker News</b> discussions alongside <b>GitHub Trending</b> repositories (equal-width split).";
};

presetWiki.onclick = () => {
  clearAllTiles();
  currentGoal = "Research AI across Wikipedia and Reddit";
  const stage = document.getElementById("viewportStage");
  if (stage) stage.scrollTo({ left: 0, top: 0, behavior: "instant" });

  spawnTile("https://en.wikipedia.org/wiki/Artificial_intelligence", "desktop");
  setTimeout(() => {
    spawnTile("https://old.reddit.com/r/technology", "desktop");
  }, 150);

  setHudBadge("green", "RESEARCH WORKFLOW ACTIVE");
  hudMessage.innerHTML = "Cross-referencing <b>Wikipedia</b> knowledge base with live <b>Reddit</b> discussions (equal-width split).";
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

function closeTabGroupsModal() {
  if (tabGroupsModal) tabGroupsModal.classList.add("hidden");
}

if (tabGroupsBtn && tabGroupsModal) {
  tabGroupsBtn.onclick = () => {
    tabGroupsModal.classList.remove("hidden");
    if (tabGroupsList) {
      tabGroupsList.innerHTML = `<div class="activity-empty">Loading Chrome Tab Groups...</div>`;
    }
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
  saveTabGroupBtn.onclick = () => {
    const title = (saveGroupNameInput && saveGroupNameInput.value.trim()) || currentGoal || "MirrorCanvas";
    port.postMessage({ type: "SAVE_TAB_GROUP", title });
  };
}

port.onMessage.addListener((m) => {
  if (m.type === "TAB_GROUPS_LIST" && tabGroupsList) {
    const groups = Array.isArray(m.groups) ? m.groups : [];
    if (groups.length === 0) {
      tabGroupsList.innerHTML = `<div class="activity-empty">No Chrome Tab Groups found in your browser yet. Group some tabs in Chrome or save this board above!</div>`;
      return;
    }
    tabGroupsList.innerHTML = "";
    for (const g of groups) {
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
        <button type="button" class="file-select-btn">Open Group</button>
      `;
      card.querySelector(".file-select-btn").onclick = () => {
        if (g.tabs.length === 0) return;
        currentGoal = g.title;
        g.tabs.slice(0, 6).forEach((t, idx) => {
          setTimeout(() => spawnTile(t.url, currentDefaultMode), idx * 140);
        });
        logActivity("BOARD", `Imported Chrome Tab Group "${g.title}" (${g.tabs.length} tabs)`);
        closeTabGroupsModal();
      };
      tabGroupsList.appendChild(card);
    }
  }

  if (m.type === "TAB_GROUP_SAVED") {
    if (m.ok) {
      setHudBadge("green", "GROUP SAVED");
      hudMessage.textContent = `Saved ${m.count} board tab(s) into a Chrome Tab Group.`;
      logActivity("BOARD", `Saved ${m.count} board tabs to Chrome Tab Group`);
      port.postMessage({ type: "GET_TAB_GROUPS" });
    } else {
      setHudBadge("amber", "SAVE SKIPPED");
      hudMessage.textContent = "Open at least 1 website tile on the board before saving a Tab Group.";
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
