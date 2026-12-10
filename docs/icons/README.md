# Liquidify icon catalog

[catalog.tsv](catalog.tsv) is the LQ-906 review mapping. It covers 207 interface concepts, with one public Liquidify name and one Apple reference name per row. The local reviewer resolves each reference through macOS AppKit. The rows use familiar Apple interface actions and objects across eight categories, with emphasis on meanings that recur across toolbars, menus, file browsers, media players and system settings. Liquidify's shipped usage guided the choice between references with similar meanings. The expansion adds zoom controls for previews, a shortcut modifier, tips, network connectivity, time remaining, and measurement.

The standard actions start from [Apple's Icons guidance](https://developer.apple.com/design/human-interface-guidelines/icons#Standard-icons). The broader [SF Symbols catalog](https://developer.apple.com/sf-symbols/) supplies concept references. The SVG drawings use Liquidify's own geometry. The pairs are a visual and semantic review aid.

A logical row has an explicitly selectable `-rtl` variant. The numbered list repositions its digits without reflecting them. Physical arrows keep their public names and directions. The concept count excludes extra variants and retained historical names serving the same concept or a Liquidify-specific use. The 256 registered names use hyphens between words. `ICON_NAMES` and `ICON_CANONICAL_NAMES` list the same names accepted by `IconName` and `Icon`. Registered icons use their canonical name in `data-icon`.

Individual provenance is recorded in [the package manifest](../../packages/@liquidify/react/src/icon-provenance.tsv). The LICENSE shipped with the package defines distribution terms.

## Reproduce the review

From the library checkout, provide the baseline and candidate React tarballs and the Liquidify-page checkout. Use a baseline that already contains the canonical catalog. The command verifies provenance, checks any retired names from the baseline, inventories JSX and documentation uses, and builds a contact sheet. The native comparison opens with added concepts selected when the candidate expands the catalog. For artwork revisions, pass a comma-separated list of changed canonical names after the output directory to produce a focused before-and-after sheet.

```sh
node scripts/icons/review.mjs BASELINE_TGZ CANDIDATE_TGZ LIQUIDIFY_PAGE REVIEW_DIR
sh scripts/icons/compile-comparison.sh REVIEW_DIR
```

Open **Liquidify Icon Comparison.app** from the output folder on macOS. The app resolves each Apple reference through AppKit on that Mac. The output folder contains the review table, contact sheet, source inventory and original Liquidify drawings used for comparison.
