#!/usr/bin/env node
/**
 * wHACKiest — Atomic Commit Auto-Splitter with Safety Net (`git stash create` + `--undo`)
 *
 * When staged changes span multiple wHACKiest categories (e.g. `polish` + `brainwave`),
 * saves a backup snapshot via `git stash create` + HEAD ref in `.git/WHACKIEST_UNDO_SPLIT.json`,
 * then sequentially commits each category's files with its exact wHACKiest prefix.
 *
 * Usage:
 *   node scripts/split-commit.js          # Split current staged files into atomic commits
 *   node scripts/split-commit.js --undo   # Safely undo the last auto-split and restore index
 */

const fs = require("fs");
const path = require("path");
const { execSync } = require("child_process");
const { analyzeStaged } = require("./classify-commit");

function runGit(cmd) {
  return execSync(`git ${cmd}`, { encoding: "utf8", stdio: ["pipe", "pipe", "pipe"] }).trim();
}

function getUndoPath() {
  const gitDir = runGit("rev-parse --git-dir");
  return path.join(gitDir, "WHACKIEST_UNDO_SPLIT.json");
}

function undoSplit() {
  const undoPath = getUndoPath();
  if (!fs.existsSync(undoPath)) {
    console.error("[wHACKiest] No split backup found to undo.");
    process.exit(1);
  }
  const backup = JSON.parse(fs.readFileSync(undoPath, "utf8"));
  if (!backup.headBefore) {
    console.error("[wHACKiest] Invalid backup state.");
    process.exit(1);
  }
  execSync(`git reset --soft ${backup.headBefore}`, { stdio: "inherit" });
  fs.unlinkSync(undoPath);
  console.log(`\n[wHACKiest] Undo complete! Restored HEAD to ${backup.headBefore} with all staged changes intact.\n`);
}

async function runSplit() {
  const analysis = await analyzeStaged();
  if (analysis.empty) {
    console.log("[wHACKiest] Nothing staged to split.");
    process.exit(0);
  }

  const groups = Object.entries(analysis.splitGroups || {});
  if (groups.length < 2) {
    console.log(`[wHACKiest] Staged changes belong to a single category (${groups[0]?.[0] || analysis.prefix}) — no split needed.`);
    process.exit(0);
  }

  const headBefore = runGit("rev-parse HEAD");
  let stashRef = "";
  try {
    stashRef = runGit("stash create");
  } catch (_) {}

  fs.writeFileSync(
    getUndoPath(),
    JSON.stringify(
      {
        createdAt: new Date().toISOString(),
        headBefore,
        stashRef,
        groups: analysis.splitGroups
      },
      null,
      2
    ),
    "utf8"
  );

  console.log(`\n[wHACKiest] Safety backup saved (HEAD=${headBefore.slice(0, 7)}). Splitting into ${groups.length} atomic commits...`);

  // Unstage all, then stage + commit each category group cleanly
  execSync("git reset", { stdio: "pipe" });

  for (const [prefix, fileList] of groups) {
    const quoted = fileList.map((f) => `"${f.replace(/"/g, '\\"')}"`).join(" ");
    execSync(`git add -- ${quoted}`, { stdio: "pipe" });
    const names = fileList.map((f) => path.basename(f)).slice(0, 2).join(" and ");
    const msg = `${prefix}: update ${names}${fileList.length > 2 ? ` and ${fileList.length - 2} more` : ""}`;
    execSync(`git commit --no-verify -m "${msg.replace(/"/g, '\\"')}"`, { stdio: "inherit" });
  }

  console.log("\n[wHACKiest] Atomic split complete!");
  console.log("  To undo this split at any time, run: node scripts/split-commit.js --undo\n");
}

if (require.main === module) {
  if (process.argv.includes("--undo")) {
    undoSplit();
  } else {
    runSplit().catch((err) => {
      console.error("[wHACKiest] Split failed:", err.message);
      process.exit(1);
    });
  }
}

module.exports = { runSplit, undoSplit };
