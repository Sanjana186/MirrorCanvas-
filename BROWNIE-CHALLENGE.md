# wHACKiest — Brownie Challenge 1
**Intelligent Commit Classification (Git Hooks) & Personalized README Generation (GitHub Actions)**

This repo includes a zero-dependency, reusable implementation of both parts of **Brownie Challenge 1** that works on MirrorCanvas and can be dropped into any Git repository.

---

## Part 1: Intelligent Commit Classification (Git Hooks)

### Files
* [scripts/classify-commit.js](scripts/classify-commit.js) — Inspects `git diff --cached`, scores changes across all **9 wHACKiest prefixes** (`whack`, `unbreak`, `polish`, `brainwave`, `experiment`, `blueprint`, `scribble`, `tune`, `checkpoint`), detects ambiguous/multi-category commits, and optionally refines the description via Gemini Flash (falls back seamlessly to local heuristics if offline).
* [.githooks/pre-commit](.githooks/pre-commit) — Runs classification automatically on staged changes before every commit.
* [.githooks/prepare-commit-msg](.githooks/prepare-commit-msg) — Lets the developer **review, edit, change prefix (for ambiguous commits), approve, or cancel** the suggested `<prefix>: <description>` message interactively before committing.
* [.githooks/commit-msg](.githooks/commit-msg) — Enforces the `<prefix>: <description>` wHACKiest convention.
* [scripts/install-hooks.js](scripts/install-hooks.js) — 1-command installer (`git config core.hooksPath .githooks`).

### Setup & Live Demo
```bash
# 1. Install hooks (once per clone)
node scripts/install-hooks.js

# 2. Stage any change and run git commit
git add <file>
git commit
```
The hook will display the detected category breakdown, flag any ambiguous multi-category changes, and prompt:
```text
[A]pprove / [E]dit message / [C]hange prefix / [X]Cancel commit (default: A):
```

---

## Part 2: Personalized README Generator (GitHub Actions)

### Files
* [scripts/generate-readme.js](scripts/generate-readme.js) — Analyzes the repository file tree, `package.json` / `manifest.json`, `.whackiest-project.json` (problem statement), API endpoints, and recent commits; automatically detects the project category (**AI/ML**, **Fintech**, **Web Application**, or **Developer Tool**); adapts README sections accordingly; preserves custom blocks wrapped in `<!-- WHACKIEST:PRESERVE:START --> ... <!-- WHACKIEST:PRESERVE:END -->`; and synthesizes a personalized `README.md` via Gemini Flash (with a deterministic fallback when no API key is configured).
* [.github/workflows/whackiest-readme.yml](.github/workflows/whackiest-readme.yml) — Automatically runs on push when relevant code/config changes are pushed (with loop prevention via `[skip ci]` and `paths-ignore: README.md`), plus manual `workflow_dispatch` trigger.
* [.whackiest-project.json](.whackiest-project.json) — Optional hackathon problem statement & team metadata.

### Local Preview & GitHub Actions Setup
```bash
# Preview generated README without overwriting README.md
node scripts/generate-readme.js --preview

# Update README.md directly
node scripts/generate-readme.js --write
```
In GitHub: add `GEMINI_API_KEY` under **Settings → Secrets and variables → Actions** (optional — the Action still generates a tailored deterministic README even without the secret).
