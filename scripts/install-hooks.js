#!/usr/bin/env node
/**
 * Installs the wHACKiest Git hooks (.githooks/) cleanly in any Git repository.
 * Usage: node scripts/install-hooks.js
 */

const fs = require("fs");
const path = require("path");
const { execSync } = require("child_process");

const repoRoot = execSync("git rev-parse --show-toplevel", { encoding: "utf8" }).trim();
const hooksDir = path.join(repoRoot, ".githooks");

if (!fs.existsSync(hooksDir)) {
  console.error("Error: .githooks directory not found at", hooksDir);
  process.exit(1);
}

execSync("git config core.hooksPath .githooks", { stdio: "inherit" });

for (const hookName of ["pre-commit", "prepare-commit-msg", "commit-msg"]) {
  const hookPath = path.join(hooksDir, hookName);
  if (fs.existsSync(hookPath)) {
    try {
      fs.chmodSync(hookPath, 0o755);
    } catch (_) {}
  }
}

console.log("\n[wHACKiest] Git hooks installed successfully!");
console.log("  core.hooksPath -> .githooks");
console.log("  Active hooks: pre-commit, prepare-commit-msg, commit-msg");
console.log("\nTry it now: stage any file (`git add ...`) and run `git commit`!\n");
