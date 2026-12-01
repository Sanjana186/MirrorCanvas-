# MirrorCanvas (v2) — Complete Product, Features & Upgraded Technical Architecture Spec

> **Team:** Team CodeVerse | **Track:** Beyond the Browser  
> **One-Line Pitch:** A live spatial board + proactive cross-tab AI agent that brings all your needed websites and local documents under one roof—eliminating tab-switching, manual form re-typing, and cross-site mistakes while keeping you in full control.

---

## 1. The Problem

Modern browsers were designed around **isolated tabs** 30+ years ago. Every multi-step workflow—shopping, job hunting, visa/govt portals, research, or travel—breaks down because tabs are deaf and blind islands:

1. **You Become the "Human Middleware":** 28% of workers juggle 10+ tabs for a single decision—memorizing specs/prices across pages, doing mental math, and re-typing personal details already sitting in local PDFs.
2. **Silent Cross-Site Mistakes:** Tab A doesn't know what Tab B says (e.g., picking a component that doesn't fit, or booking an arrival time that misses a check-in deadline).
3. **Why Existing Tools Fail:**
   * **Window Tiling / Split-Screen:** Puts pixels side-by-side, but tabs remain blind to each other.
   * **AI Sidebars ("Ask Gemini", ChatGPT):** Single-tab tunnel vision producing dead text—you still have to click, copy, paste, and verify everything yourself.
   * **Google Disco (GenTabs):** Builds synthetic summary UIs that break real logins, live seat maps, CAPTCHAs, and authenticated checkout.
   * **Autonomous Agents (Operator, Computer Use):** Slow (5–15s per vision click), operate one tab at a time, crash on OTPs/CAPTCHAs, and nobody trusts them with payments.
   * **Chrome Autofill:** Static single-person profile that breaks on non-standard forms and cannot read local PDFs or copy dynamic IDs between tabs.

---

## 2. The Solution: MirrorCanvas

**MirrorCanvas** is **power-steering, not autopilot**:
* **All Needed Tabs Under One Roof:** Real, logged-in websites run side-by-side as live interactive tiles on a single 2D canvas.
* **Proactive Cross-Tab AI:** One shared brain reads across *all* open tiles + your local files together, understands your overall goal, and proactively nudges you with comparisons, conflict alerts, and one-click form fills.
* **Local-First & Honest Autonomy:** Your logins, cookies, CAPTCHAs, and OTPs work natively on the board, and payments always hand off to the official Chrome tab.

### Built for Any Multi-Tab Workflow (Domain-Agnostic)
* **Shopping & Big Purchases:** Amazon + Flipkart + Reviews → proactive *"Compare on Flipkart?"* nudge, live pinned price widget, Plan A vs. Plan B comparison.
* **Job Applications:** LinkedIn + Workday/Greenhouse + `resume.pdf` → semantic file search-to-upload + one-click form fill + Quick-Fill links.
* **Visa, Govt & Insurance Portals:** Keeps flight/hotel/bank PDFs next to the portal, extracts fields from scanned IDs via local OCR, and cross-checks dates.
* **Travel & Logistics:** Train/Flight + Hotel + Google Maps + `id_proof.pdf` → catches arrival vs. check-in conflicts + native UPI handoff.
* **Research & B2B Ops:** Multiple papers/CRM/ERP tabs + Docs/Invoices → unified cross-tab reading and instant data transfer.

---

## 3. Complete Feature Suite

1. **`#omni` Command Bar (Natural Tab & File Launcher):**
   * Type `"open flipkart"` or `"open my sem 6 marksheet"` → spawns the live site or local PDF onto the board.
   * Type a goal (`"compare MacBook Air M3"`) → opens the relevant sites side-by-side automatically.
2. **Proactive Cross-Tab Copilot Dock:**
   * Quiet, non-blocking bottom dock that wakes up on meaningful page changes to suggest:
     * **Side-by-Side Comparisons:** Viewing a laptop on Amazon → *"Compare on Flipkart & Croma?"* `[Open & Compare]`
     * **Context-Aware Decisions:** Spots cross-site mismatches or better options (schedule, budget, compatibility) with a 1-click fix.
     * **PDF-to-Form Auto-Fill:** Spots empty form fields + matching local document → fills fields in one click.
   * Includes **Standard Mode** (1-click approval) and **Auto-Prepare Mode** (auto-opens safe comparison tabs / pre-highlights draft fields without submitting).
3. **Live Local File Library + Search-to-Upload:**
   * Intercepts website `"Upload Document"` clicks before the OS file-explorer popup opens (`Page.setInterceptFileChooserDialog`).
   * Lets you type a description or filename (e.g., `"sem 6 marksheet"`, `"passport"`) and automatically injects the file into the site's `<input type="file">` (`DOM.setFileInputFiles`).
   * **Works on scanned PDFs & images** (Aadhaar, PAN, scanned marksheets) using local OCR, and searches **by document content** via an on-device local vector index—no path typing needed.
4. **Quick-Fill Pocket:**
   * Dynamic, task-scoped tray populated from your local documents and open tabs (multi-person names, PNR, GSTIN, portfolio links) that injects into any focused input field.
5. **Cross-Site Power Tools:**
   * **Cross-Site Drag & Drop:** Drag an address, product title, or quote from Tile A onto Tile B (e.g., Hotel → Google Maps) to auto-search.
   * **Live Mini-Widgets:** Crop/pin any live price or counter from a page into a floating widget.
   * **Compare Two Plans (Plan A vs. B):** Snapshot and switch full multi-tab setups in one click.
6. **Native Auth & 1-Click Payment Handoff:**
   * Logins, CAPTCHAs, and OTPs work directly inside canvas tiles.
   * Auto-detects checkout/payment URLs (`razorpay`, `stripe`, `/payment`, `/upi`, 3DS) and brings the real Chrome window to the front in one click (`chrome.windows.update({ focused: true })`).

---

## 4. Upgraded Technical Architecture (Deep Systems + AI Stack)

Instead of a thin *"Chrome Extension + raw text to Gemini"* wrapper, MirrorCanvas uses a **4-layer local-first architecture** engineered for reliability, low latency, and real-world edge cases:

```mermaid
flowchart TD
    subgraph UI["1. Canvas UI (canvas.html / canvas.js)"]
        Omni["#omni Command Bar"]
        Board["2D Spatial Board (HTML5 Canvas / Img Streams + HTML Overlays)"]
        LibBar["Live File Search Bar (Content-Based Upload & Extract)"]
        Dock["Proactive Copilot Dock"]
    end

    subgraph Ext["2. Extension Core (background.js · MV3)"]
        Orch["Orchestrator & TileMap (chrome.storage.session)"]
        Mux["Adaptive-FPS CDP Multiplexer (1 FPS idle -> 30 FPS active)"]
        Parser["Semantic Interactive-Tree Parser (~80% Token Cut)"]
        Injector["Synthetic-Event Form Injector & Nav Defense"]
        PayGate["Payment URL Detector -> Native Focus Handoff"]
    end

    subgraph Chrome["3. Real Unfocused Chrome Windows (1st-Party)"]
        W1["Window 1 (Real Cookies, Logins, CAPTCHAs, CSP Intact)"]
        W2["Window 2 (Always Active, Never Throttled)"]
    end

    subgraph Daemon["4. Local Companion Daemon (localhost · Node/Python) + Gemini"]
        Watcher["OS File Watcher (~/Downloads, ~/Documents)"]
        OCR["PDF.js + Local OCR (Scanned IDs/Docs)"]
        Vec["On-Device Local Vector Index (Local RAG)"]
        Gemini["Gemini 2.0 Flash (API Key Isolated Off-Extension)"]
    end

    Omni --> Orch
    Orch -->|"windows.create(focused: false)"| Chrome
    Mux <-->|"Page.startScreencast + 500ms Watchdog"| Chrome
    Mux <-->|"Scaled Frames & Ratio Clicks/Keys"| Board
    LibBar <-->|"Semantic Search -> DOM.setFileInputFiles"| Daemon
    Ext -->|"Interactive Tree (>20% Diff, 1.5s Debounce)"| Gemini
    Vec -->|"Matched Local Context"| Gemini
    Gemini -->|"Structured JSON Actions (tag IDs)"| Dock
    Dock -->|"Approved Fill / Click"| Injector
    Injector -->|"Input.insertText / dispatchMouseEvent"| Chrome
    PayGate -->|"windows.update(focused: true)"| Chrome
```

### Layer-by-Layer Engineering Decisions

#### Layer 1: Spatial Canvas UI (`canvas.html` / `canvas.js`)
* **Hybrid Rendering:** Uses `<canvas>` / `<img>` strictly to paint live streamed tab frames, and crisp HTML/CSS overlays for tile headers, command bar, and dock controls.
* **Ratio-Normalized Coordinates:** Clicks and drags compute $X_{ratio} = \frac{x - left}{width}$, staying 100% accurate at any pan/zoom level.

#### Layer 2: Extension Core (`background.js` · Manifest V3)
* **Dedicated Unfocused Windows (`chrome.windows.create({ focused: false })`):** Why not `<iframe>`? Iframes fail `SameSite=Lax` cookies, CHIPS storage partitioning, `X-Frame-Options: DENY`, and payment frame-busting. Why not normal background tabs? Chrome freezes background tab compositing. Giving each site its own unfocused window keeps it active, logged-in, and 100% compliant with site CSP.
* **Adaptive-FPS CDP Multiplexer:** Idle tiles drop to **1 FPS** (saving CPU/GPU), while the hovered/active tile runs up to **24–30 FPS**, backed by a **500ms stall watchdog** that falls back to `Page.captureScreenshot`.
* **Semantic Interactive-Tree Parser (Not Raw `innerText`):** Extracts only interactive elements (inputs, buttons, prices, dates, constraints) tagged with temporary IDs (`data-mc-id="btn-14"`), cutting LLM token usage by ~80% and eliminating brittle pixel-guessing.
* **Synthetic-Event Form Injector:** Uses native property-setter overrides + `input`/`change` event dispatching via CDP `Input.insertText` so React/Angular portals (IRCTC, Workday, Amazon) accept injected values reliably.
* **Navigation Trap Defense:** Injects `Page.addScriptToEvaluateOnNewDocument` to neutralize `target="_blank"` and `window.open()` so links stay inside the canvas tile (while allowing legitimate OAuth popups).
* **MV3 Persistence:** Stores `TileMap` and workspace snapshots in `chrome.storage.session` / `local` so Service Worker sleep cycles never lose state.

#### Layer 3: Local Companion Daemon (`localhost` / Native Messaging)
* **Real-Time OS File Watcher:** Indexes `~/Downloads` and `~/Documents` automatically without repeated browser permission prompts.
* **Local OCR + `PDF.js`:** Extracts text from both digital PDFs and **scanned image PDFs/photos** (e.g., Aadhaar, passport, handwritten/scanned marksheets) completely on-device.
* **On-Device Local RAG (Vector Index):** Stores local chunk embeddings in an embedded store so typing `"sem 6 grades"` finds `scan_0042.pdf` by **content**, not just filename.
* **API Key Security:** Keeps the Gemini API key out of the extension bundle.

#### Layer 4: Gemini 2.0 Flash Cross-Tab Brain
* **Cost & Latency Gate:** Triggered only after a **1.5-second interaction debounce** and a **>20% structural DOM diff**, keeping API calls fast (<1s) and token spend minimal.
* **Structured JSON Output:** Returns deterministic action payloads (`OPEN_TAB`, `AUTOFILL`, `UPLOAD_FILE`, `CLICK`, `ALERT`) mapped to tagged DOM IDs—never raw chat paragraphs.

---

## 5. 24-Hour Hackathon Build Scope

### Must-Ship Live Demo (Core Loop)
1. **Live 2–4 Tile Canvas + `#omni` Bar:** Open real logged-in websites via `chrome.windows.create` + CDP screencast + ratio click/type relay.
2. **Local Companion + OCR/Vector Search:** Watch `Downloads/`, index digital + scanned PDFs locally, and power the **Search-to-Upload** (`DOM.setFileInputFiles`) + **1-Click Form Auto-Fill**.
3. **Proactive Gemini Dock:** Semantic interactive-tree extraction → proactive *"Compare?"*, *"Fill from PDF?"*, and cross-tab mismatch nudges.
4. **1-Click Native Payment Handoff:** URL detection + immediate focus handoff to the real Chrome tab.

### Stretch Goals (If Time Permits)
* Pinned Live Mini-Widgets (cropped element HUDs)
* Cross-Site Drag & Drop (`Runtime.evaluate` extract → `Input.insertText` drop)
* Plan A / Plan B Workspace Branching

