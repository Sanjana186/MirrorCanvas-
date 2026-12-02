const MOBILE_VIEWPORT = { width: 412, height: 600 };
const DESKTOP_VIEWPORT = { width: 850, height: 620 };
const MOBILE_UA =
  "Mozilla/5.0 (Linux; Android 13; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Mobile Safari/537.36";
const DESKTOP_UA =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36";

chrome.action.onClicked.addListener(async () => {
  chrome.tabs.create({ url: chrome.runtime.getURL("canvas.html") });
});

// Map of tileId -> { tabId, windowId, isAttached, url, mode, width, height, nativeJumped, lastFrameAt, lastText, lastSnapshotHash }
const activeTiles = new Map();
let activePort = null;
let snapshotDebounceTimer = null;
let voiceAlertsEnabled = true;

async function ensureOffscreenAudio() {
  if (!chrome.offscreen) return false;
  try {
    const existing = await chrome.offscreen.hasDocument();
    if (!existing) {
      await chrome.offscreen.createDocument({
        url: "offscreen.html",
        reasons: ["AUDIO_PLAYBACK"],
        justification: "Play ElevenLabs proactive voice alerts and transcribe mic input"
      });
    }
    return true;
  } catch (_) {
    return false;
  }
}

async function speakAlert(text) {
  if (!voiceAlertsEnabled || !text) return { ok: false, reason: "muted" };
  const ready = await ensureOffscreenAudio();
  if (!ready) return { ok: false, reason: "offscreen_unavailable" };
  return chrome.runtime.sendMessage({
    target: "offscreen",
    type: "OFFSCREEN_SPEAK",
    text
  }).catch(() => ({ ok: false }));
}

const PAYMENT_URL_RE = /(razorpay|stripe\.com|paytm|phonepe|billdesk|ccavenue|juspay|cashfree|\/checkout|\/payment|\/pay\b|\/upi\b|3dsecure|acs\.|netbanking)/i;

function isPaymentUrl(url) {
  return Boolean(url && PAYMENT_URL_RE.test(url));
}

function textDiffRatio(prev = "", next = "") {
  if (!prev && !next) return 0;
  if (!prev || !next) return 1;
  if (prev === next) return 0;
  const maxLen = Math.max(prev.length, next.length);
  const a = new Set(prev.toLowerCase().split(/\s+/).filter(Boolean));
  const b = new Set(next.toLowerCase().split(/\s+/).filter(Boolean));
  let overlap = 0;
  for (const w of a) if (b.has(w)) overlap++;
  const union = a.size + b.size - overlap;
  const jaccardDiff = union === 0 ? 0 : 1 - overlap / union;
  const lenDiff = Math.abs(prev.length - next.length) / maxLen;
  return Math.max(jaccardDiff, lenDiff);
}

async function extractTileSnapshot(tileId, tile) {
  if (!tile || !tile.isAttached) return null;
  const lastClickX = tile.lastClick && Date.now() - tile.lastClick.at < 30000 ? tile.lastClick.x : -1;
  const lastClickY = tile.lastClick && Date.now() - tile.lastClick.at < 30000 ? tile.lastClick.y : -1;

  const res = await sendCdp(tile.tabId, "Runtime.evaluate", {
    returnByValue: true,
    expression: `(() => {
      const vh = window.innerHeight || 800;
      const vw = window.innerWidth || 1000;
      const clickX = ${lastClickX};
      const clickY = ${lastClickY};

      // Light, fast visibility check (avoids getComputedStyle layout thrashing on hundreds of nodes)
      const isVisible = (el) => {
        if (!el) return false;
        const r = el.getBoundingClientRect();
        return r.width > 0 && r.height > 0;
      };

      const viewportOverlapArea = (el) => {
        if (!el) return 0;
        const r = el.getBoundingClientRect();
        const ox = Math.max(0, Math.min(r.right, vw) - Math.max(r.left, 0));
        const oy = Math.max(0, Math.min(r.bottom, vh) - Math.max(r.top, 0));
        return ox * oy;
      };

      const isInViewport = (el) => viewportOverlapArea(el) > 0;

      // Exclude navigation, footers, sidebars, logged-in identity rail chrome, and hidden UI
      const isChromeNoise = (el) => {
        if (!el || !el.closest) return false;
        return Boolean(
          el.closest(
            'nav, footer, aside, [role="navigation"], [role="banner"], [role="contentinfo"], [role="complementary"], .cookie-banner, #cookie-banner, [aria-hidden="true"], .scaffold-layout__sidebar, .scaffold-layout__aside, .feed-identity-module'
          )
        );
      };

      const getLabel = (el) => {
        if (el.id) {
          const lbl = document.querySelector('label[for="' + CSS.escape(el.id) + '"]');
          if (lbl && lbl.innerText) return lbl.innerText.trim();
        }
        const wrap = el.closest('label');
        if (wrap && wrap.innerText) return wrap.innerText.trim();
        const prev = el.previousElementSibling;
        const prevTxt = prev && prev.innerText && prev.innerText.trim().length <= 45 ? prev.innerText.trim() : '';
        return (
          el.getAttribute('aria-label') ||
          el.getAttribute('placeholder') ||
          prevTxt ||
          el.getAttribute('name') ||
          el.id ||
          ''
        ).trim();
      };

      // 1. Structured Data (JSON-LD) first
      const structuredData = [];
      const structuredTypes = [];
      document.querySelectorAll('script[type="application/ld+json"]').forEach((sc) => {
        if (structuredData.length >= 6) return;
        try {
          const raw = JSON.parse(sc.textContent || '');
          const items = Array.isArray(raw) ? raw : raw['@graph'] ? raw['@graph'] : [raw];
          for (const it of items) {
            if (!it || typeof it !== 'object') continue;
            const t = it['@type'];
            if (t) {
              (Array.isArray(t) ? t : [t]).forEach((x) => structuredTypes.push(String(x)));
            }
            const compact = {};
            for (const k of ['@type', 'name', 'headline', 'description', 'brand', 'sku', 'price', 'priceCurrency', 'offers', 'aggregateRating', 'hiringOrganization', 'jobLocation', 'baseSalary', 'datePosted', 'validThrough', 'employmentType']) {
              if (it[k] !== undefined) compact[k] = it[k];
            }
            if (Object.keys(compact).length > 1) {
              structuredData.push(compact);
            }
          }
        } catch (_) {}
      });

      // 2. Readability & Privacy Hints
      const hasPasswordInput = Boolean(document.querySelector('input[type="password"]'));
      const sensitiveInputCount = Array.from(document.querySelectorAll('input, textarea')).filter((el) => {
        const t = (el.getAttribute('type') || '').toLowerCase();
        const meta = (getLabel(el) + ' ' + (el.name || '') + ' ' + (el.id || '')).toLowerCase();
        return t === 'password' || /(card\\s*no|credit\\s*card|debit\\s*card|cvv|cvc|otp|upi\\s*pin|mpin|atm\\s*pin|aadhaar|aadhar)/i.test(meta);
      }).length;

      const hasPdfEmbed = Boolean(
        document.querySelector('embed[type="application/pdf"], object[type="application/pdf"], iframe[src*=".pdf"]') ||
        (document.contentType && document.contentType.includes('pdf'))
      );

      let bigCanvasArea = 0;
      document.querySelectorAll('canvas').forEach((c) => {
        if (!isVisible(c)) return;
        const r = c.getBoundingClientRect();
        bigCanvasArea += r.width * r.height;
      });
      const isCanvasDominant = bigCanvasArea > vw * vh * 0.35;

      let blockedIframeCount = 0;
      document.querySelectorAll('iframe').forEach((f) => {
        if (!isVisible(f)) return;
        try {
          const _ = f.contentDocument && f.contentDocument.body;
        } catch (_) {
          blockedIframeCount += 1;
        }
      });

      const hasPrimaryMedia = Boolean(document.querySelector('video, audio, ytd-player, #movie_player'));
      const hasChatComposer = Boolean(document.querySelector('#prompt-textarea, [data-testid="prompt-textarea"], [aria-label*="Message" i][contenteditable="true"]'));
      const hasFormElement = Boolean(document.querySelector('form'));
      const hasArticle = Boolean(document.querySelector('article, main'));

      // 3. Content-Item Segmentation (Feed Posts / Cards / Articles) + Viewport-First Extraction
      const root = document.querySelector('main, article, [role="main"]') || document.body;
      const clickedEl = clickX >= 0 && clickY >= 0 ? document.elementFromPoint(clickX, clickY) : null;
      let selectedText = '';
      let selectionAnchorEl = null;
      try {
        const sel = window.getSelection();
        selectedText = String(sel || '').trim().slice(0, 400);
        if (sel && sel.anchorNode) {
          selectionAnchorEl = sel.anchorNode.nodeType === 1 ? sel.anchorNode : sel.anchorNode.parentElement;
        }
      } catch (_) {}

      // Detect repeated feed/item containers so a social/news feed is segmented into individual items
      const itemSelector = '[data-urn*="activity"], .feed-shared-update-v2, article, [role="article"], [data-testid="tweet"], shreddit-post';
      let primaryItemEl = null;
      let isFeedPage = false;
      if (root) {
        const itemCandidates = Array.from(root.querySelectorAll(itemSelector)).filter(
          (el) => isVisible(el) && !isChromeNoise(el) && (el.innerText || '').trim().length >= 40
        );
        if (itemCandidates.length >= 2) {
          isFeedPage = true;
        }
        if (itemCandidates.length >= 1) {
          let bestScore = -1;
          for (const item of itemCandidates) {
            const area = viewportOverlapArea(item);
            if (area <= 0) continue;
            const r = item.getBoundingClientRect();
            const centerDist = Math.abs((r.top + r.bottom) / 2 - vh / 2);
            let score = area / Math.max(1, vw * vh) + Math.max(0, 1 - centerDist / vh) * 0.5;
            if (selectionAnchorEl && item.contains(selectionAnchorEl)) score += 2.0;
            if (clickedEl && item.contains(clickedEl)) score += 1.2;
            if (score > bestScore) {
              bestScore = score;
              primaryItemEl = item;
            }
          }
        }
      }

      const primaryItemSummary = primaryItemEl
        ? (primaryItemEl.innerText || '').replace(/\\s+/g, ' ').trim().slice(0, 320)
        : '';

      // Extract structured blocks in PRIORITY ORDER:
      //   (a) Primary visible item (exact post/card the user is viewing)
      //   (b) Other visible viewport blocks
      //   (c) Structured spec tables/key-values anywhere on the page
      //   (d) Remaining offscreen context blocks
      const blocks = [];
      const seenTexts = new Set();
      let bIdx = 0;
      const MAX_BLOCKS = 90;

      const pushBlock = (kind, text, el, headingCtx, isPrimary) => {
        if (bIdx >= MAX_BLOCKS) return;
        const clean = String(text || '').replace(/\\s+/g, ' ').trim();
        if (clean.length < 3) return;
        const sig = kind + ':' + clean.slice(0, 90).toLowerCase();
        if (seenTexts.has(sig)) return;
        seenTexts.add(sig);
        bIdx += 1;
        blocks.push({
          blockId: 'dom-b' + bIdx,
          kind,
          headingContext: headingCtx || undefined,
          text: clean.slice(0, 520),
          viewportVisible: el ? isInViewport(el) : false,
          isPrimaryViewportItem: Boolean(isPrimary),
          position: bIdx,
          readMethod: 'DOM'
        });
      };

      // (a) Extract the exact primary visible feed post / article item first!
      if (primaryItemEl) {
        const itemHeadingEl = primaryItemEl.querySelector('h1, h2, h3, h4, .update-components-actor__title, [dir="ltr"] strong');
        const itemHeading = itemHeadingEl ? (itemHeadingEl.innerText || '').replace(/\\s+/g, ' ').trim().slice(0, 80) : 'Active Post';
        const itemNodes = primaryItemEl.querySelectorAll('h1, h2, h3, h4, p, li, pre, code, .feed-shared-update-v2__description, .update-components-text');
        let addedFromItem = 0;
        for (const el of itemNodes) {
          if (addedFromItem >= 24) break;
          if (!isVisible(el)) continue;
          const txt = (el.innerText || '').replace(/\\s+/g, ' ').trim();
          if (txt.length < 12) continue;
          const tag = el.tagName.toLowerCase();
          const kind = tag === 'li' ? 'list' : 'paragraph';
          pushBlock(kind, txt, el, itemHeading, true);
          addedFromItem += 1;
        }
        // Fallback if the feed post uses nested <span>/<div> without <p>
        if (addedFromItem === 0 && primaryItemSummary.length >= 20) {
          pushBlock('paragraph', (primaryItemEl.innerText || '').replace(/\\s+/g, ' ').trim().slice(0, 520), primaryItemEl, itemHeading, true);
        }
      }

      // (b, c, d) Scan main content and bucket by viewport visibility & structural value
      if (root) {
        const walkerSelector = 'h1, h2, h3, h4, table tr, dl, pre, p, li';
        const nodes = root.querySelectorAll(walkerSelector);
        let currentHeading = '';
        const inViewQueue = [];
        const structQueue = [];
        const offscreenQueue = [];

        let scannedNodes = 0;
        for (const el of nodes) {
          scannedNodes += 1;
          if (scannedNodes > 350 && inViewQueue.length >= 24) break;
          if (scannedNodes > 600) break;
          if (!isVisible(el) || isChromeNoise(el)) continue;
          if (primaryItemEl && primaryItemEl.contains(el)) continue;
          const tag = el.tagName.toLowerCase();
          const inView = isInViewport(el);

          if (tag === 'h1' || tag === 'h2' || tag === 'h3' || tag === 'h4') {
            const hTxt = (el.innerText || '').replace(/\\s+/g, ' ').trim();
            if (hTxt && hTxt.length <= 100) {
              currentHeading = hTxt;
              (inView ? inViewQueue : offscreenQueue).push({ kind: 'paragraph', text: hTxt, el, heading: currentHeading });
            }
          } else if (tag === 'tr') {
            const cells = Array.from(el.querySelectorAll('th, td'))
              .map((c) => (c.innerText || '').replace(/\\s+/g, ' ').trim())
              .filter(Boolean);
            if (cells.length >= 2) {
              const rowTxt = cells.length === 2 ? (cells[0] + ': ' + cells[1]) : cells.join(' | ');
              const kind = cells.length === 2 ? 'key_value' : 'table_row';
              (inView ? inViewQueue : structQueue).push({ kind, text: rowTxt, el, heading: currentHeading });
            }
          } else if (tag === 'dl') {
            el.querySelectorAll('dt').forEach((dt) => {
              const dd = dt.nextElementSibling;
              if (dd && dd.tagName.toLowerCase() === 'dd') {
                const k = (dt.innerText || '').replace(/\\s+/g, ' ').trim();
                const v = (dd.innerText || '').replace(/\\s+/g, ' ').trim();
                if (k && v) (inView ? inViewQueue : structQueue).push({ kind: 'key_value', text: k + ': ' + v, el: dt, heading: currentHeading });
              }
            });
          } else if (tag === 'pre') {
            const txt = (el.innerText || '').replace(/\\s+/g, ' ').trim();
            if (txt.length >= 16) {
              (inView ? inViewQueue : offscreenQueue).push({ kind: 'paragraph', text: txt, el, heading: currentHeading || 'Code' });
            }
          } else if (tag === 'li') {
            if (el.closest('nav, header, footer')) continue;
            const txt = (el.innerText || '').replace(/\\s+/g, ' ').trim();
            if (txt.length >= 10 && txt.length <= 400) {
              (inView ? inViewQueue : offscreenQueue).push({ kind: 'list', text: txt, el, heading: currentHeading });
            }
          } else if (tag === 'p') {
            const txt = (el.innerText || '').replace(/\\s+/g, ' ').trim();
            if (txt.length >= 16) {
              (inView ? inViewQueue : offscreenQueue).push({ kind: 'paragraph', text: txt, el, heading: currentHeading });
            }
          }
        }

        // Pack viewport blocks first, then structured tables/specs, then remaining offscreen blocks
        for (const item of inViewQueue) {
          if (bIdx >= MAX_BLOCKS) break;
          pushBlock(item.kind, item.text, item.el, item.heading, !primaryItemEl);
        }
        for (const item of structQueue) {
          if (bIdx >= MAX_BLOCKS) break;
          pushBlock(item.kind, item.text, item.el, item.heading, false);
        }
        // On multi-post feeds, keep offscreen feed noise minimal so the active visible post dominates
        const offscreenCap = isFeedPage ? Math.min(MAX_BLOCKS, bIdx + 10) : MAX_BLOCKS;
        for (const item of offscreenQueue) {
          if (bIdx >= offscreenCap) break;
          pushBlock(item.kind, item.text, item.el, item.heading, false);
        }
      }

      // Fast text summary centered on active viewport item (not top-of-feed sidebar chrome!)
      let cleanText = '';
      if (primaryItemEl) {
        cleanText = (primaryItemEl.innerText || '').replace(/\\n{3,}/g, '\\n\\n').trim().slice(0, 4500);
      } else if (root) {
        cleanText = (root.innerText || '').replace(/\\n{3,}/g, '\\n\\n').trim().slice(0, 4500);
      }

      // 4. Tag safe form inputs (STRICTLY skip password, card, cvv, otp, pin, aadhaar)
      const inputs = [];
      let inIdx = 0;
      document.querySelectorAll('input, textarea, select, [contenteditable="true"]').forEach((el) => {
        if (inIdx >= 25 || !isVisible(el)) return;
        const type = (el.getAttribute('type') || el.tagName).toLowerCase();
        if (type === 'hidden' || type === 'submit' || type === 'button') return;
        const label = getLabel(el);
        const sensitive =
          type === 'password' ||
          /(password|passwd|card\\s*(?:no|number)?|credit\\s*card|debit\\s*card|cvv|cvc|upi\\s*pin|mpin|atm\\s*pin|\\botp\\b|secret|aadhaar|aadhar)/i.test(
            label + ' ' + (el.name || '') + ' ' + (el.id || '')
          );
        if (sensitive) return;
        const mcId = 'mc-in-' + inIdx++;
        el.setAttribute('data-mc-id', mcId);
        inputs.push({
          id: mcId,
          tag: el.tagName.toLowerCase(),
          type,
          name: el.name || '',
          label: label.slice(0, 80),
          value: (el.value !== undefined ? el.value : el.innerText || '').slice(0, 120),
          viewportVisible: isInViewport(el)
        });
      });

      // 5. Tag visible clickable actions
      const actions = [];
      let actIdx = 0;
      document.querySelectorAll('button, a[href], [role="button"], input[type="submit"]').forEach((el) => {
        if (actIdx >= 30 || !isVisible(el)) return;
        const txt = (el.innerText || el.value || el.getAttribute('aria-label') || '').replace(/\\s+/g, ' ').trim();
        if (!txt || txt.length > 90) return;
        const mcId = 'mc-act-' + actIdx++;
        el.setAttribute('data-mc-id', mcId);
        actions.push({ id: mcId, tag: el.tagName.toLowerCase(), text: txt });
      });

      const docH = Math.max(1, (document.documentElement.scrollHeight || 1) - vh);
      const scrollRatio = Number(Math.max(0, Math.min(1, (window.scrollY || 0) / docH)).toFixed(2));
      const lastClickedText = clickedEl ? (clickedEl.innerText || '').replace(/\\s+/g, ' ').trim().slice(0, 140) : '';

      const tableCount = document.querySelectorAll('table').length;
      const cardCount = document.querySelectorAll('[class*="product" i], [class*="card" i], [data-component-type="s-search-result"]').length;

      return {
        url: location.href,
        title: document.title || '',
        text: cleanText,
        blocks,
        structuredData,
        structuredTypes,
        selectedText,
        lastClickedText,
        primaryItemSummary,
        scrollRatio,
        inputs,
        actions,
        domHints: {
          hasPasswordInput,
          hasSensitiveInputs: sensitiveInputCount > 0,
          hasPdfEmbed,
          isCanvasDominant,
          blockedIframeCount,
          hasPrimaryMedia,
          hasChatComposer,
          hasFormElement,
          hasArticle,
          isFeedPage,
          tableCount,
          cardCount,
          domEmpty: cleanText.replace(/\\s+/g, '').length < 30 && blocks.length === 0
        }
      };
    })()`
  });

  return res && res.result ? res.result.value : null;
}

function buildMeaningfulSnapshotSig(snap) {
  if (!snap) return "";
  const url = String(snap.url || "");
  const title = String(snap.title || "");
  const primarySig = String(snap.primaryItemSummary || "").slice(0, 140);
  const inputSig = (snap.inputs || []).map((i) => `${i.label}=${i.value}`).join("|");
  const structSig = (snap.blocks || [])
    .filter((b) => b.isPrimaryViewportItem || b.kind === "table_row" || b.kind === "key_value" || b.kind === "form")
    .slice(0, 15)
    .map((b) => b.text.slice(0, 80))
    .join("|");
  return `${url}::${title}::${primarySig}::${inputSig}::${structSig}::${snap.selectedText || ""}`;
}

async function collectAndSendSnapshots(force = false) {
  if (!activePort || activeTiles.size === 0) return;
  const snapshots = [];
  let changed = force;

  for (const [tileId, tile] of activeTiles.entries()) {
    if (!tile.isAttached) continue;
    const snap = await extractTileSnapshot(tileId, tile);
    if (!snap) continue;
    const nextSig = buildMeaningfulSnapshotSig(snap);
    if (
      nextSig !== tile.lastSnapshotHash ||
      textDiffRatio(tile.lastText || "", (snap.text || "").slice(0, 2500)) > 0.25
    ) {
      changed = true;
    }
    tile.lastSnapshotHash = nextSig;
    tile.lastText = (snap.text || "").slice(0, 2500);
    tile.url = snap.url || tile.url;
    tile.hasSensitiveInputs = Boolean(snap.domHints && (snap.domHints.hasPasswordInput || snap.domHints.hasSensitiveInputs));
    snapshots.push({ tileId, ...snap });
  }

  if (changed && snapshots.length > 0) {
    try {
      activePort.postMessage({ type: "TILES_SNAPSHOT", tiles: snapshots });
    } catch (_) {}
  }
}

function scheduleSnapshot(delayMs = 1500, force = false) {
  if (snapshotDebounceTimer) clearTimeout(snapshotDebounceTimer);
  snapshotDebounceTimer = setTimeout(() => {
    collectAndSendSnapshots(force).catch(() => {});
  }, delayMs);
}

async function fillFieldOnTile(tile, fieldId, value) {
  if (!tile || !tile.isAttached) return false;
  const safeId = String(fieldId || "").replace(/"/g, '\\"');
  const valStr = String(value ?? "");
  const prep = await sendCdp(tile.tabId, "Runtime.evaluate", {
    returnByValue: true,
    expression: `(() => {
      let el = ${safeId ? `document.querySelector('[data-mc-id="${safeId}"]')` : "null"};
      if (!el) {
        el = document.querySelector('#prompt-textarea, [contenteditable="true"], textarea, input[type="search"], input[type="text"]');
      }
      if (!el) return { ok: false };
      el.scrollIntoView({ block: 'center', behavior: 'instant' });
      el.focus();
      if (el.isContentEditable) {
        try {
          const sel = window.getSelection();
          const range = document.createRange();
          range.selectNodeContents(el);
          sel.removeAllRanges();
          sel.addRange(range);
        } catch (_) {}
        const inserted = document.execCommand('insertText', false, ${JSON.stringify(valStr)});
        if (!inserted) {
          el.innerText = ${JSON.stringify(valStr)};
          el.dispatchEvent(new InputEvent('input', { bubbles: true, data: ${JSON.stringify(valStr)} }));
        }
        return { ok: true, isContentEditable: true };
      }
      const proto = el.tagName === 'TEXTAREA' ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
      const desc = Object.getOwnPropertyDescriptor(proto, 'value');
      if (desc && desc.set) {
        desc.set.call(el, ${JSON.stringify(valStr)});
      } else {
        el.value = ${JSON.stringify(valStr)};
      }
      el.dispatchEvent(new Event('input', { bubbles: true }));
      el.dispatchEvent(new Event('change', { bubbles: true }));
      return { ok: true, isContentEditable: false };
    })()`
  });
  return Boolean(prep && prep.result && prep.result.value && prep.result.value.ok);
}

async function clickTaggedElementOnTile(tile, targetId) {
  if (!tile || !tile.isAttached || !targetId) return false;
  const rectRes = await sendCdp(tile.tabId, "Runtime.evaluate", {
    returnByValue: true,
    expression: `(() => {
      const el = document.querySelector('[data-mc-id="${targetId.replace(/"/g, '\\"')}"]');
      if (!el) return null;
      el.scrollIntoView({ block: 'center', behavior: 'instant' });
      const r = el.getBoundingClientRect();
      return { x: Math.round(r.left + r.width / 2), y: Math.round(r.top + r.height / 2) };
    })()`
  });
  const pt = rectRes && rectRes.result ? rectRes.result.value : null;
  if (!pt) return false;
  await sendCdp(tile.tabId, "Input.dispatchMouseEvent", { type: "mouseMoved", x: pt.x, y: pt.y });
  await sendCdp(tile.tabId, "Input.dispatchMouseEvent", { type: "mousePressed", x: pt.x, y: pt.y, button: "left", clickCount: 1 });
  await sendCdp(tile.tabId, "Input.dispatchMouseEvent", { type: "mouseReleased", x: pt.x, y: pt.y, button: "left", clickCount: 1 });
  return true;
}

// Helper to restore spatial viewport if user interacted after jumping to native tab
async function restoreSpatialViewport(tile) {
  if (!tile || !tile.isAttached || !tile.nativeJumped) return;
  tile.nativeJumped = false;
  try {
    if (tile.mode === "desktop") {
      await sendCdp(tile.tabId, "Emulation.setUserAgentOverride", { userAgent: "" });
    } else {
      await sendCdp(tile.tabId, "Emulation.setUserAgentOverride", {
        userAgent: MOBILE_UA,
        platform: "Linux armv8l"
      });
    }
    await sendCdp(tile.tabId, "Emulation.setDeviceMetricsOverride", {
      width: tile.width,
      height: tile.height,
      deviceScaleFactor: 1,
      mobile: tile.mode !== "desktop",
      fitWindow: false
    });
    await sendCdp(tile.tabId, "Emulation.setTouchEmulationEnabled", {
      enabled: tile.mode !== "desktop",
      configuration: tile.mode !== "desktop" ? "mobile" : "desktop"
    });
  } catch (_) {}
}

function notifyTileDisconnected(tileId, reason = "detached") {
  if (!activePort || !tileId) return;
  try {
    activePort.postMessage({ type: "TILE_DISCONNECTED", tileId, reason });
  } catch (_) {}
}

// Safe CDP execution helper
async function sendCdp(tabId, method, params) {
  if (!tabId) return null;
  try {
    return await chrome.debugger.sendCommand({ tabId }, method, params);
  } catch (err) {
    if (err.message && err.message.includes("Detached")) {
      for (const [tileId, tile] of activeTiles.entries()) {
        if (tile.tabId === tabId) {
          tile.isAttached = false;
          activeTiles.delete(tileId);
          notifyTileDisconnected(tileId, "debugger_detached");
        }
      }
    }
    return null;
  }
}

// Global debugger detach listener
chrome.debugger.onDetach.addListener((source, reason) => {
  for (const [tileId, tile] of activeTiles.entries()) {
    if (tile.tabId === source.tabId) {
      tile.isAttached = false;
      activeTiles.delete(tileId);
      notifyTileDisconnected(tileId, reason || "debugger_detached");
    }
  }
});

chrome.tabs.onRemoved.addListener((tabId) => {
  for (const [tileId, tile] of activeTiles.entries()) {
    if (tile.tabId === tabId) {
      tile.isAttached = false;
      activeTiles.delete(tileId);
      notifyTileDisconnected(tileId, "tab_closed");
    }
  }
});

let globalFocusedTileId = null;

function startTileScreencast(tile) {
  if (!tile || !tile.isAttached || tile.screencasting) return;
  tile.screencasting = true;
  const sw = tile.streamWidth || tile.width || DESKTOP_VIEWPORT.width;
  const sh = tile.streamHeight || tile.height || DESKTOP_VIEWPORT.height;
  sendCdp(tile.tabId, "Page.startScreencast", {
    format: "jpeg",
    quality: 64,
    maxWidth: Math.round(sw),
    maxHeight: Math.round(sh),
    everyNthFrame: 1
  }).catch(() => {
    tile.screencasting = false;
  });
}

function stopTileScreencast(tile) {
  if (!tile || !tile.isAttached || !tile.screencasting) return;
  tile.screencasting = false;
  sendCdp(tile.tabId, "Page.stopScreencast", {}).catch(() => {});
}

function syncScreencastFocus(activeId) {
  if (activeId) globalFocusedTileId = activeId;
  for (const [tId, tile] of activeTiles.entries()) {
    if (!tile || !tile.isAttached) continue;
    if (tId === globalFocusedTileId) {
      startTileScreencast(tile);
    } else if (tile.loadDone) {
      // Stop Chrome from encoding 60 FPS JPEGs for idle unfocused tabs!
      stopTileScreencast(tile);
    }
  }
}

// Update tile URL when page navigates to a new site/page & detect payment gates
chrome.tabs.onUpdated.addListener((tabId, changeInfo) => {
  for (const [tileId, tile] of activeTiles.entries()) {
    if (tile.tabId !== tabId) continue;
    if (changeInfo.url) {
      tile.url = changeInfo.url;
      if (isPaymentUrl(changeInfo.url) && activePort) {
        try {
          activePort.postMessage({ type: "PAYMENT_DETECTED", tileId, url: changeInfo.url });
          speakAlert("Payment page detected. Click Pay on Official Tab when you're ready.");
        } catch (_) {}
      }
    }
    if (changeInfo.status === "loading" && activePort) {
      tile.loadDone = false;
      startTileScreencast(tile);
      try {
        activePort.postMessage({ type: "TILE_LOADING", tileId, url: changeInfo.url || tile.url });
      } catch (_) {}
    }
    if (changeInfo.status === "complete") {
      tile.loadDone = true;
      if (activePort) {
        try {
          activePort.postMessage({ type: "TILE_LOAD_COMPLETE", tileId, url: tile.url });
        } catch (_) {}
      }
      // Capture an immediate frame ONLY if screencast didn't already paint within 220ms
      setTimeout(() => {
        if (!tile.isAttached || Date.now() - (tile.lastScreencastAt || 0) < 220) return;
        sendCdp(tabId, "Page.captureScreenshot", { format: "jpeg", quality: 68 }).then((res) => {
          if (res && res.data && activePort) {
            tile.lastFrameAt = Date.now();
            try {
              activePort.postMessage({ type: "FRAME", tileId, data: res.data });
            } catch (_) {}
          }
        }).catch(() => {});
      }, 150);
      // After initial paint settles, pause screencast on unfocused background tabs so Chrome stays fast!
      setTimeout(() => {
        if (tile.isAttached && tile.loadDone && globalFocusedTileId && globalFocusedTileId !== tileId) {
          stopTileScreencast(tile);
        }
      }, 1000);
      scheduleSnapshot(3000, false);
    }
  }
});

chrome.runtime.onConnect.addListener((port) => {
  if (port.name !== "cdp-stream") return;
  activePort = port;

  async function cleanupTile(tileId) {
    const tile = activeTiles.get(tileId);
    if (!tile) return;
    activeTiles.delete(tileId);
    try {
      await chrome.debugger.detach({ tabId: tile.tabId });
    } catch (_) {}
    try {
      if (tile.windowId) {
        await chrome.windows.remove(tile.windowId);
      } else {
        await chrome.tabs.remove(tile.tabId);
      }
    } catch (_) {}
  }

  async function cleanupAllTiles() {
    for (const tileId of Array.from(activeTiles.keys())) {
      await cleanupTile(tileId);
    }
  }

  let focusedTileId = null;

  // Screencast frame & file chooser listener multiplexed across all active tiles
  const onEvent = (source, method, params) => {
    let matchedTileId = null;
    for (const [tId, tile] of activeTiles.entries()) {
      if (tile.tabId === source.tabId) {
        matchedTileId = tId;
        break;
      }
    }
    if (!matchedTileId) return;

    if (method === "Page.screencastFrame") {
      const tile = activeTiles.get(matchedTileId);
      const now = Date.now();
      const sessionId = params.sessionId;
      if (tile) {
        tile.lastScreencastAt = now;
        const isFocused = !focusedTileId || focusedTileId === matchedTileId;
        const minInterval = isFocused ? 50 : 600;
        const firstFrame = !tile.lastFrameAt;
        if (!firstFrame && now - tile.lastFrameAt < minInterval) {
          // Drop skipped frame immediately and ACK so compositor stays unblocked
          sendCdp(source.tabId, "Page.screencastFrameAck", { sessionId });
          return;
        }
        tile.lastFrameAt = now;
        // True CDP backpressure: hold ACK until canvas.js finishes drawing (with 220ms safety auto-ACK!)
        if (tile.ackTimer) clearTimeout(tile.ackTimer);
        tile.pendingAckSessionId = sessionId;
        tile.ackTimer = setTimeout(() => {
          if (tile.pendingAckSessionId === sessionId) {
            tile.pendingAckSessionId = null;
            sendCdp(source.tabId, "Page.screencastFrameAck", { sessionId });
          }
        }, 220);
      } else {
        sendCdp(source.tabId, "Page.screencastFrameAck", { sessionId });
      }
      try {
        port.postMessage({
          type: "FRAME",
          tileId: matchedTileId,
          sessionId,
          data: params.data,
          metadata: params.metadata
        });
      } catch (_) {}
    }

    if (method === "Page.fileChooserOpened") {
      port.postMessage({
        type: "FILE_CHOOSER_OPENED",
        tileId: matchedTileId,
        mode: params.mode,
        backendNodeId: params.backendNodeId || null
      });
    }
  };

  chrome.debugger.onEvent.addListener(onEvent);

  async function spawnSingleTile(msg) {
    const tileId = msg.tileId;
    try {
      if (activeTiles.has(tileId)) {
        await cleanupTile(tileId);
      }

      let targetUrl = (msg.url || "").trim();
      if (!/^https?:\/\//i.test(targetUrl)) {
        targetUrl = "https://" + targetUrl;
      }

      const mode = msg.mode || "desktop";
      const width = msg.width || (mode === "desktop" ? 1280 : MOBILE_VIEWPORT.width);
      const height = msg.height || (mode === "desktop" ? 900 : MOBILE_VIEWPORT.height);
      const streamWidth = msg.streamWidth || width;
      const streamHeight = msg.streamHeight || height;
      const dpr = 1;

      // Open as a tab in the current Chrome window (avoids Windows native window occlusion stalling paint)
      const tab = await chrome.tabs.create({ url: "about:blank", active: false });
      const tabId = tab.id;
      const windowId = null;

      let attached = false;
      for (let attempt = 0; attempt < 3; attempt++) {
        try {
          await chrome.debugger.attach({ tabId }, "1.3");
          attached = true;
          break;
        } catch (_) {
          await new Promise((r) => setTimeout(r, 100));
        }
      }
      if (!attached) throw new Error("Could not attach debugger to tab");

      activeTiles.set(tileId, {
        tabId,
        windowId,
        isAttached: true,
        url: targetUrl,
        mode,
        width,
        height,
        streamWidth,
        streamHeight,
        dpr,
        lastFrameAt: 0,
        lastText: ""
      });

      await sendCdp(tabId, "Page.enable");
      // NOTE: Do NOT call DOM.enable on spawn — it adds 3-5x Blink mutation overhead on heavy travel SPAs!
      // DOM.enable is called lazily on-demand inside UPLOAD_FILE only.
      await sendCdp(tabId, "Page.setInterceptFileChooserDialog", { enabled: true }).catch(() => {});

      await sendCdp(tabId, "Page.addScriptToEvaluateOnNewDocument", {
        source: `
          document.addEventListener('click', (e) => {
            const a = e.target && e.target.closest ? e.target.closest('a') : null;
            if (a && a.target === '_blank') a.target = '_self';
          }, true);
          window.open = function(url) {
            if (url) window.location.href = url;
            return window;
          };
        `
      }).catch(() => {});

      // In desktop mode, keep Chrome's authentic native User-Agent & Client Hints (prevents Akamai/EdgeSuite bot blocks)
      if (mode !== "desktop") {
        await sendCdp(tabId, "Emulation.setUserAgentOverride", {
          userAgent: MOBILE_UA,
          platform: "Linux armv8l"
        });
      }

      await sendCdp(tabId, "Emulation.setDeviceMetricsOverride", {
        width,
        height,
        deviceScaleFactor: dpr,
        mobile: mode !== "desktop",
        fitWindow: false
      });

      await sendCdp(tabId, "Emulation.setVisibleSize", { width, height }).catch(() => {});
      await sendCdp(tabId, "Emulation.setTouchEmulationEnabled", {
        enabled: mode !== "desktop",
        configuration: mode !== "desktop" ? "mobile" : "desktop"
      });

      const curTile = activeTiles.get(tileId);
      if (curTile) curTile.screencasting = true;
      await sendCdp(tabId, "Page.startScreencast", {
        format: "jpeg",
        quality: 64,
        maxWidth: Math.round(streamWidth),
        maxHeight: Math.round(streamHeight),
        everyNthFrame: 1
      });

      // Notify canvas immediately so the spinner clears & viewport attaches even while slow sites resolve
      port.postMessage({
        type: "TILE_READY",
        tileId,
        tabId,
        url: targetUrl,
        mode,
        width,
        height
      });

      // Start navigation non-blocking & surface real network/DNS/TLS errors honestly
      sendCdp(tabId, "Page.navigate", { url: targetUrl })
        .then((navRes) => {
          if (navRes && navRes.errorText && navRes.errorText !== "net::ERR_ABORTED" && activePort) {
            try {
              activePort.postMessage({
                type: "TILE_NAV_ERROR",
                tileId,
                url: targetUrl,
                errorText: navRes.errorText
              });
            } catch (_) {}
          }
        })
        .catch(() => {});

      // Safety screenshots in case background tab compositor delays initial frame
      [700, 2000].forEach((delay) => {
        setTimeout(() => {
          const cur = activeTiles.get(tileId);
          if (cur && cur.isAttached && !cur.capturingFrame && ((cur.lastFrameAt || 0) === 0 || Date.now() - cur.lastFrameAt > 1200)) {
            cur.capturingFrame = true;
            sendCdp(tabId, "Page.captureScreenshot", { format: "jpeg", quality: 60 })
              .then((res) => {
                if (res && res.data && activePort) {
                  cur.lastFrameAt = Date.now();
                  activePort.postMessage({ type: "FRAME", tileId, data: res.data });
                }
              })
              .catch(() => {})
              .finally(() => {
                cur.capturingFrame = false;
              });
          }
        }, delay);
      });
    } catch (err) {
      console.error("Error spawning tile tab:", err);
      port.postMessage({ type: "ERROR", tileId, error: err.message });
    }
  }

  port.onMessage.addListener(async (msg) => {
    // 0. MV3 KEEPALIVE HEARTBEAT + CDP FRAME BACKPRESSURE ACK
    if (msg.type === "PING") return;
    if (msg.type === "FRAME_ACK") {
      const tile = activeTiles.get(msg.tileId);
      if (tile && tile.isAttached && msg.sessionId && tile.pendingAckSessionId === msg.sessionId) {
        tile.pendingAckSessionId = null;
        if (tile.ackTimer) {
          clearTimeout(tile.ackTimer);
          tile.ackTimer = null;
        }
        sendCdp(tile.tabId, "Page.screencastFrameAck", { sessionId: msg.sessionId });
      }
      return;
    }

    // 1. SPAWN A NEW TILE TAB (or RECONNECT_TILE for detached/failed tile recovery)
    if (msg.type === "SPAWN_TILE" || msg.type === "RECONNECT_TILE") {
      spawnSingleTile(msg);
    }

    // 1a. SPAWN MULTIPLE TILES FROM GOAL BAR (in parallel!)
    if (msg.type === "SPAWN_BATCH" && Array.isArray(msg.sites)) {
      const sites = msg.sites.slice(0, 4);
      Promise.all(sites.map((site) => spawnSingleTile(site))).catch(() => {});
    }

    // 1b. TOGGLE / RESIZE VIEWPORT (Mobile vs Desktop or custom size — preserves crispness & never reloads on auto-layout!)
    if (msg.type === "SET_VIEWPORT") {
      const tile = activeTiles.get(msg.tileId);
      if (tile && tile.isAttached) {
        const prevMode = tile.mode;
        const mode = msg.mode || tile.mode;
        const width = msg.width || (mode === "desktop" ? 1280 : MOBILE_VIEWPORT.width);
        const height = msg.height || (mode === "desktop" ? 900 : MOBILE_VIEWPORT.height);
        const dpr = 1;
        tile.streamWidth = msg.streamWidth || width;
        tile.streamHeight = msg.streamHeight || height;
        const modeSwitched = prevMode !== mode && Boolean(msg.explicitModeSwitch);

        tile.mode = mode;
        tile.width = width;
        tile.height = height;
        tile.dpr = dpr;
        tile.nativeJumped = false;

        try {
          if (modeSwitched) {
            if (mode === "desktop") {
              await sendCdp(tile.tabId, "Emulation.setUserAgentOverride", { userAgent: "" });
            } else {
              await sendCdp(tile.tabId, "Emulation.setUserAgentOverride", {
                userAgent: MOBILE_UA,
                platform: "Linux armv8l"
              });
            }
          }

          await sendCdp(tile.tabId, "Emulation.setDeviceMetricsOverride", {
            width,
            height,
            deviceScaleFactor: dpr,
            mobile: mode !== "desktop",
            fitWindow: false
          });

          await sendCdp(tile.tabId, "Emulation.setVisibleSize", { width, height }).catch(() => {});

          await sendCdp(tile.tabId, "Emulation.setTouchEmulationEnabled", {
            enabled: mode !== "desktop",
            configuration: mode !== "desktop" ? "mobile" : "desktop"
          });

          // Only reload when the user EXPLICITLY clicked Phone <-> Desktop toggle (never on auto-resize!)
          if (modeSwitched) {
            const tab = await chrome.tabs.get(tile.tabId).catch(() => null);
            if (tab && tab.url) {
              if (mode === "desktop" && tab.url.includes(".m.wikipedia.org")) {
                const deskWiki = tab.url.replace(".m.wikipedia.org", ".wikipedia.org");
                await chrome.tabs.update(tile.tabId, { url: deskWiki });
              } else if (mode === "mobile" && tab.url.includes("wikipedia.org") && !tab.url.includes(".m.")) {
                const mobiWiki = tab.url.replace("wikipedia.org", ".m.wikipedia.org");
                await chrome.tabs.update(tile.tabId, { url: mobiWiki });
              } else {
                await sendCdp(tile.tabId, "Page.reload", { ignoreCache: false });
              }
            }
          }

          // Trigger immediate crisp frame capture
          sendCdp(tile.tabId, "Page.captureScreenshot", { format: "jpeg", quality: 82 }).then((res) => {
            if (res && res.data) {
              tile.lastFrameAt = Date.now();
              port.postMessage({ type: "FRAME", tileId: msg.tileId, data: res.data });
            }
          }).catch(() => {});

          port.postMessage({
            type: "VIEWPORT_UPDATED",
            tileId: msg.tileId,
            mode,
            width,
            height
          });
        } catch (err) {
          console.warn("Error updating viewport:", err);
        }
      }
    }

    // 2. CLOSE TILE
    if (msg.type === "CLOSE_TILE") {
      await cleanupTile(msg.tileId);
    }

    // 2b. CLEANUP ALL TILES IN ONE BATCH
    if (msg.type === "CLEAR_ALL_TILES") {
      await cleanupAllTiles();
    }

    // Snappy post-action frame guarantee:
    // - For discrete clicks/keys (actionAt set): if NO screencast frame arrived AFTER the click within delayMs, capture 1 fast frame immediately!
    // - For continuous scroll (actionAt = 0): only fall back if screencast stalled > 700ms.
    function requestFreshFrame(tileId, tile, delayMs = 60, forceLive = false, actionAt = 0) {
      if (!tile || !tile.isAttached) return;
      const runCapture = () => {
        if (!tile.isAttached || tile.capturingFrame) return;
        const now = Date.now();
        if (actionAt > 0) {
          // If screencast ALREADY painted a fresh frame AFTER this click/key, skip!
          if ((tile.lastScreencastAt || 0) >= actionAt) return;
        } else {
          // Continuous scroll: don't fight active screencast
          if (now - (tile.lastScreencastAt || 0) < 700) return;
          if (!forceLive && now - (tile.lastFrameAt || 0) < 160) return;
        }
        tile.capturingFrame = true;
        sendCdp(tile.tabId, "Page.captureScreenshot", { format: "jpeg", quality: 64 })
          .then((res) => {
            if (res && res.data && activePort) {
              tile.lastFrameAt = Date.now();
              activePort.postMessage({ type: "FRAME", tileId, data: res.data });
            }
          })
          .catch(() => {})
          .finally(() => {
            tile.capturingFrame = false;
          });
      };

      if (tile.frameTimer) clearTimeout(tile.frameTimer);
      tile.frameTimer = setTimeout(() => {
        tile.frameTimer = null;
        runCapture();
      }, delayMs);
    }

    // 3a. REAL 1:1 DESKTOP POINTER EVENTS (hover, mousedown, drag-select, mouseup — fixes dropdowns & date pickers!)
    if (msg.type === "POINTER_EVENT") {
      const tile = activeTiles.get(msg.tileId);
      if (tile && tile.isAttached) {
        if (tile.nativeJumped) await restoreSpatialViewport(tile);
        const curW = tile.width || DESKTOP_VIEWPORT.width;
        const curH = tile.height || DESKTOP_VIEWPORT.height;
        const x = Math.max(0, Math.min(curW, Math.round(msg.ratioX * curW)));
        const y = Math.max(0, Math.min(curH, Math.round(msg.ratioY * curH)));
        const pType = msg.pointerType;

        if (pType === "mouseMoved") {
          sendCdp(tile.tabId, "Input.dispatchMouseEvent", {
            type: "mouseMoved",
            x,
            y,
            buttons: Number(msg.buttons) || 0,
            modifiers: Number(msg.modifiers) || 0
          }).catch(() => {});
          if (msg.buttons) requestFreshFrame(msg.tileId, tile, 65, true);
        } else if (pType === "mousePressed") {
          const clickAt = Date.now();
          focusedTileId = msg.tileId;
          syncScreencastFocus(msg.tileId);
          tile.lastClick = { x, y, at: clickAt };
          sendCdp(tile.tabId, "Input.dispatchMouseEvent", {
            type: "mousePressed",
            x,
            y,
            button: msg.button || "left",
            buttons: Number(msg.buttons) || 1,
            clickCount: Number(msg.clickCount) || 1,
            modifiers: Number(msg.modifiers) || 0
          }).catch(() => {});
          requestFreshFrame(msg.tileId, tile, 45, true, clickAt);
        } else if (pType === "mouseReleased") {
          const relAt = Date.now();
          sendCdp(tile.tabId, "Input.dispatchMouseEvent", {
            type: "mouseReleased",
            x,
            y,
            button: msg.button || "left",
            buttons: 0,
            clickCount: Number(msg.clickCount) || 1,
            modifiers: Number(msg.modifiers) || 0
          }).catch(() => {});
          requestFreshFrame(msg.tileId, tile, 50, true, relAt);
        }
      }
    }

    // 3. RELAY CLICKS (Legacy fallback)
    if (msg.type === "CLICK") {
      const tile = activeTiles.get(msg.tileId);
      if (tile && tile.isAttached) {
        if (tile.nativeJumped) await restoreSpatialViewport(tile);
        const curW = tile.width || MOBILE_VIEWPORT.width;
        const curH = tile.height || MOBILE_VIEWPORT.height;
        const x = Math.max(0, Math.min(curW, Math.round(msg.ratioX * curW)));
        const y = Math.max(0, Math.min(curH, Math.round(msg.ratioY * curH)));

        tile.lastClick = { x, y, at: Date.now() };
        sendCdp(tile.tabId, "Input.dispatchMouseEvent", { type: "mouseMoved", x, y }).catch(() => {});
        sendCdp(tile.tabId, "Input.dispatchMouseEvent", { type: "mousePressed", x, y, button: "left", clickCount: 1 }).catch(() => {});
        sendCdp(tile.tabId, "Input.dispatchMouseEvent", { type: "mouseReleased", x, y, button: "left", clickCount: 1 }).catch(() => {});

        requestFreshFrame(msg.tileId, tile, 90, true);
        scheduleSnapshot(1400, false);
      }
    }

    // 4. RELAY SCROLL (Pure non-blocking CDP mouseWheel + paced live frame refresh + debounced viewport snapshot)
    if (msg.type === "SCROLL") {
      const tile = activeTiles.get(msg.tileId);
      if (tile && tile.isAttached) {
        const curW = tile.width || MOBILE_VIEWPORT.width;
        const curH = tile.height || MOBILE_VIEWPORT.height;
        const scrollY = Math.round(msg.deltaY || 0);
        const scrollX = Math.round(msg.deltaX || 0);
        const x = Math.max(0, Math.min(curW, Math.round(msg.ratioX * curW)));
        const y = Math.max(0, Math.min(curH, Math.round(msg.ratioY * curH)));

        // Keep hover target synced for nested scroll containers (modals, airport dropdowns, sidebars)
        sendCdp(tile.tabId, "Input.dispatchMouseEvent", {
          type: "mouseWheel",
          x,
          y,
          deltaX: scrollX,
          deltaY: scrollY
        }).catch(() => {});

        focusedTileId = msg.tileId;
        syncScreencastFocus(msg.tileId);
        requestFreshFrame(msg.tileId, tile, 120, true);
      }
    }

    // 5. RELAY TOUCH DRAG / SWIPE (Only in mobile mode so desktop clicks don't conflict)
    if (msg.type === "TOUCH_EVENT") {
      const tile = activeTiles.get(msg.tileId);
      if (tile && tile.isAttached && tile.mode !== "desktop") {
        const curW = tile.width || MOBILE_VIEWPORT.width;
        const curH = tile.height || MOBILE_VIEWPORT.height;
        const points = (msg.touchPoints || []).map((p) => ({
          x: Math.max(0, Math.min(curW, Math.round(p.ratioX * curW))),
          y: Math.max(0, Math.min(curH, Math.round(p.ratioY * curH)))
        }));
        sendCdp(tile.tabId, "Input.dispatchTouchEvent", {
          type: msg.touchType,
          touchPoints: points
        }).catch(() => {});
        requestFreshFrame(msg.tileId, tile, 75, true);
      }
    }

    // 6. RELAY KEYBOARD (Instant non-blocking CDP key dispatch with full modifiers + live visual feedback)
    if (msg.type === "KEY") {
      const tile = activeTiles.get(msg.tileId);
      if (tile && tile.isAttached) {
        const modifiers = Number(msg.modifiers) || 0;
        const isEnter = msg.key === "Enter" || msg.keyCode === 13;
        const keyBase = {
          key: msg.key,
          code: msg.code,
          modifiers,
          windowsVirtualKeyCode: msg.keyCode,
          nativeVirtualKeyCode: msg.keyCode
        };

        if (isEnter) {
          sendCdp(tile.tabId, "Input.dispatchKeyEvent", {
            ...keyBase,
            type: "keyDown",
            key: "Enter",
            code: "Enter",
            windowsVirtualKeyCode: 13,
            nativeVirtualKeyCode: 13,
            text: "\r",
            unmodifiedText: "\r"
          }).catch(() => {});
          sendCdp(tile.tabId, "Input.dispatchKeyEvent", {
            ...keyBase,
            type: "keyUp",
            key: "Enter",
            code: "Enter",
            windowsVirtualKeyCode: 13,
            nativeVirtualKeyCode: 13
          }).catch(() => {});
        } else if (msg.text && !(modifiers & 2) && !(modifiers & 4)) {
          sendCdp(tile.tabId, "Input.dispatchKeyEvent", {
            ...keyBase,
            type: "keyDown",
            text: msg.text,
            unmodifiedText: msg.text
          }).catch(() => {});
          sendCdp(tile.tabId, "Input.dispatchKeyEvent", {
            ...keyBase,
            type: "keyUp"
          }).catch(() => {});
        } else {
          sendCdp(tile.tabId, "Input.dispatchKeyEvent", {
            ...keyBase,
            type: "keyDown"
          }).catch(() => {});
          sendCdp(tile.tabId, "Input.dispatchKeyEvent", {
            ...keyBase,
            type: "keyUp"
          }).catch(() => {});
        }

        requestFreshFrame(msg.tileId, tile, 65, true);
      }
    }

    // 7. RELAY PASTE
    if (msg.type === "INSERT_TEXT") {
      const tile = activeTiles.get(msg.tileId);
      if (tile && tile.isAttached && msg.text) {
        sendCdp(tile.tabId, "Input.insertText", { text: msg.text }).catch(() => {});
        requestFreshFrame(msg.tileId, tile, 65, true);
      }
    }

    // 8. FOCUS / JUMP TO NATIVE TAB (Brings authentic tab to front at full device resolution)
    if (msg.type === "FOCUS_TAB") {
      const tile = activeTiles.get(msg.tileId);
      if (tile && tile.isAttached) {
        tile.nativeJumped = true;
        try {
          // Clear device metrics override so tab expands to 100% full screen on user's device
          await sendCdp(tile.tabId, "Emulation.clearDeviceMetricsOverride", {});
          await sendCdp(tile.tabId, "Emulation.setUserAgentOverride", { userAgent: "" });
          await sendCdp(tile.tabId, "Emulation.setTouchEmulationEnabled", { enabled: false });

          // If Wikipedia was in mobile subdomain, restore full desktop domain
          const tab = await chrome.tabs.get(tile.tabId).catch(() => null);
          if (tab && tab.url && tab.url.includes(".m.wikipedia.org")) {
            await chrome.tabs.update(tile.tabId, { url: tab.url.replace(".m.wikipedia.org", ".wikipedia.org") });
          }

          if (tab && tab.windowId) {
            await chrome.windows.update(tab.windowId, { focused: true });
            await chrome.tabs.update(tile.tabId, { active: true });
          }
        } catch (err) {
          console.warn("Error restoring native tab dimensions on Jump:", err);
        }
      }
    }

    // 9. ACTIVE TILE FOCUS TRACKING + ACTIVE-ONLY SCREENCAST + 500ms STALL WATCHDOG
    if (msg.type === "SET_ACTIVE_TILE") {
      focusedTileId = msg.tileId || focusedTileId;
      syncScreencastFocus(msg.tileId);
      const tile = activeTiles.get(msg.tileId);
      if (tile && tile.isAttached && Date.now() - (tile.lastFrameAt || 0) > 500) {
        sendCdp(tile.tabId, "Page.captureScreenshot", { format: "jpeg", quality: 75 }).then((res) => {
          if (res && res.data) {
            tile.lastFrameAt = Date.now();
            port.postMessage({ type: "FRAME", tileId: msg.tileId, data: res.data });
          }
        }).catch(() => {});
      }
    }

    // 10. MANUAL OR ON-DEMAND CLEAN SNAPSHOT EXTRACTION
    if (msg.type === "EXTRACT_ALL_TILES") {
      await collectAndSendSnapshots(true);
    }

    // 10b. SELECTIVE PRIVACY-SAFE SCREENSHOT FALLBACK (ONLY for non-sensitive weak-DOM sources requested by Agent 1)
    if (msg.type === "CAPTURE_SOURCE_SCREENSHOT" && msg.tileId) {
      const tile = activeTiles.get(msg.tileId);
      if (!tile || !tile.isAttached || isPaymentUrl(tile.url) || tile.hasSensitiveInputs) {
        port.postMessage({
          type: "SOURCE_SCREENSHOT_RESULT",
          tileId: msg.tileId,
          ok: false,
          reason: "sensitive_or_unavailable"
        });
      } else {
        sendCdp(tile.tabId, "Page.captureScreenshot", { format: "jpeg", quality: 75 })
          .then((res) => {
            port.postMessage({
              type: "SOURCE_SCREENSHOT_RESULT",
              tileId: msg.tileId,
              ok: Boolean(res && res.data),
              data: res && res.data ? res.data : null
            });
          })
          .catch(() => {
            port.postMessage({
              type: "SOURCE_SCREENSHOT_RESULT",
              tileId: msg.tileId,
              ok: false,
              reason: "capture_failed"
            });
          });
      }
    }

    // 11b. GENERIC NON-SUBMITTING SEARCH FORM ASSIST (Populates editable search fields ONLY — NEVER submits/books/pays)
    if (msg.type === "ASSIST_SEARCH_FORM" && msg.tileId) {
      const tile = activeTiles.get(msg.tileId);
      const searchParams = msg.searchParams && typeof msg.searchParams === "object" ? msg.searchParams : {};
      if (!tile || !tile.isAttached) {
        port.postMessage({
          type: "ASSIST_SEARCH_RESULT",
          tileId: msg.tileId,
          siteName: msg.siteName || "",
          filled: [],
          manualRequired: Object.entries(searchParams).map(([k, v]) => ({ key: k, value: v, reason: "tab_not_attached" })),
          blockedReason: "Tab is no longer attached"
        });
      } else {
        const evalRes = await sendCdp(tile.tabId, "Runtime.evaluate", {
          returnByValue: true,
          expression: `(() => {
            const params = ${JSON.stringify(searchParams)};
            const pageTitle = document.title || '';
            const bodyTxt = (document.body ? document.body.innerText : '').slice(0, 1200);

            // Detect anti-bot / access-denied / captcha walls honestly
            let blockedReason = null;
            if (/access\\s*denied|forbidden|just\\s*a\\s*moment|verify\\s*you\\s*are\\s*human|captcha|robot/i.test(pageTitle + ' ' + bodyTxt.slice(0, 400))) {
              blockedReason = 'The site displayed a verification or access-control screen.';
            }

            const isVis = (el) => {
              if (!el) return false;
              const r = el.getBoundingClientRect();
              return r.width > 12 && r.height > 10;
            };

            const getFieldMeta = (el) => {
              let lbl = '';
              if (el.id) {
                const l = document.querySelector('label[for="' + CSS.escape(el.id) + '"]');
                if (l && l.innerText) lbl = l.innerText.trim();
              }
              const wrap = el.closest ? el.closest('label') : null;
              if (!lbl && wrap && wrap.innerText) lbl = wrap.innerText.trim();
              const prev = el.previousElementSibling;
              const prevTxt = prev && prev.innerText && prev.innerText.trim().length <= 45 ? prev.innerText.trim() : '';
              // Also check immediate parent wrapper text (common in airline/OTA React field wrappers)
              const parentLbl =
                el.parentElement && el.parentElement.querySelector
                  ? el.parentElement.querySelector('label, span, p, div[class*="label" i]')
                  : null;
              const parentTxt =
                parentLbl && parentLbl !== el && parentLbl.innerText && parentLbl.innerText.trim().length <= 40
                  ? parentLbl.innerText.trim()
                  : '';
              return [
                lbl,
                el.getAttribute('aria-label') || '',
                el.getAttribute('aria-placeholder') || '',
                el.getAttribute('placeholder') || '',
                el.getAttribute('name') || '',
                el.id || '',
                prevTxt,
                parentTxt
              ].filter(Boolean).join(' ').replace(/\\s+/g, ' ').trim();
            };

            const PATTERNS = {
              origin: /\\b(from|origin|source|depart(?:ing|ure)?(?:\\s*city|\\s*from)?)\\b/i,
              destination: /\\b(to|destination|going\\s*to|where\\s*are\\s*you\\s*going|arrival|city|location)\\b/i,
              date: /\\b(depart(?:ure)?\\s*date|travel\\s*date|check[\\s-]?in|onward|date)\\b/i,
              returnDate: /\\b(return(?:\\s*date)?|check[\\s-]?out)\\b/i,
              guests: /\\b(guest|passenger|travell?er|adult|room)\\b/i,
              query: /\\b(search|find|query|keyword|what\\s*are\\s*you\\s*looking)\\b/i
            };

            const candidates = Array.from(document.querySelectorAll('input, textarea, [role="combobox"]')).filter((el) => {
              if (!isVis(el) || el.disabled) return false;
              const t = (el.getAttribute('type') || '').toLowerCase();
              if (['hidden', 'submit', 'button', 'checkbox', 'radio', 'password', 'file'].includes(t)) return false;
              const meta = getFieldMeta(el);
              if (/(password|card|cvv|cvc|otp|pin|aadhaar)/i.test(meta)) return false;
              return true;
            });

            const usedEls = new Set();
            const filled = [];
            const manualRequired = [];

            const setNativeValue = (el, val) => {
              el.scrollIntoView({ block: 'center', behavior: 'instant' });
              el.focus();
              const proto = el.tagName === 'TEXTAREA' ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
              const desc = Object.getOwnPropertyDescriptor(proto, 'value');
              if (desc && desc.set) desc.set.call(el, String(val));
              else el.value = String(val);
              el.dispatchEvent(new Event('input', { bubbles: true }));
              el.dispatchEvent(new Event('change', { bubbles: true }));
            };

            for (const [key, rawVal] of Object.entries(params)) {
              if (rawVal === null || rawVal === undefined || !String(rawVal).trim()) continue;
              const val = String(rawVal).trim();
              const re = PATTERNS[key];
              let matchEl = null;
              let matchMeta = '';

              for (const el of candidates) {
                if (usedEls.has(el)) continue;
                const meta = getFieldMeta(el);
                const t = (el.getAttribute('type') || '').toLowerCase();
                if ((re && re.test(meta)) || (key === 'query' && t === 'search')) {
                  matchEl = el;
                  matchMeta = meta;
                  break;
                }
              }

              if (!matchEl) {
                manualRequired.push({
                  key,
                  value: val,
                  reason: 'uses a custom dropdown/picker or was not exposed as a standard editable input'
                });
                continue;
              }

              if (matchEl.readOnly || matchEl.getAttribute('readonly') !== null) {
                manualRequired.push({
                  key,
                  value: val,
                  reason: 'field is read-only (custom calendar or autocomplete selector requires manual click)'
                });
                continue;
              }

              try {
                setNativeValue(matchEl, val);
                usedEls.add(matchEl);
                filled.push({ key, value: val, fieldLabel: matchMeta.slice(0, 50) || key });
              } catch (_) {
                manualRequired.push({
                  key,
                  value: val,
                  reason: 'page script blocked programmatic input'
                });
              }
            }

            return { pageTitle, url: location.href, filled, manualRequired, blockedReason };
          })()`
        });

        const val = evalRes && evalRes.result ? evalRes.result.value : null;
        requestFreshFrame(msg.tileId, tile, 150);
        scheduleSnapshot(1400, false);

        port.postMessage({
          type: "ASSIST_SEARCH_RESULT",
          tileId: msg.tileId,
          siteName: msg.siteName || "",
          pageTitle: val?.pageTitle || "",
          url: val?.url || tile.url,
          filled: Array.isArray(val?.filled) ? val.filled : [],
          manualRequired: Array.isArray(val?.manualRequired) ? val.manualRequired : [],
          blockedReason: val?.blockedReason || null
        });
      }
    }

    // 11. REACT-SAFE FORM AUTO-FILL (Never auto-submits)
    if (msg.type === "APPLY_FILL") {
      const tile = activeTiles.get(msg.tileId);
      const results = [];
      if (tile && tile.isAttached && Array.isArray(msg.fields)) {
        for (const f of msg.fields) {
          const ok = await fillFieldOnTile(tile, f.id, f.value);
          results.push({ id: f.id, ok });
        }
        scheduleSnapshot(800, false);
      }
      port.postMessage({ type: "FILL_RESULT", tileId: msg.tileId, results });
    }

    // 12. CLICK TAGGED ELEMENT BY data-mc-id
    if (msg.type === "CLICK_ELEMENT") {
      const tile = activeTiles.get(msg.tileId);
      const ok = await clickTaggedElementOnTile(tile, msg.targetId);
      if (ok) scheduleSnapshot(1200, false);
      port.postMessage({ type: "CLICK_RESULT", tileId: msg.tileId, targetId: msg.targetId, ok });
    }

    // 13. 1-2 STEP USER-APPROVED ASSISTED ACTION (e.g. ChatGPT prompt or post-login search)
    if (msg.type === "ASSISTED_ACTION") {
      const tile = activeTiles.get(msg.tileId);
      const actionText = msg.text !== undefined ? msg.text : msg.value;
      let ok = false;
      if (tile && tile.isAttached) {
        if (actionText !== undefined) {
          ok = await fillFieldOnTile(tile, msg.inputId || "", actionText);
        }
        if (msg.submitTargetId) {
          await new Promise((r) => setTimeout(r, 250));
          ok = (await clickTaggedElementOnTile(tile, msg.submitTargetId)) || ok;
        }
        [150, 500, 1200].forEach((delay) => {
          setTimeout(() => {
            sendCdp(tile.tabId, "Page.captureScreenshot", { format: "jpeg", quality: 70 }).then((res) => {
              if (res && res.data) {
                tile.lastFrameAt = Date.now();
                port.postMessage({ type: "FRAME", tileId: msg.tileId, data: res.data });
              }
            }).catch(() => {});
          }, delay);
        });
        scheduleSnapshot(1500, false);
      }
      port.postMessage({ type: "ASSISTED_ACTION_RESULT", tileId: msg.tileId, ok });
    }

    // 14. UPLOAD LOCAL FILE INTO <input type="file"> (Search-to-Upload)
    if (msg.type === "UPLOAD_FILE") {
      const tile = activeTiles.get(msg.tileId);
      let ok = false;
      if (tile && tile.isAttached && Array.isArray(msg.files) && msg.files.length > 0) {
        try {
          await sendCdp(tile.tabId, "DOM.enable").catch(() => {});
          if (msg.backendNodeId) {
            await sendCdp(tile.tabId, "DOM.setFileInputFiles", {
              files: msg.files,
              backendNodeId: msg.backendNodeId
            });
            ok = true;
          } else {
            const doc = await sendCdp(tile.tabId, "DOM.getDocument", { depth: 1 });
            if (doc && doc.root) {
              const q = await sendCdp(tile.tabId, "DOM.querySelector", {
                nodeId: doc.root.nodeId,
                selector: msg.selector || 'input[type="file"]'
              });
              if (q && q.nodeId) {
                await sendCdp(tile.tabId, "DOM.setFileInputFiles", {
                  files: msg.files,
                  nodeId: q.nodeId
                });
                ok = true;
              }
            }
          }
        } catch (err) {
          console.warn("Error uploading file via CDP:", err);
        }
      }
      port.postMessage({ type: "UPLOAD_RESULT", tileId: msg.tileId, ok });
    }

    // 15. ELEVENLABS VOICE ALERTS & MIC TRANSCRIPTION
    if (msg.type === "SPEAK") {
      const res = await speakAlert(msg.text);
      port.postMessage({ type: "SPEAK_RESULT", ...res });
    }

    if (msg.type === "STOP_SPEAK") {
      await chrome.runtime.sendMessage({ target: "offscreen", type: "OFFSCREEN_STOP" }).catch(() => {});
    }

    if (msg.type === "TOGGLE_VOICE") {
      voiceAlertsEnabled = typeof msg.enabled === "boolean" ? msg.enabled : !voiceAlertsEnabled;
      if (!voiceAlertsEnabled) {
        await chrome.runtime.sendMessage({ target: "offscreen", type: "OFFSCREEN_STOP" }).catch(() => {});
      }
      port.postMessage({ type: "VOICE_STATE", enabled: voiceAlertsEnabled });
    }

    if (msg.type === "TRANSCRIBE_AUDIO") {
      const ready = await ensureOffscreenAudio();
      const res = ready
        ? await chrome.runtime.sendMessage({
            target: "offscreen",
            type: "OFFSCREEN_TRANSCRIBE",
            base64Audio: msg.base64Audio,
            mimeType: msg.mimeType
          }).catch(() => ({ ok: false }))
        : { ok: false, reason: "offscreen_unavailable" };
      port.postMessage({ type: "TRANSCRIBE_RESULT", ...res });
    }

    // 16. CHROME TAB GROUPS BRIDGE (List existing Chrome Tab Groups & save board to Tab Group)
    if (msg.type === "GET_TAB_GROUPS") {
      try {
        const groups = chrome.tabGroups ? await chrome.tabGroups.query({}) : [];
        const allTabs = await chrome.tabs.query({});
        const enriched = groups.map((g) => ({
          id: g.id,
          title: g.title || "Untitled Group",
          color: g.color || "blue",
          tabs: allTabs
            .filter((t) => t.groupId === g.id && t.url && /^https?:\/\//i.test(t.url))
            .map((t) => ({ id: t.id, title: t.title || t.url, url: t.url }))
        }));
        port.postMessage({ type: "TAB_GROUPS_LIST", groups: enriched });
      } catch (err) {
        port.postMessage({ type: "TAB_GROUPS_LIST", groups: [], error: err.message });
      }
    }

    if (msg.type === "SAVE_TAB_GROUP") {
      try {
        const tabIds = Array.from(activeTiles.values())
          .map((t) => t.tabId)
          .filter(Boolean);
        if (tabIds.length > 0 && chrome.tabs.group) {
          const groupId = await chrome.tabs.group({ tabIds });
          if (chrome.tabGroups && chrome.tabGroups.update) {
            await chrome.tabGroups.update(groupId, {
              title: String(msg.title || "MirrorCanvas").slice(0, 32),
              color: msg.color || "cyan"
            });
          }
          port.postMessage({ type: "TAB_GROUP_SAVED", ok: true, groupId, count: tabIds.length });
        } else {
          port.postMessage({ type: "TAB_GROUP_SAVED", ok: false, reason: "no_active_tiles" });
        }
      } catch (err) {
        port.postMessage({ type: "TAB_GROUP_SAVED", ok: false, error: err.message });
      }
    }
  });

  port.onDisconnect.addListener(() => {
    if (activePort === port) activePort = null;
    chrome.debugger.onEvent.removeListener(onEvent);
    // Delay cleanup slightly so a quick MV3 auto-reconnect doesn't wipe live tabs
    setTimeout(() => {
      if (!activePort) {
        cleanupAllTiles();
      }
    }, 1500);
  });
});

