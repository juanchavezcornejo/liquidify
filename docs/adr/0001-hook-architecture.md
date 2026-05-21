# ADR-0001 — Hook architecture: agent-agnostic, Python, git-hook-first

- **Status:** Accepted
- **Date:** 2026-05-20
- **Supersedes:** — (establishes the enforcement model for §15)

## Context

The bible's §15 specified enforcement via Claude Code-specific hook events
(`PreToolUse`, `PostToolUse`, `Stop`, `PostCompact`, `SessionStart`). This binds
enforcement to one agent. In practice, work in this repo will be done from
Claude Code, Codex, and OpenCode — sometimes in the same week. Agent-specific
hooks mean a rule enforced under Claude Code is invisible under OpenCode.

Determinism is the property we want: the same check produces the same result
regardless of who or what invoked the edit. Git hooks fire on every commit
and push, from every source, including CI when it lands.

## Decision

Enforcement lives in **`.githooks/`** (native git hooks) and
**`scripts/checks/`** (Python checkers). Three git hook stages are wired:

| Stage | Budget | Scope |
|---|---|---|
| `pre-commit` | < 5s | Cheap checks on changed files only — lint, format, TSDoc, LOC, SVG, tokens, spec validate, secrets |
| `commit-msg` | < 1s | Format check — conventional commits + `LQ-\d{3}` reference enforcement |
| `pre-push` | < 90s | Heavy checks — typecheck, unit tests, coverage floors, visual regression on changed components |

A single orchestrator — `scripts/check.py` — dispatches to individual
checkers based on the `--stage` flag. Each checker is a Python class with one
responsibility. The same orchestrator runs from git, from CI when it arrives,
and from any agent that wants to verify before claiming done.

Agent-specific hook files (`.claude/hooks/`, `.codex/`, `.opencode/`) are
**permitted but never required**, and never substitute for the git-hook stack.
Their role is documented in `AGENT_HOOKS.md` at the repo root.

## Consequences

- §15 points here for the canonical statement of the hook architecture; this
  ADR governs that section.
- Hook scripts are POSIX-safe shims; all logic is Python 3.11+.
- No bash-isms, no Node-script grab-bag. The one exception is a tiny Node
  wrapper for TSDoc parsing (`scripts/checks/_tsdoc_parse.ts`) invoked via
  `pnpm exec tsx` from the Python TSDoc checker — justified because
  `@microsoft/tsdoc` is the canonical parser and has no Python equivalent.
- Same code runs everywhere: `pnpm run check` invokes the same orchestrator
  as the git hooks.
- Agent operators can layer additional agent-specific hooks on top, as long
  as they're a superset of the git-hook checks, never a substitute.

## Rejected alternatives

- **Claude Code-only hooks (bible §15 original).** Rejected because non-Claude
  agents bypass them entirely.
- **Husky / lint-staged.** Adds a Node toolchain to git hooks, which slows
  pre-commit and re-introduces npm-vs-pnpm friction.
- **CI-only enforcement.** Defers feedback to push-time. Pre-commit catches
  most issues with far faster turnaround.
