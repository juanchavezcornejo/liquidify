§16 
## Multi-developer workflow.
This library is designed to be operated by a small distributed team — author, two or three contributors, occasional outside PRs — using Claude Code as a force multiplier. The discipline below is what makes that scale work without the codebase splintering into per-developer dialects. Two principles: _shared CLAUDE.md is the contract, local CLAUDE.md is forbidden_ , and _the tool versions are pinned, not suggested_. Bible · Vol I · Ch IX · Multi-dev
### The onboarding ritual 
New contributor, day one. The order matters — do not skip steps. The ritual is designed to surface configuration problems early and to imprint the bible's structure before the first PR. 
  1. Clone. Run `./scripts/bootstrap.sh` (this calls `mise install`, `pnpm install --frozen-lockfile`, builds tokens, starts Storybook for a smoke check).
  2. Read _this document_ end-to-end. Yes, all of it. The ritual takes ~ 90 minutes; it is the cheapest way to internalise the contract.
  3. Read the root `CLAUDE.md`. If anything in it surprises you, that is almost certainly a bug in the documentation — file an issue.
  4. Read three randomly selected files from `tests/regression/`. These are the institutional memory; they show you what shapes of failure this codebase actually has.
  5. Read the last five accepted ADRs. Each records why a non-obvious decision was made; the why-history is the highest-density education available — understanding the constraints behind a decision is what keeps a new contributor from re-litigating it.
  6. Pair with an existing contributor on a single component end-to-end through the §10 pipeline. The pair, not the new person, types. Watching is the lesson.
  7. Take an unowned ticket from the next sprint. First PR goes through full review with two reviewers (normal future PRs are one-reviewer).

### Tool pinning 
| Tool | Pin location | Strategy | Why pinned |
| --- | --- | --- | --- |
| Node.js | .tool-versions + package.json engines | Exact version | Visual snapshots are renderer-sensitive. A patch bump in v8 changes a sub-pixel and reds the suite. Bump intentionally; don't drift in. |
| pnpm | packageManager in package.json + Corepack | Exact version + sha | Lockfile schema migrations between pnpm major versions are noisy. Lock the tool that locks the deps. |
| Claude Code CLI | CLAUDE_CODE_VERSION in .tool-versions | Exact version | CLI behaviour, hook semantics, and prompt-cache shape change between minor versions. Pin so that "it worked on my machine" cannot mean "you are on a different CLI." |
| Playwright + browsers | pnpm-lock.yaml + playwright install in CI | Exact version + browser channel | Browser updates change rendering. Snapshot floor moves only when we intentionally rev the browser pin. |
| Style Dictionary | pnpm-lock.yaml | Exact version | Token build is the input to every snapshot. A behavioural change in the token build invalidates every visual baseline. |
| Anthropic models | .claude/agents/*.md · model field | Major.minor pinning | The bible's "model not stable contract" risk (R31). We pin to the 4-7 / 4-6 / 4-5 stems so that point releases pick up bug fixes; major model rotations require an ADR and a re-run of the visual snapshot suite. |

### Worktrees, not branches 
For parallel work — and especially for parallel Claude Code sessions — the recommended layout is `git worktree`, not branch-switching in the same directory. Each worktree gets its own `.claude/cache/`, its own `node_modules` via pnpm's content-addressable store, and its own session budget. The bible recommends this in Ch IX; we adopt it. 
    
    git worktree add ../liquidify-switch feat/switch-component
    cd ../liquidify-switch
    pnpm install --frozen-lockfile
    claude  
> **Rule** — Never Commit a CLAUDE.local.md or any per-developer agent override to the repo. The team's CLAUDE.md is shared. If you need a local quirk— a per-machine path, a personal alias, an experiment— put it in ~/.claude/CLAUDE.md (user-scope, machine-local, never committed) or in a worktree-local override that is gitignored. The reason: agents trained on a personal CLAUDE.md drift from the team's contract. The first sign is a PR where the agent did the right thing for one developer but the wrong thing in CI. Rationale: a CLAUDE.md fork is a spec fork. Spec forks are the most expensive class of bug because they don't show up as a test failure— they show up as a long argument in code review about what the right behaviour is. The bible warns about this in Vol I Ch IX.
### API key hygiene 
On a developer machine that has a Claude Max subscription _and_ an `ANTHROPIC_API_KEY` exported in the shell, the key wins. Claude Code silently switches to API-billed and the developer pays per-token from a key that might belong to a different project. War story #4 in Ch XVII puts the cost at $1800 in a single weekend. 
  1. The team-level `scripts/bootstrap.sh` warns if `ANTHROPIC_API_KEY` is set in the shell on a Max-subscriber machine.
  2. Personal keys live in a `direnv` `.envrc` scoped to the project that owns them, never exported globally.
  3. The `SessionStart` banner prints the auth method ("subscription / API-key / Vertex / Bedrock") — visible at every session start, no surprises.
  4. Keys never appear in CLAUDE.md, in committed configs, or in screenshots in PRs. The hook on `Edit` warns if a string matching the API-key prefix shape appears in any tracked file.

### PR etiquette 
  * One component per PR. Cross-cutting changes (token system, glass engine) are their own PRs and must be merged before any consuming-component PR.
  * PR description is the §10 step-9 contract: spec link, ADR pointers, cost report, mutation-probe evidence, visual diff snapshot, adversarial-review summary.
  * One reviewer is sufficient (two for first-PRs and for glass-engine changes).
  * Reviewer's job is not to read every line — that is the cross-model adversarial review's job. The human reviewer's job is to ask: "is the spec right? does the adversarial review's findings list look complete? are the ADR pointers honest?"
  * PRs older than seven days are closed without merge and re-opened only with an updated cost report. Stale PRs are silent rebase-bombs.
