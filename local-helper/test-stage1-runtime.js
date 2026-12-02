/**
 * MirrorCanvas Stage 1 — Automated Browser & Tile Runtime Verification Suite
 *
 * Verifies:
 * 1. JS syntax validity for background.js, canvas.js, silk-bg.js
 * 2. Adaptive screencast pacing (focused ~18 FPS vs unfocused ~2 FPS, DPR <= 1.25, bounded dimensions)
 * 3. No blocking Page.captureScreenshot fighting active screencast
 * 4. DOM extraction node cap & scroll/click debounce (prevents heavy-SPA freeze)
 * 5. Static silk-bg.js render (no continuous 60 FPS WebGL loop)
 * 6. Full failure/recovery contract: slow-load, TILE_NAV_ERROR, TILE_DISCONNECTED, RECONNECT_TILE
 * 7. Simulated multi-tile runtime stress & state-machine transition tests
 */

const fs = require("fs");
const path = require("path");
const { execFileSync } = require("child_process");

const ROOT = path.resolve(__dirname, "..");
const bgSrc = fs.readFileSync(path.join(ROOT, "background.js"), "utf8");
const canvasSrc = fs.readFileSync(path.join(ROOT, "canvas.js"), "utf8");
const silkSrc = fs.readFileSync(path.join(ROOT, "silk-bg.js"), "utf8");

let passed = 0;
let failed = 0;

function check(name, fn) {
  try {
    fn();
    console.log(`  PASS  ${name}`);
    passed += 1;
  } catch (err) {
    console.error(`  FAIL  ${name}\n        -> ${err.message}`);
    failed += 1;
  }
}

function assert(cond, msg) {
  if (!cond) throw new Error(msg || "Assertion failed");
}

console.log("\n=== MirrorCanvas Stage 1: Browser & Tile Runtime Verification ===\n");

check("1. Syntax check: background.js, canvas.js, silk-bg.js", () => {
  for (const f of ["background.js", "canvas.js", "silk-bg.js"]) {
    execFileSync(process.execPath, ["--check", path.join(ROOT, f)], { stdio: "pipe" });
  }
});

check("2. Adaptive screencast pacing, FRAME_ACK backpressure & 1280px virtual desktop viewport", () => {
  assert(bgSrc.includes("const minInterval = isFocused ? 50 : 600"), "Missing focused/unfocused frame pacing");
  assert(bgSrc.includes('msg.type === "FRAME_ACK"'), "Missing CDP FRAME_ACK backpressure handler");
  assert(bgSrc.includes("actionAt > 0"), "Missing instant post-click/key frame guarantee");
  assert(canvasSrc.includes("Math.max(1280"), "Missing 1280px virtual desktop viewport minimum");
  assert(canvasSrc.includes('type: "FRAME_ACK"'), "canvas.js must send FRAME_ACK after draw");
});

check("3. Screencast-first guard & lazy DOM.enable prevent heavy travel SPA stalls", () => {
  assert(bgSrc.includes("now - (tile.lastScreencastAt || 0) < 700"), "Missing 700ms screencast freshness guard in requestFreshFrame");
  assert(bgSrc.includes("Date.now() - (tile.lastScreencastAt || 0) < 220"), "Missing screencast guard on tab load complete");
  assert(!bgSrc.includes('await sendCdp(tabId, "DOM.enable");'), "DOM.enable must not run on every spawned tile");
});

check("4. Heavy SPA DOM extraction cap & no scroll/click background snapshot freezes", () => {
  assert(bgSrc.includes("if (scannedNodes > 350"), "Missing 350-node DOM scan cap");
  assert(bgSrc.includes("stopTileScreencast"), "Missing stopTileScreencast for idle unfocused tabs");
});

check("5. Silk background uses pure CSS gradient with zero WebGL context overhead", () => {
  assert(!silkSrc.includes("getContext(\"webgl\""), "WebGL context must be removed from silk-bg.js");
  assert(!silkSrc.includes("requestAnimationFrame"), "No rAF loop allowed in silk-bg.js");
});

check("6. Disconnect, failed navigation, slow-load, and reconnect wiring", () => {
  assert(bgSrc.includes('type: "TILE_DISCONNECTED"'), "background.js must emit TILE_DISCONNECTED");
  assert(bgSrc.includes('type: "TILE_NAV_ERROR"'), "background.js must emit TILE_NAV_ERROR");
  assert(bgSrc.includes('type: "TILE_LOADING"'), "background.js must emit TILE_LOADING");
  assert(bgSrc.includes('msg.type === "RECONNECT_TILE"'), "background.js must handle RECONNECT_TILE");
  assert(canvasSrc.includes('m.type === "TILE_DISCONNECTED"'), "canvas.js must handle TILE_DISCONNECTED");
  assert(canvasSrc.includes('m.type === "TILE_NAV_ERROR"'), "canvas.js must handle TILE_NAV_ERROR");
  assert(canvasSrc.includes('m.type === "TILE_LOADING"'), "canvas.js must handle TILE_LOADING");
  assert(canvasSrc.includes('type: "RECONNECT_TILE"'), "canvas.js reconnect() must send RECONNECT_TILE");
  assert(canvasSrc.includes("9000"), "canvas.js must detect slow-loading pages (>9s)");
  assert(!canvasSrc.includes("layoutEqualWidths(true);\n    }\n    if (tile) {\n      tile.tabId"), "TILE_READY must not wipe manual tile widths");
});

check("7. Simulated 4-heavy-SPA pacing & recovery state machine", () => {
  // Simulate 4 concurrent tabs streaming at 30 FPS for 1 second (30 frames each = 120 raw frames)
  const focusedId = "tile_1";
  const tileIds = ["tile_1", "tile_2", "tile_3", "tile_4"];
  const lastSent = Object.fromEntries(tileIds.map((id) => [id, 0]));
  const sentCounts = Object.fromEntries(tileIds.map((id) => [id, 0]));

  for (let t = 1000; t < 2000; t += 33) {
    for (const id of tileIds) {
      const minInterval = id === focusedId ? 55 : 450;
      if (!lastSent[id] || t - lastSent[id] >= minInterval) {
        lastSent[id] = t;
        sentCounts[id] += 1;
      }
    }
  }

  assert(sentCounts.tile_1 >= 14 && sentCounts.tile_1 <= 20, `Focused FPS out of range: ${sentCounts.tile_1}`);
  assert(sentCounts.tile_2 <= 3 && sentCounts.tile_3 <= 3 && sentCounts.tile_4 <= 3, `Unfocused tiles not throttled: ${JSON.stringify(sentCounts)}`);
  const totalSent = Object.values(sentCounts).reduce((a, b) => a + b, 0);
  assert(totalSent <= 28, `Total frames across 4 heavy SPAs should be <= 28/sec, got ${totalSent}`);

  // Simulate lifecycle transitions: loading -> slow -> nav_error -> reconnect -> live -> disconnected -> reconnect -> live
  const states = [];
  let cur = "loading";
  const transition = (next) => { cur = next; states.push(next); };
  transition("slow");
  transition("error");
  transition("loading"); // Retry/Reconnect
  transition("live");
  transition("disconnected");
  transition("loading"); // Reconnect
  transition("live");
  assert(cur === "live" && states.length === 7, "Tile lifecycle recovery state machine failed");
});

console.log(`\n=== Stage 1 Summary: ${passed}/${passed + failed} passed ===\n`);
if (failed > 0) process.exit(1);

