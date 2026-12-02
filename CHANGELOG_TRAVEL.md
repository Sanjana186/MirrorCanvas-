# MirrorCanvas Travel Workspace — Engineering Changelog

## Stage 1 — Stabilise Browser & Tile Runtime (2026-12-02)

### Files Changed
- `background.js`:
  - Added adaptive per-tile screencast pacing (`~18 FPS` focused tile, `~2 FPS` unfocused background tiles) with immediate `Page.screencastFrameAck` and safe `port.postMessage` error guards.
  - Capped `dpr` at `1.25` in both `spawnSingleTile` and `SET_VIEWPORT`, and added explicit `maxWidth`/`maxHeight` + `quality: 72` bounds to `Page.startScreencast`.
  - Guarded `requestFreshFrame` and `tabs.onUpdated(complete)` so blocking `Page.captureScreenshot` is skipped whenever `Page.screencastFrame` painted within `220–280ms`.
  - Capped `extractPageContext()` DOM walk (`350–600` nodes) and raised scroll/click passive snapshot debounce to `4000ms` to prevent layout-thrash freezes on heavy SPAs.
  - Added explicit `TILE_LOADING`, `TILE_NAV_ERROR` (from `Page.navigate` `errorText`), `TILE_DISCONNECTED` (from `chrome.debugger.onDetach`, `chrome.tabs.onRemoved`, and `Detached` CDP errors), and `RECONNECT_TILE` recovery handler.
- `canvas.js`:
  - Matched canvas backing store `this.dpr` to `1.25` (1:1 with screencast bitmap).
  - Throttled non-drag `mouseMoved` IPC to `95ms` (kept drag selection at `36ms`).
  - Added `TileInstance.setTileStatus()` and `TileInstance.reconnect()` for non-destructive loading, slow-page (`>9s`), navigation-error, and disconnected recovery banners (`↻ Reconnect` / `↗ Open URL`).
  - Wired `TILE_LOADING`, `TILE_LOAD_COMPLETE`, `TILE_NAV_ERROR`, `TILE_DISCONNECTED`, and `ERROR` handlers; changed `TILE_READY` to `layoutEqualWidths(false)` so manual tile sizes are preserved.
- `canvas.css`:
  - Styled `.tile-status-banner` (`loading`, `warn`, `error`, `disconnected`) and recovery action buttons.
- `silk-bg.js`:
  - Replaced continuous 60 FPS WebGL `requestAnimationFrame` loop with single static render + resize redraw (`0%` background GPU overhead).
- `local-helper/test-stage1-runtime.js`:
  - Added automated Stage 1 runtime verification suite (7 checks).

### Automated Tests Executed & Results
- `node local-helper/test-stage1-runtime.js`: **7/7 passed** (syntax, adaptive pacing, screencast guard, DOM cap, static WebGL, failure/recovery wiring, 4-SPA stress simulation).
- `node local-helper/test-v2-boards.js`: **16/16 passed** (full V2 regression suite).

### Pending Live Chrome Acceptance Criteria (Before Stage 2)
- Reload extension in `chrome://extensions` and verify in live Chrome:
  1. Ordinary page (e.g., `wikipedia.org`) loads crisply and scrolls/clicks cleanly.
  2. 3–4 heavy SPA tabs (e.g., MakeMyTrip, Cleartrip, Booking.com, Agoda) open and stay responsive without freezing.
  3. Failed navigation (e.g., `https://nonexistent-domain-mc-test.invalid`) displays the honest red error banner with `↻ Reconnect` instead of hanging forever.
  4. Closing a backing Chrome tab externally displays the `Tile disconnected` banner and `↻ Reconnect` restores the live tile.
  5. Existing `Add Tile`, direct URL, Vault, Side Chat, and collapsible findings dock all work normally.


---

## Stage 2 — Unified Persistent TaskContext / TripContext (2026-12-02)

### Files Changed
- `local-helper/taskContext.js`:
  - Promoted `structuredState` to the full unified `TripContext` schema: `domain`, `parameters`, provenance-tagged `facts`, `confirmed[]`, `inferred[]`, `unverified[]`, `flights: { shortlisted, selected }`, `hotels: { shortlisted, selected }`, `itinerary[]`, `geoCache{}`, and `changeHistory[]`.
  - Added `upsertTripOption()` (with automatic `changeHistory` swap diffs and unverified-gap resolution), `clearTripSelection()`, `upsertItineraryItem()`, `setGeoCacheEntry()`, and `getActiveTravelTask()`.
  - Added non-blocking async disk persistence (`local-helper/.cache/task-contexts.json`, 6-hour TTL) so trip state survives helper restarts.
- `local-helper/server.js`:
  - Added `GET /task/trip` and `POST /task/trip` (`merge_facts`, `shortlist_flight`, `select_flight`, `shortlist_hotel`, `select_hotel`, `add_itinerary`, `clear_selection`).
- `local-helper/sourceDiscovery.js`:
  - Hardened task reuse in `handleGoalConversation` so travel messages link to the active travel task while unrelated non-travel queries (e.g., laptop comparison) stay isolated.
- `local-helper/test-stage2-tripcontext.js`:
  - Added 6 automated tests for provenance protection, option selection & `changeHistory` diffs, itinerary/geo cache, disk persistence round-trip, and unrelated-task isolation.

### Automated Tests Executed & Results
- `node local-helper/test-stage2-tripcontext.js`: **6/6 passed**
- `node local-helper/test-stage1-runtime.js`: **7/7 passed**
- `node local-helper/test-v2-boards.js`: **16/16 passed**

### Unresolved Limitations (Planned for Stages 3–6)
- Natural-language shortlisting/selection from Side Chat and automatic DOM extraction into `flights`/`hotels`/`itinerary` will be wired in Stage 4.
- Verified geographic distance lookups and itinerary research providers will be added in Stages 3 and 5.

---

## Stage 3 — Direct Multi-Provider Flight, Hotel & Itinerary Discovery (2026-12-02)

### Files Changed
- `local-helper/travelProviders.js`:
  - Added `ITINERARY_PROVIDERS` (`en.wikivoyage.org`, `www.tripadvisor.in`, `www.lonelyplanet.com`) — zero generic Google/Bing search fallback.
  - Added explicit 4-stage `executionStages` contract (`websiteOpening`, `fieldPopulation`, `searchExecution`, `resultExtraction: "pending_page_load"`) on every provider.
  - Replaced `url_search_executed` with `url_search_initiated` / `direct_destination_guide` / `homepage_form_assist` so a URL opening is never reported as a completed search before page load & DOM extraction.
- `local-helper/sourceDiscovery.js`:
  - Wired `travelKind: "itinerary"` (*"Find interesting places to visit in..."*) with inherited `destination`/`area` from `TripContext`.
  - Updated Side Chat replies & `browserAction.stages` to distinguish website opening, parameter/field population, search initiation, and pending result extraction.
- `local-helper/test-stage3-providers.js`:
  - Added 6 automated checks covering multi-destination flights, IndiGo SPA limitation, multi-provider hotels, multi-provider itinerary guides, zero Google/Bing fallback, and the 4-stage honesty contract.

### Automated Tests Executed & Results
- `node local-helper/test-stage3-providers.js`: **6/6 passed**
- `node local-helper/test-stage2-tripcontext.js`: **6/6 passed**
- `node local-helper/test-stage1-runtime.js`: **7/7 passed**
- `node local-helper/test-v2-boards.js`: **16/16 passed**

### Unresolved Limitations (Planned for Stages 4–5)
- Extraction of actual flight/hotel/attraction items from loaded DOM blocks and natural-language shortlisting/selection via Side Chat will be implemented in Stage 4.
- Tripadvisor may occasionally present anti-bot challenges on some networks (Wikivoyage is opened alongside as a fast, structured guide).

---

## Stage 4 — Structured Extraction, Provenance & NL Shortlisting/Selection (2026-12-02)

### Files Changed
- `local-helper/travelExtractor.js` (new):
  - Extracts structured flight options, hotel options, and attractions/itinerary items from open tile blocks with exact `sourceId`, `sourceTitle`, and verbatim `quote` provenance.
  - Leaves unstated policies (e.g., late-night check-in, reservations) strictly `null`/unverified — never fabricates fields.
  - Added `parseShortlistOrSelectionCommand()` supporting natural-language shortlisting, selection, replacement, and itinerary additions via Side Chat while rejecting booking/payment commands.
- `local-helper/sourceDiscovery.js`:
  - Wired Stage 4 extraction & NL selection into `handleGoalConversation`, updating `TaskContext.structuredState` (`flights`, `hotels`, `itinerary`, `changeHistory`) and returning replacement diffs when options are swapped.
- `canvas.js`:
  - Upgraded `#chatTripCard` to display selected/shortlisted flight, selected/shortlisted hotel, and itinerary count badges directly in Side Chat.
- `local-helper/test-stage4-extraction.js`:
  - Added 5 automated tests verifying extraction, provenance, unstated-policy honesty, NL shortlist/select/replace/itinerary matching, and payment-command rejection.

### Automated Tests Executed & Results
- `node local-helper/test-stage4-extraction.js`: **5/5 passed**
- `node local-helper/test-stage3-providers.js`: **6/6 passed**
- `node local-helper/test-stage2-tripcontext.js`: **6/6 passed**
- `node local-helper/test-stage1-runtime.js`: **7/7 passed**
- `node local-helper/test-v2-boards.js`: **16/16 passed**

---

## Stage 5 — Geographic & Itinerary Intelligence (2026-12-02)

### Files Changed
- `local-helper/geoService.js` (new):
  - Implemented cached OpenStreetMap Nominatim geocoding + OSRM road driving routing (`distanceKm`, `durationMin`, `straightLineKm`) with labeled `straight_line_haversine` fallback (never fabricates drive time) and honest `unverified` return on offline/unknown places.
- `local-helper/sourceDiscovery.js`:
  - Automatically resolves verified hotel ↔ attraction distance & driving time when an attraction is added to the itinerary, caching results in `TaskContext.structuredState.geoCache` and flagging long transit (`>= 30 km` or `>= 50 min`).
- `local-helper/server.js`:
  - Added `GET /geo/distance?from=...&to=...&hint=...`.
- `local-helper/test-stage5-geo.js`:
  - Added 5 automated tests covering Haversine accuracy across cities, verified `driving_osrm`, `straight_line_haversine` fallback without fabricated drive time, and `unverified` offline/unknown handling.

### Automated Tests Executed & Results
- `node local-helper/test-stage5-geo.js`: **5/5 passed**
- `node local-helper/test-stage4-extraction.js`: **5/5 passed**
- `node local-helper/test-stage3-providers.js`: **6/6 passed**
- `node local-helper/test-stage2-tripcontext.js`: **6/6 passed**
- `node local-helper/test-stage1-runtime.js`: **7/7 passed**
- `node local-helper/test-v2-boards.js`: **16/16 passed**
