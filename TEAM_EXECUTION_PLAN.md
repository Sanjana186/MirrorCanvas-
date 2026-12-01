# MirrorCanvas — 24-Hour Team Execution Plan & Merge Playbook

> **Merge Lead:** Tayi Chakrika  
> **Kickoff:** 11:00 AM | **Milestone 1 (Core Working):** 2:00 PM | **Code Freeze:** 7:00 AM Next Day

---

## 1. Strict File Ownership (Zero Merge Conflicts)

**Golden Rule:** Nobody edits a file outside their zone. If you need something from another zone, ask the owner—never edit their file directly.

| Team Member | Git Branch | Files You OWN / CREATE | Files You MUST NOT TOUCH |
| :--- | :--- | :--- | :--- |
| **Tayi Chakrika** *(Lead + Browser Control)* | `feat/cdp-core` | `background.js`, `manifest.json`, `src/background/*` | `canvas.html`, `canvas.css`, `canvas.js`, `local-helper/*` |
| **Manaswini U** *(Frontend UI)* | `feat/canvas-ui` | `canvas.html`, `canvas.css`, `canvas.js` | `background.js`, `manifest.json`, `local-helper/*` |
| **Sanjana K R** *(Local Helper + AI + Docs)* | `feat/local-helper` | `local-helper/package.json`, `local-helper/server.js`, `local-helper/files.js`, `local-helper/gemini.js`, `local-helper/.env.example` | `background.js`, `manifest.json`, `canvas.html`, `canvas.css`, `canvas.js` |

*(Never commit `.env` or `node_modules/` — keep both in `.gitignore`!)*

---

## 2. Locked API Contracts (So Frontend & Backend Build Simultaneously)

**Local Server URL:** `http://localhost:4310`

1. **`POST /analyze`** (Cross-Tab Reasoning + Proactive Suggestions)
   * **Input:** `{ goal, tiles: [ { tileId, url, title, text, inputs } ], approvedDocsOnly: true }`
   * **Output:** `{ summary, type: "compare" | "conflict" | "autofill" | "assisted_action" | "none", message, actionLabel, payload, activityLogEntry }`
   *(Note: `assisted_action` covers 1–2 step user-approved actions like typing a prompt into ChatGPT from your open tabs, or filling & searching trains right after you finish logging in.)*
2. **`GET /docs/search?q=marksheet`** (Safe-Folder / Picked Downloads Search)
   * **Output:** `{ files: [ { name, path, snippet, fields } ] }`
3. **`POST /intent-urls`** (Goal → Websites to Open)
   * **Input:** `{ goal: "compare MacBook Air M3" }`
   * **Output:** `{ sites: [ { label, url } ] }`

---

## 3. Phase-Wise Execution Plan

### PHASE 1A (11:00 AM – 2:00 PM): Core Cross-Tab Reasoning + Working UI + PDF/Docs Working
**Target at 2:00 PM:** Open 2 real websites side-by-side, see Gemini cross-tab reasoning live in the UI, and read/pull a PDF from your opt-in Safe Folder / Downloads.

* **Manaswini (`feat/canvas-ui`):**
  1. Upgrade top bar (`#omni` goal input) to show suggested site pills + **"Open All"** button.
  2. Upgrade bottom bar (`conflictHud`) into the **Proactive Copilot Dock** with **Approve / Dismiss** buttons + source tag (*"from marksheet.pdf"*).
  3. Add **Safe-Folder File Search** modal/bar + small **Activity Log** drawer.
  4. Wire UI buttons to `http://localhost:4310` (use `USE_MOCK_AI=true` until 1:15 PM so UI never waits on AI).

* **Chakrika (`feat/cdp-core`):**
  1. Add **Multi-URL Goal Spawner** (receive list of URLs from UI → open 2–4 unfocused windows cleanly).
  2. Add **Clean Page Extractor** (grab readable text + empty form input labels/tags—never raw HTML—after 1.5s pause & >20% change).
  3. Add **Form Fill & Click Executor** (React-safe input typing + button clicking by tag ID).
  4. Add **Adaptive-FPS throttling** (idle tiles slow down; hovered tile stays smooth) + popup trap (`target="_blank"` stays in tile).

* **Sanjana (`feat/local-helper`):**
  1. Create `local-helper/` with `package.json` (`express`, `cors`, `chokidar`, `pdf-parse`, `tesseract.js`, `dotenv`).
  2. Build **Opt-In Safe Folder Watcher** (watches *only* the user's chosen `MirrorCanvas-Vault/` or explicitly picked Downloads files—never full File Explorer) + `pdf-parse` + `tesseract.js` OCR for scanned IDs.
  3. Build **Source-Tagged Fact Store** (`{ key, value, source }`) + sensitive-number redaction (cards/CVVs stripped before Gemini).
  4. Build **Gemini 2.0 Flash** caller with **3-key rotation**, **disk response cache**, **`USE_MOCK_AI` switch**, and **prompt-injection shield** (page text = data only).

* **⏰ 1:30 PM – 2:00 PM: MERGE & TEST #1 (Led by Chakrika)**
  1. Manaswini & Sanjana commit and push to their branches.
  2. Chakrika merges `feat/canvas-ui` + `feat/local-helper` + `feat/cdp-core` into `main` and resolves any wiring mismatches.
  3. **Test Live:** Open 2 real tabs → Gemini reads both & displays cross-tab reasoning in the UI → search & read a local PDF/scan from the Safe Folder.
  4. Manaswini & Sanjana run `git pull origin main` into their branches.

---

### PHASE 1B (2:00 PM – 6:00 PM): Auto-Fill + Assisted Actions + Search-to-Upload + Payment Jump
* **Manaswini:** Wire **Approve / Reject** preview in the Copilot Dock for form fills and **1–2 step assisted actions** (e.g., *"Send open-tab context to ChatGPT"* or *"Search Mysuru trains now"* after login), wire *"Pay on Official Tab"* alert button, polish Activity Log.
* **Chakrika:** Reuse the Form Fill & Click Executor to support **1–2 step assisted actions** (type text into prompt/search box + click Submit/Search only when user clicks Approve). Intercept *"Upload"* file-chooser clicks on sites → trigger Safe-Folder Search → inject chosen file (`DOM.setFileInputFiles`). Add **Payment URL Detector** → 1-click native tab focus jump.
* **Sanjana:** Add **Rules-First Cascade** (instant JS regex for `name`, `email`, `phone` before calling Gemini) + domain mapping cache + add `assisted_action` triggers to Gemini prompt (e.g., detect ChatGPT prompt box or post-login search form) + tune cross-tab conflict prompts.

* **⏰ 5:30 PM – 6:00 PM: MERGE & TEST #2**
  * All push → Chakrika merges to `main` → test end-to-end: Goal → Open Tabs → Cross-Tab Insight → PDF Auto-Fill (with Approve) → 1-Click Assisted Action (e.g., ChatGPT prompt / post-login search) → Search-to-Upload → Payment Jump.

---

### PHASE 1C (6:00 PM – 9:00 PM): Real-Site Stress Test & Hardening
* Test on real, messy websites (Amazon, Flipkart, IRCTC post-login train search, Workday/Google Forms, ChatGPT prompt injection from open tabs).
* Fix React input quirks, tune debounce/diff thresholds, verify 3-key rotation works cleanly under load.
* **⏰ 9:00 PM:** Phase 1 Locked & Complete!

---

### PHASE 2 (9:00 PM – 1:00 AM): Bonus Features (ONLY if Phase 1 is 100% Solid!)
* **Manaswini:** Quick-Fill Pocket (clickable fact pills) + Pinned Live Price Widget.
* **Chakrika:** Cross-Site Drag & Drop + Plan A / Plan B switcher.
* **Sanjana:** Improve OCR accuracy on messy phone photos + polish conflict schemas.
* **⏰ 1:00 AM: MERGE & CROSS-LAPTOP TEST** — Install and run on **all 3 laptops**.

---

### CODE FREEZE & DEMO PREP (7:00 AM – 11:00 AM)
* **7:00 AM:** Hard code freeze. No new features!
* **7:00 AM – 9:00 AM:** Rehearse the exact live demo 5 times + record a backup video.
* **9:00 AM – 11:00 AM:** Finalize slides (Team ID, updated Tech Stack & MVP bullets) + pitch rehearsal.

---

## 4. Merge Lead Checklist (For Chakrika at Every Checkpoint)

```bash
# 1. Switch to main & pull latest
git checkout main
git pull origin main

# 2. Merge each teammate's branch one by one
git merge feat/local-helper
git merge feat/canvas-ui
git merge feat/cdp-core

# 3. Test: Start local-helper + Reload Chrome Extension + Test Flow
# 4. Push clean main
git push origin main
```
Then tell Manaswini & Sanjana: **`git pull origin main`** on their branches.

---

## 5. How Big Is the Jump to "Autonomous Actions" (e.g., Prompting ChatGPT or Searching Trains After Login)?
* **1–2 Step Assisted Actions (e.g., *"You logged into IRCTC — click to fill Mysuru & search trains"* or *"Send open-tab summary into ChatGPT prompt box"*):**
  * **NOT a big jump at all!** It uses the exact same **Input Typing + Button Click** engine you already build in Phase 1, triggered by a 1-click **Approve** button. Super reliable and demo-friendly!
* **Full 10-Step Unsupervised Autopilot:**
  * **Big jump & fragile** (breaks on popups/CAPTCHAs, burns free Gemini rate limits, and contradicts our *"power-steering, not autopilot"* model). Stick to **1–2 step user-approved actions**.

