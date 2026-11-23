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
