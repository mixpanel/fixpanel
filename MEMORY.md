# MEMORY

Why this repo is the way it is. Git has what changed; never repeat it here. Newest first in each section. The rules
are in the Memory section of `AGENTS.md`.

Entry shape: `- <yyyy-mm-dd>: <what was decided or learned>. Why: <the reason>. Rejected: <what, and why not>.`

## Decisions

- 2026-12-27: A merge that changes only docs, plans, memory or agent files does not deploy the site (AK). Why: those files
  change often, and the site reads none of them. Rejected: skipping all Markdown, because `oneoffs/*/README.md` is
  published.
- 2026-12-27: `plans/` stays out of git, and `MEMORY.md` and `TODO.md` are in git (AK). Why: this repo is public. AK wants
  plans private and memory public.

## Learned
