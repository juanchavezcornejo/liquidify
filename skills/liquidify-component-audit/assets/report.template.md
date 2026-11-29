# Report initialization recipe

Create schema 3 JSON with `scripts/audit.py init COMPONENT --profile PROFILE --environment ENVIRONMENT --output /external/audit/report.json`. Repeat environments as needed. Review immutable profile minima; bind actual evidence and applicable project rules. Keep `releasePolicy: deferred`; do not fetch or verify LQ-901.

Validate with `scripts/audit.py validate /external/audit/report.json`.
Render HTML with `scripts/audit.py render /external/audit/report.json --output /external/audit/report.html`, or Markdown with `--output /external/audit/report.md`.

The renderer supplies global/aspect bars and actionable findings/fixes. Keep evidence and unresolved checks in JSON. See [reporting](../references/reporting.md) for high-contrast prerequisites and historical compatibility. Use `eligibility` before numeric comparisons.
