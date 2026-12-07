# Figure production and review

Choose figures for a teaching purpose, not an image quota. Capture the running component when a reader needs to see its appearance or behavior. For labeled anatomy, spacing, relationships, state comparisons, or interaction schematics, use the [Liquidify documentation image skill](../../skills/liquidify-docs-image/SKILL.md). Derive labels and measurements from the documented implementation. Keep the editable scene beside the figure sources and render both themes.

Every capture references a documented example ID and uses that example's actual source. The `docs:capture` command (with `--template` for template sources) first type-checks and bundles it against built package exports, then uses a real browser to capture both themes. Keep captures compact enough to show the relevant parts without unnecessary whitespace. The source schema bounds dimensions and requires alt text and a semantic caption.

Use visible labels in the example to identify variants or content regions. Create focus through keyboard input; do not fake a ring with a class. Set actual disabled/loading props. For overlays, capture the real open component and keep title, content and actions in the viewport. Relationships that need a diagram should be drawn from source data, with their own reviewable provenance; the legacy automated capture gate accepts PNG component captures only. Template mode also accepts code-driven SVG diagrams as described in templates.md.

Receipts live beside the assets and record package version, evidence fingerprint, example source hash, browser, theme, viewport and PNG hashes. Do not edit receipts or asset fingerprints by hand. Recapture after a change to example or package evidence. An editorial review also binds the final figure definitions and receipts.

Review both themes at the final display scale. Check clipping, labels, readable contrast, focus visibility, caption accuracy and alternative text. If a visual adds no explanation beyond the live example, omit it. Leave a specific production brief on drafts where a figure will be useful; never mark a placeholder as a completed figure.

A component-documentation request includes production of useful finished figures. Briefs alone are unfinished work; omit redundant figures and identify any blocked production. This documentation workflow does not require native Apple simulator captures.
