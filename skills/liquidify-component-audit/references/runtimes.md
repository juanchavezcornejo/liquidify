# Runtime adapters

The same catalog, evidence schema and Python helpers run in Codex and Claude. Resolve the skill directory from the loaded SKILL.md rather than assuming a home-directory layout. Core instructions use shell/file/browser capabilities, not runtime-specific tool names.

Codex: use available shell/filesystem tools; use Playwright CLI in the disposable copy for automated browser evidence. CLI evaluation uses noninteractive `codex exec --json`, a fresh working directory and an ephemeral session where supported. Inspect the installed CLI's help before selecting flags. Retain the JSONL trace, actual model/configuration and usage events. Do not infer that a blocked command ran. Official references: https://developers.openai.com/codex/noninteractive and https://developers.openai.com/blog/eval-skills.

Claude Code: read the same SKILL.md and refs via its installed skill link, execute helpers with Bash, and use the same isolated Playwright configuration. For evaluation use fresh `claude -p` sessions, JSON output and explicit tool permissions. Never use a resumed conversation as a fresh repetition. Record the actual model/version and usage from the response. Do not bypass permissions to make an eval pass.

If a runtime cannot execute a tool, record untested evidence and a reproducible handoff command. Do not substitute an agent's prose for a browser/test receipt. Read-only/document-only hosts can produce an explicitly limited audit; they cannot claim the full dynamic audit completed. Optional screen-reader/computer integrations are used only if actually available.

The CLI evaluation driver builds explicit command arrays in `scripts/run_evals.py`; inspect local CLI help and update that adapter deliberately if installed-version flags change. Configuration must stay identical within a runtime comparison. Cross-runtime model results are reported separately, not pooled as model parity.
