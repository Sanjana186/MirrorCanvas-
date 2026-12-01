# MirrorCanvas — The Spatial Intent Cockpit
> **Infinite 2D spatial cockpit tele-operating live, authenticated Chrome tabs with a shared AI cognitive bus and local Document-to-Web Bridge**

**Category:** `AI/ML` · `Fintech` · `Web Application` · **Track:** Track 2: Beyond The Browser (wHACKiest 2026) · **Team:** CodeVerse (MSRIT)

## Problem Statement & Purpose
Web tabs are isolated silos that force humans to act as manual copy-paste middleware—re-typing local PDF data across 3–4 forms and catching cross-site contradictions (like train arrival vs. hotel check-in clashes) in their heads. MirrorCanvas replaces isolated tabs with live 2D website tiles tele-operated via Chrome DevTools Protocol (CDP), paired with a local opt-in Document Vault (pdf-parse + offline Tesseract OCR), a rules-first + Gemini Flash cross-tab conflict engine, ElevenLabs voice alerts, and 1-click native bank-grade checkout handoff.

## System Architecture
```mermaid
flowchart LR
  UI["Spatial 2D Canvas UI"] --> SW["MV3 Service Worker + CDP"]
  SW --> TABS["Live First-Party Chrome Tabs"]
  SW --> LH["Local Helper :4310"]
  LH --> VAULT["Opt-In Vault (pdf-parse + OCR)"]
  LH --> AI["Rules-First + Gemini Flash"]
```

## AI Models, Data Sources & Guardrails
- **Hybrid Intelligence Pipeline:** Fast deterministic local rules first (0 API calls for common matches & exact math), followed by Gemini Flash (`gemini-flash-lite-latest` with multi-key rotation and SHA-256 disk caching).
- **Document & OCR Ingestion:** Opt-in local folder watcher (`~/MirrorCanvas-Vault`) using `pdf-parse` for digital PDFs and offline `tesseract.js` OCR for scanned PDFs/images.
- **Safety & Evaluation Guardrails:** Sensitive numbers (cards, CVVs, PINs, OTPs, Aadhaar) are redacted before LLM calls, untrusted webpage text is isolated inside `<UNTRUSTED_PAGE_DATA>` delimiters, and all form fills/actions require explicit user approval.

## Tech Stack
- Chrome Extension (Manifest V3)
- Chrome DevTools Protocol (CDP)
- Node.js & Express
- Chokidar (File Watcher)
- pdf-parse (Local PDF Extraction)
- Tesseract.js (Offline OCR)
- Google Gemini Flash API
- ElevenLabs Voice TTS/STT
- Git Pre-commit Hooks
- GitHub Actions CI/CD
- HTML5 Canvas / Vanilla JS / CSS

## Local API Endpoints
- `POST /analyze`
- `GET /docs/search`
- `POST /intent-urls`
- `GET /`
- `GET /health`
- `GET /docs/facts`
- `POST /docs/pick`
- `POST /docs/rescan`
- `GET /activity-log`
- `GET /docs/raw`
- `GET /docs/view`

## Key Repository Structure
```text
.githooks/commit-msg
.githooks/pre-commit
.githooks/prepare-commit-msg
.github/workflows/whackiest-readme.yml
.whackiest-project.json
CDP_CORE_AND_JUDGE_QA.md
PROJECT-SPEC-AND-CHECKLIST.md
README.md
UPGRADE-AND-FEATURE-INTEGRATION-GUIDE.md
background.js
canvas.css
canvas.html
canvas.js
local-helper/QA-PREP.md
local-helper/files.js
local-helper/gemini.js
local-helper/package-lock.json
local-helper/package.json
local-helper/server.js
local-helper/test-demo.js
manifest.json
mirrorcanvas-product-architecture-spec-1.md
mirrorcanvas-product-architecture-spec.md
offscreen.html
offscreen.js
scripts/classify-commit.js
scripts/generate-readme.js
scripts/install-hooks.js
scripts/split-commit.js
silk-bg.js
spatial-canvas-technical-blueprint.md
src/background/cdp-client.js
src/background/service-worker.js
src/background/tab-manager.js
src/canvas.css
... (12 more files)
```

## Installation & Quick Start
1. Open Chrome and navigate to `chrome://extensions/`.
2. Enable **Developer Mode** and click **Load unpacked**, selecting this repository root.
3. Start the Local Helper backend:
   ```bash
   cd local-helper
   npm install
   cp .env.example .env
   npm start
   ```
4. Enable wHACKiest intelligent pre-commit hooks:
   ```bash
   node scripts/install-hooks.js
   ```

## Verified Capabilities (Evidence-Cited)
- Automated personalized README GitHub Action workflow [1] — `.github/workflows/whackiest-readme.yml:13`
- Automatic payment-gate detection & native checkout handoff [2] — `background.js:46`
- Live CDP tele-operation via chrome.debugger [3] — `background.js:405`
- Pre-LLM sensitive-number redaction (cards/CVVs/Aadhaar) [4] — `local-helper/files.js:19`
- Offline scanned-document OCR via Tesseract.js [5] — `local-helper/files.js:300`
- Prompt-injection shield using untrusted data delimiters [6] — `local-helper/gemini.js:1397`
- Cross-tab reasoning endpoint (POST /analyze) [7] — `local-helper/server.js:49`
- Content-based local file search (GET /docs/search) [8] — `local-helper/server.js:80`
- Proactive voice alerts & speech-to-text via ElevenLabs [9] — `offscreen.js:44`
- Hunk-level Git pre-commit classification engine [10] — `scripts/classify-commit.js:74`

## Engineering Commit Story
`[@...]` (12 recent commits: 67% other · 17% brainwave · 8% blueprint · 8% unbreak)

## Recent Activity
- `blueprint: add wHACKiest pre-commit hooks and automated README GitHub Action`
- `brainwave: add Use Case 4 3-way invoice reconciliation and real-site Gmail/Sheets support`
- `unbreak: harden Phase 2 AI prompts, eligibility rules, assisted_action, and 22/22 hard test suite`
- `brainwave: harden gemini prompts, grounding, curated site sets, voice brevity, and S1-S5/H1-H5 test suite`
- `perf,fix(ui): fix top-bar search bar visibility, pause WebGL silk shader when tiles are open, and skip desktop touchMove spam`
- `fix(vault): skip CDP loader & SET_VIEWPORT when resizing local Vault doc tiles`

> **Category Evidence Vote:** AI/ML: 6 pts · Fintech: 5 pts · Web Application: 5 pts · Developer Tool: 5 pts

## Team
- Tayi Chakrika (Lead + CDP Core) — 1MS24CS200
- Manaswini U (Frontend Spatial Canvas UI) — 1MS24IS135
- Sanjana K R (Local Helper + AI + Docs + Brownie Challenge) — 1MS24IS106

---
_Auto-maintained by **wHACKiest Personalized README Generator** (`AI/ML` profile · engine: `deterministic`)._
