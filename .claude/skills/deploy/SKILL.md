---
name: deploy
description: >-
  FixPanel's "ship it" pipeline: move work onto a branch, push to origin
  (mixpanel/fixpanel), open a PR, then scripts/ship.mjs waits for the required
  CI checks, squash-merges, waits for the GitHub Pages deploy, deletes the branch,
  and returns local main updated. Use this WHENEVER the user says "ship it", "/deploy", "ship this", "land
  it", or asks to get finished work merged and deployed in this repo — even if they
  don't spell out each step. Stops loudly if a required check or the deploy fails.
---

# Deploy (FixPanel)

This skill was `/ship` until 2026-11-28. Claude Code has a built-in `/ship`, and a built-in command shadows a project skill of the same name, so this flow never loaded. Do not rename it back.

Get reviewed work all the way to deployed `main`, then leave the local checkout
clean on the latest `main`. This is the closing ritual once the user is happy with
a change and wants it live at https://mixpanel.github.io/fixpanel/.

This skill is tuned to **this repo's shape**. The facts it relies on:

- Remote `origin` = `mixpanel/fixpanel`; default branch = `main`.
- `main` is governed by the `main-checks` and `main-review` rulesets (AGENTS.md,
  "CI & Branch Protection"): no direct pushes, squash only, branch must be up to
  date, required checks **`build`, `verify`, `test-app`, `guard`**, 0 required
  approvals, but a code-owner review for any CODEOWNERS path.
- CI is `.github/workflows/nextjs.yml` (`verify`, `build`, `test-app`, and
  **advisory** `test-oneoffs`) plus `guard.yml` (`guard`). On push to `main` the
  same workflow also runs the `deploy` job → GitHub Pages.
- **A docs-only merge starts no `nextjs.yml` run.** That is a success: nothing is live to check. The `paths` list
  on the push in `nextjs.yml` names the docs. It does not retry a deploy that failed before it: use
  `gh run rerun <run id> --failed` for that. `gh workflow run nextjs.yml` builds but does not deploy, because the
  `deploy` job runs only on a push.
- Most changes are a new/edited **oneoff** under `oneoffs/`, but the flow is the same
  for app changes.

Run it as a gated pipeline. Each step gates the next; if a required step fails,
**stop and report** — don't merge over a red required check or call it shipped when
the deploy failed.

## Preflight

- Confirm there's something to ship: `git status` and `git log --oneline origin/main..`. Clean and nothing ahead → say so and stop.
- `gh auth status` and `gh repo view --json viewerPermission` — confirm you can merge.

## Step 1 — work onto a branch

Never commit to `main` (it's protected and you'd be blocked anyway).

- Already on a feature branch with the work → use it.
- On `main`:
  ```bash
  git checkout -b <slug>      # uncommitted changes follow automatically
  ```
  If local-only commits were sitting on `main`, after branching reset local `main`
  back to the remote so the commits live only on the branch (verify first):
  ```bash
  git branch -f main origin/main
  ```
- Commit with clear messages, splitting into logical commits where natural. End each
  commit message plainly. Add no Claude attribution of any kind (no co-author trailer, no
  footer) to commits or PR bodies.

- Before the PR: remove finished tasks from `TODO.md`. AK made a decision, or you learned something git does not
  show: add it to `MEMORY.md` with the reason. If not, add nothing.
- Run `/verify`. Its build rewrites `oneoffs/index.html`: follow the note there, so that the tree is clean.

## Step 2 — push

```bash
git push -u origin HEAD
```

(Outside contributors working from a fork: push with the explicit refspec the fork
remote expects. You can push commits to a fork PR with maintainer access but
**cannot delete** the fork branch later — note that at Step 7.)

## Step 3 — open the PR

Reuse an existing PR for the branch if there is one; otherwise:

```bash
gh pr create --fill --base main
```

Write a real title/body when `--fill` is thin; follow any PR-body rules from your
instructions.

## Step 4 — follow the PR with ship

Back on main first, then run `scripts/ship.mjs` (needs Node and `gh`) in the
background (Bash tool `run_in_background`) and read only the final JSON line:

```bash
git checkout main
node scripts/ship.mjs watch <pr> --merge squash --checks build,verify,test-app,guard --after-merge nextjs.yml --sync .
```

**Docs-only PR** (every file in `gh pr diff <pr> --name-only` is on the docs list): use `--after-merge none`
instead. `nextjs.yml` would wait for a run that never starts, and time out. `auto` would wait for CodeQL, which also
runs on `main`. After the merge, `gh run list --workflow nextjs.yml --commit <merge_sha>` must print no run.

`--checks` gates on the required checks only, so advisory `test-oneoffs` (and
CodeQL) cannot block, and `--after-merge` waits for the Pages workflow only.
ship merges the commit CI verified, deletes the remote
branch, waits for the `deploy` run on the merge commit, then fast-forwards local
`main`.

| Result | What to do |
|---|---|
| `shipped` | `git branch -D <branch>`. Go to Finish. |
| `checks_failed` | **Stop.** Surface the failing job and its `log_tail`. Fixing it is new work, not shipping. |
| `deploy_failed` | **Stop and report**: the change is merged but **not live**, which the user must know. Give `log_tail`. |
| `blocked`, branch **behind main** | `gh pr update-branch <pr>`, then run `watch` again. |
| `blocked`, code-owner review | The PR touches a CODEOWNERS path: tell the user it waits for an owner's review. |
| `branch_deleted: false` on a **fork** branch | Expected: you can't delete a fork branch you don't own. Say so; the fork owner can. |
| `timeout` / `rate_limited` | Report the `stage` (or `reset`) and the PR URL. |

## Finish

Tight summary: PR number + link, required checks passed, deploy succeeded (or "no deploy, docs only") with the
live URL (and the specific path for a new oneoff, e.g. https://mixpanel.github.io/fixpanel/<name>/),
local back on `main` at latest. Call out anything left undone (e.g. an undeletable
fork branch, an advisory `test-oneoffs` failure from `gh pr checks <pr>`).

Move a finished plan to `plans/completed/` (local only, not in git).

## Stop conditions

- Required CI check failed → stop, report it.
- Deploy failed → stop, report (merged but not live).
- Nothing to ship → say so, do nothing.
- No merge permission, or the change clearly isn't reviewed yet → confirm before merging.
