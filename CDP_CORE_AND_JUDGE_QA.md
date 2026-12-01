# MirrorCanvas — CDP Core (`feat/cdp-core`) & Judge Q&A Guide

> **Branch:** `feat/cdp-core` | **Owner:** Tayi Chakrika (Lead)

---

## 1. What Is Implemented on `feat/cdp-core`

### A. Dedicated Unfocused Windows + Adaptive Streaming
* Opens each site in its own unfocused Chrome window (`focused: false`) so tabs never freeze and keep 100% real logins/cookies, and closes the window cleanly when you close the tile.
* Idle tiles drop frame rate (`everyNthFrame: 4`), while the active/hovered tile (`SET_ACTIVE_TILE`) runs full speed—with a `500ms` stall screenshot backup.
* Popup links (`target="_blank"` & `window.open`) stay inside the tile; fixed `TOUCH_EVENT` sizing bug.

### B. Clean Page Extractor (`TILES_SNAPSHOT`)
* Automatically runs **1.5s after page load** (and only sends updates when **>20% of the page text changed**), or on demand via `EXTRACT_ALL_TILES`.
* Strips scripts/styles/SVGs, caps clean text at 3,000 chars, tags visible form boxes (`data-mc-id="mc-in-0"`, skipping password/card/CVV fields for privacy), and tags top clickable buttons/links (`mc-act-0`).

### C. Multi-Site Launcher (`SPAWN_BATCH`)
* Opens up to 4 websites side-by-side from a single goal list (individual `+ Add Live Tile` has no limit).

### D. React-Safe Form Fill & 1–2 Step Assisted Actions
* `APPLY_FILL`: Fills tagged boxes using native value-setters + `input`/`change` events so React/Angular sites (Amazon, Workday, IRCTC) save the text.
* `CLICK_ELEMENT` & `ASSISTED_ACTION`: Clicks tagged buttons or runs user-approved 1–2 step actions (like pasting a prompt into ChatGPT and hitting send, or filling & searching trains after login).

### E. Search-to-Upload & Payment Gate Detection
* Intercepts website file-upload clicks (`FILE_CHOOSER_OPENED`) and uploads chosen files directly via `UPLOAD_FILE` (`DOM.setFileInputFiles`).
* Watches URLs for payment gateways (`/checkout`, `/payment`, `/upi`, Razorpay, Stripe, Paytm, etc.) and alerts the UI (`PAYMENT_DETECTED`) so 1 click triggers your existing `FOCUS_TAB` handoff.

---

## 2. Possible Judges' Questions & Sharp Answers

### Architecture & Browser Tech

**Q1: Why not just use HTML `<iframe>`s inside a webpage? Why `chrome.debugger` (CDP)?**
* **Answer:** Modern websites (Amazon, IRCTC, Google, banks) block `<iframe>`s via `X-Frame-Options: DENY` and Content Security Policy, strip `SameSite=Lax` cookies so you appear logged out, and freeze payment gateways. By running each site in its own dedicated unfocused Chrome window and streaming via CDP, 100% of real cookies, logins, CAPTCHAs, and site security remain intact.

**Q2: Why open each tile in its own unfocused window instead of a normal background tab?**
* **Answer:** Chromium throttles and stops painting background tabs in the same window (`active: false`), which freezes `Page.startScreencast`. Giving each site its own unfocused window keeps it as the active tab inside that window so Chromium renders frames continuously, while we still throttle idle tiles (`everyNthFrame: 4`) to save CPU.

**Q3: Doesn't Chrome's built-in `chrome.debugger` show a "debugging" banner or break if a site uses React?**
* **Answer:** The debugger banner on background windows is normal Chrome behavior and doesn't affect the user's canvas. For React/Angular sites that ignore `input.value = "..."`, we use native `HTMLInputElement.prototype` value-setters plus `input`/`change` event dispatching so frameworks register every autofilled value.

**Q4: Why not run headless Playwright/Puppeteer in the cloud?**
* **Answer:** Cloud servers don't have the user's existing logins or cookies, get instantly blocked by Cloudflare/IRCTC/bank anti-bot systems on datacenter IPs, and create massive privacy liability. Running locally in the user's own Chrome keeps residential trust and zero cloud session exposure.

**Q5: What about other browsers (Edge, Brave, Arc, Safari, Firefox)?**
* **Answer:** Because we use standard Manifest V3 + CDP, MirrorCanvas works across **all Chromium-based browsers** (Chrome, Edge, Brave, Arc, Opera)—covering ~80%+ of desktop users.

---

### AI, Rate Limits & Local Files

**Q6: Isn't sending 4 open websites to an LLM every second super slow and expensive?**
* **Answer:** We never send raw HTML or slow screenshots to Gemini. We extract a compact semantic digest (clean text capped at 3,000 chars + tagged visible inputs/actions), debounce for 1.5s after interaction, and only trigger Gemini when >20% of the page changed—plus simple fields (`name`, `email`, `phone`) match via local rules first with zero API calls, backed by response caching and 3-key rotation.

**Q7: What if a user's ID card or marksheet is a scanned photo/PDF, not selectable text?**
* **Answer:** Digital PDFs are parsed locally with `pdf-parse`, and scanned PDFs/images fall back to on-device OCR (`tesseract.js`) inside our local helper—so even photographed Aadhaar/IDs and scanned marksheets work.

**Q8: How do you prevent the AI from getting confused or picking the wrong button?**
* **Answer:** Vision agents guess pixel `(x, y)` coordinates from screenshots and often misclick. We tag real DOM elements (`data-mc-id="mc-in-0"`) directly, Gemini selects the exact tag ID, and Chrome clicks/fills that exact element—plus nothing is ever filled or submitted without the user clicking **Approve**.

---

### Security & Privacy

**Q9: Aren't you giving an AI full access to the user's entire laptop File Explorer?**
* **Answer:** No—never. MirrorCanvas only indexes an **opt-in Safe Folder** (or files the user explicitly picks from Downloads). Everything outside that folder is 100% invisible, raw PDFs stay on-device, and sensitive patterns like card numbers/CVVs are redacted before any AI call.

**Q10: What about Prompt Injection (a malicious webpage hiding invisible text to hijack the AI)?**
* **Answer:** We enforce three guardrails: (1) Webpage text is treated strictly as **untrusted data**, never instructions; (2) Gemini can only output from a fixed allowlist of safe actions (`compare`, `conflict`, `autofill`, `assisted_action`); and (3) MirrorCanvas **never auto-submits** forms or touches passwords/bank OTPs—every action requires explicit user approval, and payments always hand off to the native Chrome tab.

---

### Competitive Positioning

**Q11: How is this different from Chrome's "Ask Gemini", Google Disco, or Side-Panel AI extensions (like Surfie)?**
* **Answer:** Sidebars and "Ask Gemini" only give dead text in a cramped side panel—you still have to bounce back into tabs to click, fill, and compare. Google Disco generates synthetic summary UIs that break real logins, seat maps, and checkout. MirrorCanvas puts the **real, live websites** side-by-side on one canvas so you interact, auto-fill from local files, and compare in one place without leaving the board.

**Q12: Isn't Quick-Fill / Auto-Fill just Chrome Autofill?**
* **Answer:** Chrome Autofill only stores one static personal profile and breaks on custom forms (IRCTC, Workday, visa portals). MirrorCanvas pulls **task-specific facts with source provenance** (`cgpa: 8.42 — from marksheet.pdf`) from your local PDFs and open tabs, handles multi-person forms, and even intercepts file-upload dialogs so you can search and upload documents by content.

**Q13: Why not a fully autonomous browser agent like OpenAI Operator or Claude Computer Use?**
* **Answer:** Autonomous agents take 5–15 seconds per vision click, fail on CAPTCHAs and SMS OTPs, and nobody trusts them with real credit cards or subjective choices. MirrorCanvas is **power-steering, not autopilot**: AI eliminates the copy-paste tax and catches cross-tab mistakes, while the human keeps control over decisions, OTPs, and payment.
