---
name: verify
description: |
  Run fixpanel's fixed checks before a commit, PR or deploy: lint, repo checks, build, types, app smoke tests and
  one-off load tests. Use when AK says "verify", "run checks", "check everything", before /deploy or /wrap, or after a
  change. Reports each check pass or fail.
---

# verify

Run every check. On a failure, fix the cause, then run the checks again. Steps 1 and 2 do not depend on the others, so
they can run at the same time as step 3. Use Node 22.18 or later: oxlint needs it.

## 1. Lint

```bash
npm run lint
```

Zero errors. oxlint also type-checks.

## 2. Repo checks

```bash
npm run test:repo
```

- `tests/deploy-paths.test.mjs` fails when a docs-only push would deploy, or when a published file would not.
- `scripts/check-memory-cap.mjs` fails when `MEMORY.md` is over its cap. No output is a pass.

## 3. Build, then types

```bash
npm run build && npm run typecheck
```

In this order: the build writes `next-env.d.ts`, which the typecheck needs. The build also rewrites
the tracked `oneoffs/index.html`. If you had no edits of your own in it, restore it: `git checkout -- oneoffs/index.html`.
CI makes it again for the site. Do not run the build and the dev server at the same time: both write `.next/`.

## 4. Browser tests

Run these after the build ends. Playwright starts its own servers on ports 3000 and 5050. It reuses a server that is
already there, so make sure that a server on those ports is from this checkout.

```bash
PLAYWRIGHT_HTML_OPEN=never npm run test:smoke -- --global-timeout=600000
PLAYWRIGHT_HTML_OPEN=never npm run test:oneoffs -- --global-timeout=600000
```

- Keep `PLAYWRIGHT_HTML_OPEN=never`. Without it, a failed run serves its report on port 9323 and never exits.

- `test:smoke` must pass. CI requires it.
- `test:oneoffs` is advisory: a failure does not block a merge. Report it. Fix it when your change touched that one-off.
- The pages send events to the demo Mixpanel projects. No credential is needed.
- "Executable doesn't exist": run `npx playwright install chromium`.

## Rules

- Never add a disable comment, `any`, `@ts-ignore` or a skipped test to make a check pass. Fix the cause.
- `node_modules` errors (`Cannot find module`, `command not found`): run `npm ci`, then run the checks again.
- Report each check with its result: pass, or fail with the first error lines.
