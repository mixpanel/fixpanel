# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

FixPanel is a modern React + Next.js + Tailwind multi-vertical demo platform that showcases Mixpanel's JavaScript SDK capabilities across different industries. The project demonstrates:

- **Auto-capture**: Automatic tracking of clicks, page views, and form interactions
- **Feature flagging**: Real-time content variants using Mixpanel experiments
- **Session replay**: User session recording and playback
- **Custom event tracking**: Manual events, profile updates, and A/B testing
- **Console debugging**: Browser console prompts to guide users through Mixpanel features

### Available Demo Verticals

The platform includes multiple industry-specific microsites:

#### Fully Implemented Verticals
- **Financial Services - iBank** (`/financial/*`) - Banking, investments, and personal finance demo with complete user flows
- **Healthcare & Wellness - ourHeart** (`/wellness/*`) - Medical consultation and symptom tracking demo with chat, voting, and case submission features

#### Scaffolded Verticals (Basic UI, minimal functionality)
- **Ecommerce - weBuy** (`/checkout/*`) - Product discovery, cart optimization, and checkout analytics
- **Media & Streaming - meTube** (`/streaming/*`) - Content engagement and subscription optimization
- **SaaS B2B - youAdmin** (`/admin/*`) - Feature adoption and user journey optimization
- **Subscription B2C - theyRead** (`/lifestyle/*`) - Consumer engagement and retention

## Slack sessions (Claude Tag)

This repo is public. Never write a customer name, an internal number, a non-demo token, or anything from another Mixpanel repo here.

- One-offs go in `oneoffs/<name>/` per `prompts/make-one-off-site.md`.
- After the merge, post the URL `https://mixpanel.github.io/fixpanel/<name>/` and say where the data lands: project 3858723 (https://mixpanel.com/project/3858723) by default, or the project for the public token the requester gave you.
- A name that matches an `app/` route or an existing one-off overwrites it. Pick another name.
- Anyone with write access merges. `lib/`, `app/layout.tsx`, `app/page.tsx`, and the Header/Footer touch every page and need AK.
- The `guard` check and CODEOWNERS enforce this. Do not work around them.

## Development Commands

### Core Commands
- `npm run dev` - Start development server (http://localhost:3000)
- `npm run build` - Build for production (includes copying oneoffs folder to output)
- `npm start` - Start production server
- `npm run lint` - Run oxlint (type-aware lint plus TypeScript type check, config in `oxlint.config.mts`)
- `npm run typecheck` - Run TypeScript type checking

### Testing & Serving Commands
- `npm run oneoffs` - Serve oneoffs directory standalone
- `npm run prune` - Clean the output directory
- `npm run test` - Run all Playwright browser tests
- `npm run test:smoke` - Run smoke tests only
- `npm run test:repo` - Check the docs-only deploy filter and the `MEMORY.md` cap (Node 22 or later)

### Build Process
The build command (`npm run build`) uses Next.js static export and includes a post-build step (`postbuild` script) that automatically copies all oneoff microsites from `./oneoffs/` to `./out/` for deployment alongside the main app. The script excludes build artifacts like `node_modules/`, `package.json`, and `package-lock.json`. `copy-oneoffs.js` also copies `./deliverables/` (including subdirectories, e.g. `deliverables/gartner/` and its images) to `out/`. Pages serves the uploaded artifact directly (no Jekyll), so subfolders/images/fonts ship as-is.

## Linting and types
- Run `npm run lint` and `npm run typecheck` before you call work done. Both must pass.
- `npm run lint` is oxlint with type-aware rules and the TypeScript 7 type check (`oxlint.config.mts`). A Claude Code hook (`.claude/hooks/oxlint-on-edit.sh`) lints each JS/TS file after an edit.
- Fix the cause of an error. Do not add disable comments, `any`, `@ts-ignore`, or casts to get past it.
- Mixpanel types live in `globals.d.ts`. Extend them there when you use a new SDK method.
- Rules that are off have their reason next to them in `oxlint.config.mts`. Do not change a rule without writing the reason there.

## Deliverables (large self-contained HTML decks)

`./deliverables/*.html` are big, standalone client decks (often **300KB–500KB**) with brand fonts embedded as base64 `data:` URIs. Treat them carefully:

- **Don't read/echo the whole file** — the base64 blobs will blow up context. Inspect with targeted greps and truncate base64, e.g. `grep -oE "@font-face[^}]*\}" f.html | sed -E 's/(base64,)[A-Za-z0-9+/=]+/\1.../g'`, or just count (`grep -o "local(" f | wc -l`). Note `@font-face` may be multi-line (use `node`/`grep -z` if so).
- **Fonts must be embedded + fallback-safe.** Garnett and Apercu Mono Pro are **proprietary Mixpanel brand fonts — not on any public CDN**, so inline woff2 `data:` URIs are the delivery mechanism. Each `@font-face` should be `src: url('data:font/woff2;base64,…') format('woff2')` **only**.
  - **No `local()`** in `src`: a viewer's broken/mismatched locally-installed font silently overrides the embed and renders garbled glyphs — with **no console error** (this caused a real "broken fonts" report). `local()` also gives nothing here since the font is already inline.
  - **No external refs** like `url('./assets/fonts/…woff2')` — those files aren't in the repo and 404.
  - Keep generic fallbacks in the family stacks/vars: `'Garnett',…,Arial,sans-serif` and `'Apercu Mono Pro',…,monospace`.
- **Porting embedded fonts between decks:** the `data:` URI contains `;base64`, so a naive non-greedy regex stopping at the first `;` truncates it. Capture the full token (`url\('[^']*'\)\s*format\([^)]*\)`); the single-quoted data URI has no `'` inside, so `[^']*` is safe.
- **Verify rendering** before shipping: serve `./deliverables` and load in a browser (use a non-blocked port — Chromium rejects 5060/6000); check `document.fonts` shows each face `loaded` and a heading's computed `font-family` resolves to the brand font, not Times.

## Code Architecture

### Key Architecture Patterns

**Client-Side Only App**: This is a Next.js app configured for static export (`output: "export"`) with all components marked as `"use client"`. Server-side rendering is minimal - only the root layout runs on server. The app is configured for GitHub Pages deployment with appropriate basePath and assetPrefix settings.

**Mixpanel Integration**:
- The library loads from the **snippet**, not the bundled `mixpanel-browser` npm module. `lib/mixpanel-snippet.ts` holds the official loader plus `MIXPANEL_CUSTOM_LIB_URL`, and `app/layout.tsx` injects it with `next/script` `strategy="beforeInteractive"`. Only the snippet honors a custom lib URL, which is how we pin the visual-experiments build. `mixpanel-browser` stays in `package.json` for its TypeScript types.
- `lib/analytics.ts` exports `mixpanel` as a **Proxy over `window.mixpanel`**, so every call reaches the snippet-loaded instance. Do not re-add a module import.
- Init happens in `app/ClientLayout.tsx` via `initMixpanelOnce()` from `lib/analytics.ts`. The landing page (`/`) deliberately never initializes.
- **Never test `window.mixpanel` to detect readiness or init state** — the snippet defines that global on every page before our code runs. Use `isMixpanelInitialized()` for init state, `waitForMixpanel()` to init-and-wait, and `whenMixpanelLoaded()` to wait passively (read-only observers like the Header/Footer device-ID badge, which also render on the untracked landing page). Both waiters resolve from `init()`'s own `loaded` callback; nothing polls.
- The snippet stub queues plain tracking calls but has **no `flags` namespace**. The analytics Proxy substitutes a deferred `flags` that forwards once the library loads, so `mixpanel.flags.get_variant_value(...)` is safe to call immediately.
- Mixpanel is configured with comprehensive auto-capture settings:
  - Page views, clicks, form inputs, scrolling, and form submissions
  - Session recording enabled at 100% capture rate
  - Feature flags and experiments support
- Console logging is patched to show Mixpanel events for demo purposes
- Global `window.mixpanel` and `window.RESET()` function exposed for debugging
- Dynamic user identification via URL parameters (`?user=`)

**Feature Flag Architecture**: `app/financial/FlagsModal.tsx` demonstrates feature flagging:
- Fetches the `exp_customerStory` variant via `mixpanel.flags.get_variant_value()`
- Displays different modal content based on flag value
- Supports 4 variants: "sarah story (A)", "marco portfolio (B)", "priya debt (C)", "no story (D)"

### Directory Structure
- `app/` - Next.js app router with microsite structure: one folder per vertical (routes under Available Demo Verticals), plus:
  - `page.tsx` - Main landing page with vertical selection
  - `wellness/chat/` - Medical consultation chat interface
  - `wellness/vote/` - Symptom voting feature
  - `wellness/submit/` - Case submission flow
- `components/` - Reusable React components, including shadcn/ui components
- `lib/` - Utility functions, primarily Mixpanel setup and class merging utilities
- `public/` - Static assets
- `oneoffs/` - Standalone one-off demo microsites, one folder each (copied to build output during postbuild). `ls oneoffs/` lists them; the listing at `oneoffs/index.html` is auto-generated at build.
  - `metube/` - MeTube YouTube-like demo (Note: separate from the meTube streaming vertical)
  - `mixstake/` - iGaming casino & sportsbook demo (`index.html` = demo site, `admin.html` = browser-SDK event generator + demo-URL builder)
- `scripts/` - Build and automation scripts:
  - `copy-oneoffs.js` - Postbuild script that copies oneoffs to output
  - `generate-oneoffs-index.js` - Generates `oneoffs/index.html` by scanning subdirectories (run during postbuild)
- `out/` - Production build output directory (includes Next.js build + oneoffs)

### Component Patterns
- Uses shadcn/ui component library with Radix UI primitives
- Tailwind CSS for styling with custom color palette
- Framer Motion for animations
- Lucide React for icons
- Components follow the pattern of importing from `@/components/ui/`
- TypeScript with strict configuration and path aliasing

### Styling System
- Custom Tailwind configuration with brand colors:
  - Primary purple: `#7856FF`
  - Green: `#07B096` and `#1C782D`
  - Red: `#CC332B`
  - Orange: `#DA6B16`
- Uses CSS custom properties for theme system
- Tailwind CSS Animate for animation utilities
- Prettier configured with 120 character line width

### Environment Configuration
- Uses environment variable `REACT_APP_MIXPANEL_TOKEN` (defaults to demo project token)
- Mixpanel proxy configured: `https://express-proxy-lmozz6xkha-uc.a.run.app`
- URL parameters can include `?user=` for identification
- Production deployment configured for GitHub Pages with proper paths

## Demo-Specific Features

### Multiple Demo Modes

**Core FixPanel Microsites** (Next.js-based): the landing page (`/`, industry vertical selection with animated cards) and the six verticals under Available Demo Verticals.

**Oneoff Microsites** (standalone HTML/CSS/JS demos in `./oneoffs/`, listed under Directory Structure): these oneoff microsites are automatically copied to the build output during the postbuild step and deployed alongside the main app.

**Oneoff convention** (follow this when adding one):
- Self-contained, **client-side only** — vanilla HTML/CSS/JS, no build step, no server. Entry point is `index.html`; extra pages (e.g. `admin.html`) are allowed.
- Initialize Mixpanel with the demo token `b61fc4c7c12e4f8dc435d08ee2695d62` (project 3858723, per `prompts/make-one-off-site.md`) unless the requester gives a public token, and the shared proxy `api_host: 'https://express-proxy-lmozz6xkha-uc.a.run.app'` (matches all other oneoffs). Do **not** set `remote_settings_mode` — the proxy has no `/settings/` route and it will 404 in the console.
- No registration needed: `generate-oneoffs-index.js` auto-lists it and `copy-oneoffs.js` copies it to `out/` at build. Optionally add a link in `app/page.tsx` (the "Additional standalone demos" row).

### Shared Infrastructure
- **Header Component**: Context-aware navigation that adapts to each microsite
- **Reset Functionality**: Global user reset available on all pages via `window.RESET()`
- **Mixpanel Integration**: Consistent tracking across all verticals
- **Styling System**: Shared Tailwind theme with vertical-specific color palettes
- **Static Export**: Configured for GitHub Pages deployment with Next.js static export

### Mixpanel Demo Configuration

**Project Architecture**:
- All microsites send data to the same Mixpanel project (ID: `3276012`)
- Each vertical has its own dedicated data view for filtering and analysis
- Vertical-specific Mixpanel data views:
  - **weBuy** (Ecommerce): [View 4354009](https://mixpanel.com/report/3276012/view/4354009)
  - **iBank** (Financial): [View 4354010](https://mixpanel.com/report/3276012/view/4354010)
  - **meTube** (Media): [View 4354011](https://mixpanel.com/report/3276012/view/4354011)
  - **youAdmin** (SaaS): [View 4354012](https://mixpanel.com/report/3276012/view/4354012)
  - **ourHeart** (Healthcare): [View 4354013](https://mixpanel.com/report/3276012/view/4354013)
  - **theyRead** (Social): [View 4354015](https://mixpanel.com/report/3276012/view/4354015)

**Technical Configuration**:
- Pre-configured with demo project token: `7c02ad22ae575ab4e15cdd052cd730fb`
- Header and Footer Mixpanel links automatically route to the appropriate vertical-specific view
- Session recording enabled with 100% capture rate
- Comprehensive auto-capture configured:
  - Page views (with scroll tracking)
  - Click events on all elements
  - Form inputs and changes
  - Form submissions
  - Scroll depth tracking
- Debug mode with console logging for all Mixpanel calls
- Feature flag experiment `exp_customerStory` controls homepage modal
- Custom session management with reset functionality

### Live Demo URLs
- Production site: https://mixpanel.github.io/fixpanel/
- GitHub repository: https://github.com/mixpanel/fixpanel
- Mixpanel project: https://mixpanel.com/project/3276012/view/3782804/app/events
- Internal docs: https://www.notion.so/mxpnl/Fixpanel-1ece0ba9256280b9b10ad1ad09b80bca

**Vertical-Specific Mixpanel Views**: listed under Mixpanel Demo Configuration.

## TypeScript Configuration
- Uses strict TypeScript configuration
- Path aliasing: `@/*` maps to project root
- Includes type definitions for Mixpanel browser SDK
- `window.mixpanel` is typed as `AppMixpanel` in `globals.d.ts` (SDK types, with flag values and properties as JSON). No `@ts-ignore` remains.

## Testing Infrastructure
- Playwright for browser testing. Two project tiers in `playwright.config.ts`:
  - **`chromium`** (core app) — runs against `npm run dev` on `:3000`. Strict tests in `tests/e2e/` (e.g. `smoke.spec.ts`) asserting Mixpanel tracking behavior.
  - **`oneoffs`** (advisory) — runs `tests/e2e/oneoffs.spec.ts` against a static server (`npx serve ./oneoffs -l 5050`). Permissive: auto-discovers every `oneoffs/*/**.html` and only asserts the page loads with no uncaught JS errors (analytics/network noise ignored). New oneoffs are covered automatically.
- Commands: `npm run test:app` (core, required gate) · `npm run test:oneoffs` (advisory) · `npm run test:smoke` · `npm run typecheck` · `npm run lint`.
- `node scripts/ship.mjs watch <pr> --merge` follows a PR through checks, merge and the Pages deploy and prints one JSON line; `/deploy` runs it.

## CI & Branch Protection
- CI: `.github/workflows/nextjs.yml` runs on every PR, and on every push to `main` that is not docs-only: jobs `verify` (lint, then `test:repo`), `build` (Next.js build + `typecheck` — typecheck runs here because it needs the build-generated `next-env.d.ts` for asset module types), `test-app` (`test:smoke`), and `test-oneoffs`. `deploy` runs only on push to `main`. `.github/workflows/guard.yml` runs `guard` on every PR (`.github/scripts/guard.sh`, taken from the base branch).
- **A docs-only merge does not deploy.** The `paths` list on the push in `nextjs.yml` leaves out root `*.md`, `docs/`, `plans/`, `memory-archive/`, `.claude/`, `.agents/` and `.ak-repo-setup.json`. The build reads none of them. `oneoffs/*/README.md` is published, so it deploys. `tests/deploy-paths.test.mjs` guards the list. Never put a path filter on `pull_request`.
- `main` is governed by two repository rulesets, not classic branch protection. Read them with `gh api repos/mixpanel/fixpanel/rulesets`.
- **`main-checks`**: no direct push, no force push, no deletion. All work lands via a PR, squash merge only, linear history. Required status checks (block merge, branch must be up to date): **`build`, `verify`, `test-app`, `guard`**. `test-oneoffs` is **advisory** (runs but does not block) — intentionally permissive so a contributor's own oneoff can't block their merge. 0 required approvals.
- **`main-review`**: code-owner review is required. `.github/CODEOWNERS` lists the owned paths (shared tracking, build, nav, `.github/`, `.claude/`, `prompts/`, `scripts/`, every `AGENTS.md` and `CLAUDE.md`). A PR that touches none of them can be squash-merged by anyone with write access on green checks.
- When you rename a CI job or add a required check, update the `main-checks` ruleset's required checks to match.

## Dependencies Overview
Versions live in `package.json`.
- **Core**: Next.js, React, TypeScript
- **UI**: Radix UI components, shadcn/ui, Tailwind CSS
- **Analytics**: Mixpanel Browser SDK
- **Animation**: Framer Motion
- **Icons**: Lucide React
- **Testing**: Playwright
- **Utilities**: clsx, tailwind-merge, class-variance-authority

<!-- ak-repo-setup:plans v5 -->
## Plans

Specs and plans for work on this repo go in `plans/`, not in root files or an ad-hoc `docs/` folder. Research and raw material go in
`research/`. One file (`<yyyy-mm-dd>-<desc>.md`) or one folder per effort. Move it whole when its state changes.

- `plans/active/`: work in progress. Parked work stays here, with `Parked <yyyy-mm-dd>: waits for <what>` at the top.
- `plans/completed/`: shipped. First move each open item to `TODO.md`: nobody reads a completed plan for work.
- `plans/abandoned/`: stopped. Add one line at the top: the date and why.
- The folder is the state. The top of a plan says only what comes next. Correct it in the commit that does the work: a
  stale "not started" makes a later session build it again.
- Code names a plan by its name (`2026-01-02-x.md` section 3), never by its path: comments and test titles too. The path changes when
  the plan moves, and that edit to a source file deploys the service.
- `plans/` is local only (gitignored).
<!-- /ak-repo-setup:plans -->

<!-- ak-repo-setup:research v5 -->
## Research

`research/` at the repo root is local only: git ignores it, always. Make the folder when you need it.

- **Put here:** anything sensitive (customer data, quotes, revenue, Slack or call text), raw files and exports, research notes, and scratch work.
- **Keep out of git:** never `git add -f` a file from it, and never copy sensitive text from it into a commit, a PR, `MEMORY.md` or `TODO.md`.
- Research that leads to work on this repo: write the plan in `plans/`, with no sensitive text.
  Nothing tracked may depend on a file in `research/`: another clone does not have it.
<!-- /ak-repo-setup:research -->

<!-- ak-repo-setup:todo v5 -->
## TODO

[TODO.md](TODO.md) holds small tasks for later: each fits in one session and needs no plan. Newest first, one
`## <task> (<priority>; noted <yyyy-mm-dd>)` section each. Remove a task when it ships. A task that needs a spec
becomes a plan in `plans/active/`.
<!-- /ak-repo-setup:todo -->

<!-- ak-repo-setup:memory v5 -->
## Memory

[MEMORY.md](MEMORY.md) says why this repo is the way it is. Git says what changed. Never write the same thing in both.
For what shipped and when, read `git log`, merged PRs and releases, not `MEMORY.md`.

- **Add** a decision and its reason (who made it, what was rejected), or something learned that the code does not show (a
  measured fact, an outside limit, a dead end). Never secrets or customer data.
- **Never add** what shipped, a release, files changed, versions, PR lists or test counts. Most commits and releases need no entry.
- **Read it** before you change behavior a past decision set. Never `@`-import it.
- **A reversed decision**: add a new entry that says what it replaces. Move the old one to the archive.
- **It archives itself** at 5,000 words: move whole entries word for word, oldest first, into
  `memory-archive/YYYY-MM.md`, and never edit them there. Look there for early choices. Run `node scripts/check-memory-cap.mjs`
  before each commit.
<!-- /ak-repo-setup:memory -->

<!-- ak-repo-setup:guardrails v5 -->
## Guardrails

- No AI attribution in any commit, tag, PR, issue or release: no Co-Authored-By trailer for an AI tool, no
  "Generated with" footer. `.claude/hooks/block-ai-attribution.sh` blocks it, and `.claude/settings.json` turns
  Claude Code's attribution off.
- oxlint lints each JS or TS file an agent writes (`.claude/hooks/oxlint-on-edit.sh`). Fix what it reports.
  Repo rules and overrides go in `oxlint.config.mts`; ak-repo-setup never rewrites that file.
- The hook files in `.claude/hooks/` come from ak-repo-setup. Do not edit them here. Change them in ak-repo-setup,
  then run its apply in this repo.
<!-- /ak-repo-setup:guardrails -->
