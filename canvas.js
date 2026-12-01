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
  check: `<svg class="lucide-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>`
};

function setHudBadge(color, text) {
  if (!hudBadge) return;
  hudBadge.className = `hud-badge ${color}`;
  hudBadge.innerHTML = `<span class="badge-dot"></span><span>${escapeHtml(text)}</span>`;
}

function createPortBridge() {
  if (typeof chrome !== "undefined" && chrome.runtime && typeof chrome.runtime.connect === "function") {
    return chrome.runtime.connect({ name: "cdp-stream" });
  }

  // Localhost UI preview shim when opened outside chrome-extension://
  const listeners = new Set();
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
        }, 80);
      } else if (msg.type === "SET_VIEWPORT") {
        setTimeout(() => {
          emit({ type: "VIEWPORT_UPDATED", tileId: msg.tileId });
          const tile = tiles.get(msg.tileId);
          paintPreviewCanvas(msg.tileId, tile?.url || "", msg.width, msg.height, msg.mode);
        }, 80);
      } else if (msg.type === "EXTRACT_CONTEXT") {
        const tile = tiles.get(msg.tileId);
        setTimeout(() => {
          emit({
            type: "CONTEXT_SNAPSHOT",
            tileId: msg.tileId,
            url: tile?.url || "",
            title: tile?.getDomain(tile?.url || "") || "",
            text: "",
            formFields: [{ name: "name" }, { name: "email" }, { name: "phone" }, { name: "id" }]
          });
        }, 120);
      } else if (msg.type === "FILL_FIELDS") {
        setTimeout(() => {
          emit({
            type: "FILL_RESULT",
            tileId: msg.tileId,
            filledCount: Array.isArray(msg.fields) ? msg.fields.length : 4
          });
        }, 80);
      }
    }
  };
}

const port = createPortBridge();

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
const closeFileSearchBtn = document.getElementById("closeFileSearchBtn");
const fileSearchInput = document.getElementById("fileSearchInput");
const deviceFileInput = document.getElementById("deviceFileInput");
const fileSearchResults = document.getElementById("fileSearchResults");
const activityDrawer = document.getElementById("activityDrawer");
const activityToggleBtn = document.getElementById("activityToggleBtn");
const collapseActivityBtn = document.getElementById("collapseActivityBtn");
const clearActivityBtn = document.getElementById("clearActivityBtn");
const activityFeed = document.getElementById("activityFeed");
const activityCount = document.getElementById("activityCount");
const activityEdgeCount = document.getElementById("activityEdgeCount");

// Active Tiles, Parked Shelf & Local Mock Copilot State
const tiles = new Map(); // tileId -> TileInstance
const parkedTiles = new Map(); // tileId -> { id, url, mode, title }
const tileContexts = new Map(); // tileId -> { url, title, text, formFields }
const dismissedBanners = new Set();
const approvedBanners = new Set();
const activityEntries = [];
let selectedLocalFile = null;
let activeSuggestions = [];
let activeCheckoutTileId = null;
let focusedTileId = null;
let currentDefaultMode = "desktop";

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
        <canvas width="${this.width}" height="${this.height}" tabindex="0"></canvas>
        <div class="loader-overlay">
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

      port.postMessage({
        type: "TOUCH_EVENT",
        tileId: this.id,
        touchType: "touchStart",
        touchPoints: [{ ratioX, ratioY }]
      });
    });

    window.addEventListener("pointermove", (e) => {
      if (!isPointerDown) return;
      const dist = Math.hypot(e.clientX - startX, e.clientY - startY);
      if (dist > 5) wasDragging = true;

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

  port.postMessage({
    type: "SPAWN_TILE",
    tileId,
    url: targetUrl,
    mode
  });

  return tileId;
}

function destroyTile(tileId) {
  const tile = tiles.get(tileId);
  if (!tile) return;

  tile.card.remove();
  tiles.delete(tileId);
  tileContexts.delete(tileId);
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
  const hasBanners = Boolean(copilotBanners && copilotBanners.children.length > 0);
  const hasCheckout = Boolean(activeCheckoutTileId);
  const hasTiles = tiles.size > 0;
  copilotDock.classList.toggle("hidden", !hasTiles && !hasBanners && !hasCheckout);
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
// TOP #OMNI BAR: LOCAL MOCK GOAL -> SUGGESTED SITE PILLS
// ============================================================
function isLikelyUrl(input) {
  const s = (input || "").trim();
  if (!s || /\s/.test(s)) return false;
  return /^https?:\/\//i.test(s) || /^[a-z0-9-]+(\.[a-z0-9-]+)+([/:?#].*)?$/i.test(s);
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

function hideOmniSuggestions() {
  activeSuggestions = [];
  if (omniSuggestions) omniSuggestions.classList.add("hidden");
  if (omniPills) omniPills.innerHTML = "";
}

function renderOmniSuggestions(goal) {
  const plan = getMockOmniPlan(goal);
  activeSuggestions = plan.suggestions;

  if (!omniSuggestions || !omniPills || activeSuggestions.length === 0) {
    hideOmniSuggestions();
    return;
  }

  if (omniSuggestionsLabel) {
    omniSuggestionsLabel.textContent = plan.intentLabel;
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
    pill.innerHTML = `<span>${item.label}</span><span class="omni-pill-badge">${item.badge}</span>`;
    pill.onclick = () => {
      spawnTile(item.url, currentDefaultMode);
      hideOmniSuggestions();
      urlInput.value = "";
    };
    omniPills.appendChild(pill);
  }

  omniSuggestions.classList.remove("hidden");
}

function openAllSuggested() {
  if (activeSuggestions.length === 0) return;
  const toOpen = [...activeSuggestions];
  hideOmniSuggestions();
  urlInput.value = "";

  toOpen.forEach((item, index) => {
    setTimeout(() => {
      spawnTile(item.url, currentDefaultMode);
    }, index * 140);
  });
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
// BOTTOM PROACTIVE COPILOT DOCK (LOCAL MOCK STATE)
// ============================================================
function updateCheckoutFlashPill() {
  if (!checkoutFlashBtn) return;

  let matchedTile = null;
  for (const tile of tiles.values()) {
    const ctxUrl = tileContexts.get(tile.id)?.url || tile.url || "";
    if (CHECKOUT_PATTERN.test(ctxUrl) || CHECKOUT_PATTERN.test(tile.url || "")) {
      matchedTile = tile;
      break;
    }
  }

  if (matchedTile) {
    if (activeCheckoutTileId !== matchedTile.id) {
      logActivity("ALERT", `Checkout URL detected on ${matchedTile.getDomain(matchedTile.url)} — ready for native jump`);
    }
    activeCheckoutTileId = matchedTile.id;
    checkoutFlashBtn.innerHTML = `${ICONS.lock}<span>Pay on Official Tab • ${escapeHtml(
      matchedTile.getDomain(matchedTile.url)
    )}</span>`;
    checkoutFlashBtn.classList.remove("hidden");
  } else {
    activeCheckoutTileId = null;
    checkoutFlashBtn.classList.add("hidden");
  }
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
        <span class="activity-verb ${verbClass}">${entry.verb}</span>
        <span class="activity-time">${entry.time}</span>
      </div>
      <div class="activity-detail">${entry.detail}</div>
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
// SEARCH-TO-UPLOAD FROSTED GLASS MODAL (LOCAL MOCK DATA)
// ============================================================
const MOCK_LOCAL_FILES = [
  {
    name: "scan_04.pdf",
    size: "420 KB",
    location: "Downloads/Academic",
    content:
      "SSN College of Engineering — Verified Sem 6 grades transcript. Student: Aarav Sharma (Reg: 3122255002067). Semester VI CGPA: 9.14, Algorithms: A+, Computer Networks: A+, Operating Systems: A.",
    preview: "Name: Aarav Sharma • Reg: 3122255002067 • Sem 6 CGPA: 9.14 • Dept: CSE",
    fields: [
      { keys: ["name", "fullname", "student", "applicant"], value: "Aarav Sharma" },
      { keys: ["reg", "roll", "id", "usn"], value: "3122255002067" },
      { keys: ["cgpa", "gpa", "grade", "score", "marks"], value: "9.14" },
      { keys: ["dept", "department", "branch", "course"], value: "Computer Science & Engineering" }
    ]
  },
  {
    name: "id_proof.pdf",
    size: "285 KB",
    location: "Documents/Identity",
    content:
      "Official Student & Identity Card. Full Name: Aarav Sharma, DOB: 14-08-2003, ID Number: ID-2026-4821, Phone: +91 98400 12345, Email: aarav.sharma@ssn.edu.in, City: Chennai.",
    preview: "Name: Aarav Sharma • Phone: +91 98400 12345 • ID: ID-2026-4821 • Email: aarav.sharma@ssn.edu.in",
    fields: [
      { keys: ["name", "fullname", "full_name", "applicant", "passenger"], value: "Aarav Sharma" },
      { keys: ["email", "mail"], value: "aarav.sharma@ssn.edu.in" },
      { keys: ["phone", "mobile", "tel", "contact"], value: "+91 98400 12345" },
      { keys: ["id", "passport", "aadhaar", "pan", "reg", "roll", "address", "city"], value: "ID-2026-4821" }
    ]
  },
  {
    name: "train_ticket_mysore.pdf",
    size: "190 KB",
    location: "Downloads/Travel",
    content:
      "IRCTC Electronic Reservation Slip. PNR: 4521893012, Shatabdi Express (12007), Arrival 16:15 Mysore Junction, Coach B2, Berth 41, Passenger: Aarav Sharma.",
    preview: "Passenger: Aarav Sharma • PNR: 4521893012 • Arrival: 16:15 Mysore • Coach B2/41",
    fields: [
      { keys: ["name", "passenger"], value: "Aarav Sharma" },
      { keys: ["pnr", "booking", "reference"], value: "4521893012" },
      { keys: ["city", "destination", "station"], value: "Mysore Junction" },
      { keys: ["arrival", "time"], value: "16:15" }
    ]
  },
  {
    name: "resume_2026.pdf",
    size: "310 KB",
    location: "Documents/Career",
    content:
      "Aarav Sharma — Software Engineer Intern. Skills: React, TypeScript, Chrome Extensions MV3, CDP Tele-Operation, Python. GitHub: github.com/aaravsharma.",
    preview: "Name: Aarav Sharma • Skills: React, TypeScript, MV3 • Email: aarav.sharma@ssn.edu.in",
    fields: [
      { keys: ["name", "fullname"], value: "Aarav Sharma" },
      { keys: ["email", "mail"], value: "aarav.sharma@ssn.edu.in" },
      { keys: ["github", "portfolio", "url", "website"], value: "https://github.com/aaravsharma" },
      { keys: ["skills", "bio", "summary"], value: "React, TypeScript, Chrome Extensions MV3" }
    ]
  },
  {
    name: "macbook_quote.pdf",
    size: "155 KB",
    location: "Downloads/Invoices",
    content:
      "Apple Education Store Price Quote: MacBook Air M3 13-inch, 16GB Unified Memory, 512GB SSD, Education Price ₹1,04,900 with instant bank cashback.",
    preview: "Model: MacBook Air M3 • RAM: 16GB • Quote: ₹1,04,900 • Student Verified",
    fields: [
      { keys: ["product", "model", "item", "search", "q", "k"], value: "MacBook Air M3 16GB" },
      { keys: ["name", "buyer"], value: "Aarav Sharma" },
      { keys: ["email", "mail"], value: "aarav.sharma@ssn.edu.in" },
      { keys: ["coupon", "code", "promo"], value: "EDU-APPLE-2026" }
    ]
  }
];

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function buildSnippetHtml(content, query) {
  const q = (query || "").trim();
  if (!q) {
    return escapeHtml(content.slice(0, 125)) + (content.length > 125 ? "…" : "");
  }
  const lower = content.toLowerCase();
  const idx = lower.indexOf(q.toLowerCase());
  if (idx === -1) {
    return escapeHtml(content.slice(0, 125)) + (content.length > 125 ? "…" : "");
  }
  const start = Math.max(0, idx - 32);
  const end = Math.min(content.length, idx + q.length + 58);
  const before = (start > 0 ? "…" : "") + escapeHtml(content.slice(start, idx));
  const match = `<mark>${escapeHtml(content.slice(idx, idx + q.length))}</mark>`;
  const after = escapeHtml(content.slice(idx + q.length, end)) + (end < content.length ? "…" : "");
  return before + match + after;
}

function selectLocalDocument(fileObj) {
  selectedLocalFile = fileObj;
  if (attachedFileChip) {
    attachedFileChip.innerHTML = `${ICONS.fileText}<span>${escapeHtml(fileObj.name)}</span>${ICONS.x}`;
    attachedFileChip.classList.remove("hidden");
  }
  if (fileSearchModal) {
    fileSearchModal.classList.add("hidden");
  }
  logActivity("READ", `Selected ${fileObj.name} (${fileObj.preview})`);
  setHudBadge("green", "DOC ATTACHED");
  hudMessage.textContent = `Attached ${fileObj.name} locally for Approve-only form fill.`;
  evaluateProactiveCopilot();
}

function renderFileSearchResults(query = "") {
  if (!fileSearchResults) return;
  const q = query.trim().toLowerCase();
  const terms = q.split(/\s+/).filter(Boolean);

  const matches = MOCK_LOCAL_FILES.filter((f) => {
    if (terms.length === 0) return true;
    const haystack = `${f.name} ${f.location} ${f.content}`.toLowerCase();
    return terms.every((t) => haystack.includes(t));
  });

  if (matches.length === 0) {
    fileSearchResults.innerHTML = `<div class="activity-empty">No local files matched "<b>${escapeHtml(
      query
    )}</b>". Try "sem 6 grades", "id_proof", or "MacBook".</div>`;
    return;
  }

  fileSearchResults.innerHTML = "";
  for (const fileObj of matches) {
    const card = document.createElement("div");
    card.className = "file-result-card";
    card.innerHTML = `
      <div class="file-result-info">
        <div class="file-result-top">
          <span class="file-result-name">${ICONS.fileText}<span>${escapeHtml(fileObj.name)}</span></span>
          <span class="file-result-meta">${escapeHtml(fileObj.size)} • ${escapeHtml(fileObj.location)}</span>
        </div>
        <div class="file-result-snippet">${buildSnippetHtml(fileObj.content, query)}</div>
      </div>
      <button type="button" class="file-select-btn">Select</button>
    `;
    card.querySelector(".file-select-btn").onclick = () => selectLocalDocument(fileObj);
    fileSearchResults.appendChild(card);
  }
}

function openFileSearchModal() {
  if (!fileSearchModal) return;
  fileSearchModal.classList.remove("hidden");
  renderFileSearchResults(fileSearchInput ? fileSearchInput.value : "");
  if (fileSearchInput) {
    fileSearchInput.focus();
  }
}

if (openFileSearchBtn) {
  openFileSearchBtn.onclick = openFileSearchModal;
}
if (attachedFileChip) {
  attachedFileChip.onclick = () => {
    selectedLocalFile = null;
    attachedFileChip.classList.add("hidden");
    evaluateProactiveCopilot();
  };
}
if (closeFileSearchBtn && fileSearchModal) {
  closeFileSearchBtn.onclick = () => fileSearchModal.classList.add("hidden");
}
if (fileSearchModal) {
  fileSearchModal.addEventListener("click", (e) => {
    if (e.target === fileSearchModal) fileSearchModal.classList.add("hidden");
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
      size: `${Math.max(1, Math.round(file.size / 1024))} KB`,
      location: "Local Device",
      content: `Attached local file ${file.name}`,
      preview: "Name: Aarav Sharma • Email: aarav.sharma@ssn.edu.in • Phone: +91 98400 12345",
      fields: [
        { keys: ["name", "fullname"], value: "Aarav Sharma" },
        { keys: ["email", "mail"], value: "aarav.sharma@ssn.edu.in" },
        { keys: ["phone", "mobile"], value: "+91 98400 12345" }
      ]
    });
    deviceFileInput.value = "";
  });
}

function getMockCopilotBanners() {
  if (tiles.size === 0) return [];

  const tileEntries = Array.from(tiles.values()).map((t) => {
    const ctx = tileContexts.get(t.id) || {};
    return {
      tileId: t.id,
      url: ctx.url || t.url || "",
      title: ctx.title || t.getDomain(t.url || ""),
      text: ctx.text || "",
      formFields: Array.isArray(ctx.formFields) ? ctx.formFields : []
    };
  });

  const joined = tileEntries.map((t) => `${t.url} ${t.title} ${t.text}`).join(" ").toLowerCase();
  const focusedTile = tileEntries.find((t) => t.tileId === focusedTileId) || tileEntries[0];
  const banners = [];

  // 1. Travel schedule conflict detection
  const hasTransit = /irctc|redbus|flight|train|makemytrip|goibibo/i.test(joined);
  const hasStay = /agoda|booking|hotel|airbnb|oyorooms|stay/i.test(joined);
  if ((hasTransit && hasStay) || /check-?in|arrival|train.*hotel|hotel.*train/i.test(joined)) {
    banners.push({
      id: "conflict-checkin-arrival",
      severity: "warn",
      sourceTag: `${ICONS.alertTriangle}<span>Cross-Tab Schedule Check</span>`,
      title: "Arrival clashes with check-in",
      preview: "Train arrives 16:15 vs Hotel check-in closes 14:00 • Earlier option saves ₹365",
      approveLabel: "Approve Switch",
      onApprove: () => {
        spawnTile("https://www.irctc.co.in/nget/train-search", "desktop");
        setHudBadge("green", "CONFLICT RESOLVED");
        hudMessage.textContent = "Opened earlier transit schedule side-by-side (Approve-only).";
      }
    });
  }

  // 2. Document-to-Web Autofill suggestion (uses attached file or default id_proof.pdf)
  const formCandidate =
    tileEntries.find((t) => t.formFields.length > 0) ||
    tileEntries.find((t) =>
      /form|apply|register|login|signin|account|checkout|booking|amazon|flipkart|irctc|agoda|scholarships|digilocker/i.test(
        `${t.url} ${t.title}`
      )
    ) ||
    focusedTile;

  if (formCandidate) {
    const doc = selectedLocalFile || MOCK_LOCAL_FILES[1]; // id_proof.pdf default
    const fieldCount = doc.fields.length;

    banners.push({
      id: `autofill-${doc.name}-${formCandidate.tileId}`,
      severity: "info",
      sourceTag: `${ICONS.fileText}<span>${escapeHtml(doc.name)}</span>`,
      title: `Fill ${fieldCount} fields from ${doc.name}?`,
      preview: doc.preview,
      approveLabel: "Approve Fill",
      onApprove: () => {
        port.postMessage({
          type: "FILL_FIELDS",
          tileId: formCandidate.tileId,
          fields: doc.fields
        });
        logActivity("FILLED", `Approved ${fieldCount} fields from ${doc.name} → ${formCandidate.title}`);
        setHudBadge("green", "AUTOFILL APPROVED");
        hudMessage.textContent = `Filled approved fields from ${doc.name} (never auto-submits).`;
      }
    });
  }

  // 3. Multi-store comparison insight (e.g., MacBook Air M3)
  if (tileEntries.length >= 2 && /macbook|amazon|flipkart|apple/i.test(joined) && !(hasTransit && hasStay)) {
    banners.push({
      id: "compare-edu-pricing",
      severity: "info",
      sourceTag: `${ICONS.shoppingBag}<span>Cross-Tab Price Guard</span>`,
      title: "Compare Apple Education Store & bank cashback side-by-side?",
      preview: "Student pricing + instant bank discount check • Verify cart total before checkout",
      approveLabel: "Approve Open",
      onApprove: () => {
        spawnTile("https://www.apple.com/in-edu/store", "desktop");
      }
    });
  }

  return banners.filter((b) => !dismissedBanners.has(b.id) && !approvedBanners.has(b.id));
}

function evaluateProactiveCopilot() {
  updateCheckoutFlashPill();
  if (!copilotBanners) return;

  const banners = getMockCopilotBanners();
  copilotBanners.innerHTML = "";

  for (const banner of banners) {
    const el = document.createElement("div");
    el.className = `copilot-banner${banner.severity === "warn" ? " warn" : ""}`;
    el.innerHTML = `
      <div class="banner-main">
        <div class="banner-head">
          <span class="banner-source-tag">${banner.sourceTag}</span>
          <span class="banner-title">${escapeHtml(banner.title)}</span>
        </div>
        <div class="banner-preview" title="${escapeHtml(banner.preview)}">${escapeHtml(banner.preview)}</div>
      </div>
      <div class="banner-actions">
        <button type="button" class="banner-approve-btn">${ICONS.check}<span>${escapeHtml(banner.approveLabel || "Approve")}</span></button>
        <button type="button" class="banner-dismiss-btn">${ICONS.x}<span>Dismiss</span></button>
      </div>
    `;

    el.querySelector(".banner-approve-btn").onclick = () => {
      approvedBanners.add(banner.id);
      banner.onApprove();
      evaluateProactiveCopilot();
    };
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
port.onMessage.addListener((msg) => {
  if (msg.type === "FRAME") {
    const tile = tiles.get(msg.tileId);
    if (tile) {
      tile.renderFrame(msg.data, msg.metadata);
    }
  }

  if (msg.type === "TILE_READY") {
    const tile = tiles.get(msg.tileId);
    if (tile) {
      tile.tabId = msg.tabId;
      tile.url = msg.url || tile.url;
      tile.titleEl.textContent = tile.getDomain(tile.url);
      tile.loader.style.display = "none";
      renderTileRail();
      if (focusedTileId === msg.tileId) {
        tile.canvas.focus({ preventScroll: true });
      }
      port.postMessage({ type: "EXTRACT_CONTEXT", tileId: msg.tileId });
      evaluateProactiveCopilot();
    }
  }

  if (msg.type === "TILE_NAVIGATED") {
    const tile = tiles.get(msg.tileId);
    if (tile) {
      if (msg.url) {
        tile.url = msg.url;
        tile.titleEl.textContent = tile.getDomain(msg.url);
        tile.titleEl.title = msg.url;
      }
      renderTileRail();
      updateCheckoutFlashPill();
      if (msg.status === "complete") {
        port.postMessage({ type: "EXTRACT_CONTEXT", tileId: msg.tileId });
      }
      evaluateProactiveCopilot();
    }
  }

  if (msg.type === "CONTEXT_SNAPSHOT") {
    tileContexts.set(msg.tileId, {
      url: msg.url,
      title: msg.title,
      text: msg.text,
      formFields: msg.formFields || []
    });
    const tile = tiles.get(msg.tileId);
    const domain = tile ? tile.getDomain(msg.url || tile.url) : "tab";
    const fieldCount = (msg.formFields || []).length;
    logActivity("READ", `Scanned ${domain} (${fieldCount} input${fieldCount === 1 ? "" : "s"} detected)`);
    evaluateProactiveCopilot();
  }

  if (msg.type === "FILL_RESULT") {
    const tile = tiles.get(msg.tileId);
    const domain = tile ? tile.getDomain(tile.url) : "tab";
    if (msg.filledCount > 0) {
      logActivity("FILLED", `Injected ${msg.filledCount} field${msg.filledCount === 1 ? "" : "s"} on ${domain}`);
    }
    setHudBadge("green", "AUTOFILL COMPLETE");
    hudMessage.textContent =
      msg.filledCount > 0
        ? `Populated ${msg.filledCount} field${msg.filledCount === 1 ? "" : "s"} (awaiting your review).`
        : "Approved fill; no matching open text inputs found on this view.";
  }

  if (msg.type === "VIEWPORT_UPDATED") {
    const tile = tiles.get(msg.tileId);
    if (tile) {
      tile.loader.style.display = "none";
    }
  }

  if (msg.type === "ERROR") {
    const tile = tiles.get(msg.tileId);
    if (tile) {
      tile.loader.innerHTML = `<p style="color:#ef4444;">Error: ${msg.error}</p>`;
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

spawnBtn.onclick = () => {
  const val = urlInput.value.trim();
  if (!val) return;

  if (isLikelyUrl(val)) {
    hideOmniSuggestions();
    spawnTile(val);
    urlInput.value = "";
    return;
  }

  renderOmniSuggestions(val);
  if (activeSuggestions.length > 0) {
    openAllSuggested();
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
    fileSearchModal.classList.add("hidden");
  }
});

// Initial state
updateUIState();
renderSideShelf();
renderActivityFeed();
evaluateProactiveCopilot();
