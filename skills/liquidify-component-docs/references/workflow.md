# Validation and handoff

The default handoff is a complete draft preview with editorial approval pending. Do not run docs:review automatically.

Run in the library. Schema versions, available flags and conventions come from `docs/component-documentation/templates.md`.

```sh
pnpm docs:inspect TextField
pnpm docs:scaffold --template <slug>
pnpm docs:examples --template <slug>
pnpm docs:validate --template <slug>
pnpm docs:build
pnpm docs:check:exports <slug>
pnpm docs:check:exports --all --json
pnpm docs:readiness --template --all --check
```

The export checker is read-only. It validates source and built JSON, generated facts, references, assets, fingerprints and complete indexes. `--package /path/to/react` checks a built/extracted package without the library checkout; matching tokens, motion and glass artifacts must be siblings. `--require-ready` additionally rejects draft or unauthored pages. Ordinary validation permits honestly reported drafts but never malformed or overridden facts.

In the website, use the documented package sync commands, then `sync:component-template`, `pnpm exec fumadocs-mdx` and `check:component-template`. Never patch generated/vendor output to repair a mismatch. An unregistered page uses `/en/design-preview/component-template/<slug>`. Button is already official at `/en/docs/building-blocks/components/button`; its retired preview URLs return 404.

Explicit registration uses the website's component-documentation route registry. It controls official rendering, canonical destinations and preview availability independently of review status. A separate publication request is required; do not change registration during authoring. The library's canonical per-component JSON export alias identifies migrated package-format ownership.

Only when editorial approval is explicitly requested and after an actual prose/example/figure review, run `docs:review --template <slug> --reviewer NAME`. This records a review; it does not perform one. Retained Button figures remain pending, so their page must not be marked ready or recaptured merely to clear a diagnostic.

Report exact commands, results, pending diagnostics, asset needs and the component's status. A handoff identifies the JSON, example sources and assets; it never requires equivalent MDX authoring.

## Check the rendered examples

- Enumerate affected examples from the current site manifest, including consumers of changed helpers or CSS. For a catalog-wide renderer change, verify every affected example on the synchronized site at desktop and narrow mobile widths in both preview and edit mode. Inspect checkerboard padding and gray figure captions in light and dark themes.
- The checkerboard covers the entire preview canvas, including its inner padding, in both modes. Preserve backgrounds painted by the demonstrated component. Use Sandpack resize support to fit the iframe and its enclosing preview to rendered content on load, width changes, edits, expansion and collapse. Measure independently of viewport-based minimum height. Verify that short content shrinks again and repeated measurements stabilize.
- Check wrapping or stacking in narrow demos, full visibility of open overlays, and intentional layouts such as a vertical Divider, tables and scrollable Sidebars. Make a real source edit, switch modes and confirm the edit survives and the editor scrolls independently. Exercise applicable pointer and keyboard paths, focus return, submitted values, selection and overflow. Report component defects exposed by the demo separately from documentation changes.
- For batch handoff, update the existing review workbook with direct page and example anchors, affected items, checks actually performed and unresolved results. Give each changed example an action and expected outcome, e.g. “Check Atlas, sort by Pages, and confirm that Atlas and Field guide both stay checked.” Keep technical verification, wording approval and artwork sign-off in separate fields.
