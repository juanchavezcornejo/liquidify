# Page repository integration

- MDX lives in `content/docs`; locale siblings use `.es.mdx` and `.fr.mdx`.
- All documentation routes use the shared MDX layout. Author ordinary Markdown headings or retain existing explicit `PrimaryPanel`/`SecondaryPanel` markup; do not add a duplicate h1. The document normalizer generates one “On this page” index from eligible h2 headings or explicit section panels whenever at least one section exists. Do not author a duplicate index. Preserve section IDs; the shared index uses `LocalizedLink`, which renders Liquidify `Link`, with native `#fragment` destinations. MDX `<Link>` uses the same wrapper.
- Use clean titles without `(codex)` in frontmatter and explicit panels. Keep Carbon URLs in internal tree/reference metadata only; remove them from published MDX, including TODO comments.
- Markdown headings get stable IDs through `content/translations/manifest.json`. Update the English SHA256 and heading list when editing. Preserve existing anchors where possible.
- Author TODO comments as `{/* //todo: ... */ null}`. The `null` keeps the current styling parser from treating the comment as an empty expression.
- English-first drafts use `localeStatus: { "es": "pending", "fr": "pending" }` in the translation record. Pending locale documents contain `<TranslationPending locale="es" englishHref="/en/docs/..." />` (or `fr`), preserving localized titles and a PrimaryPanel on getting-started routes. Do not include article headings or executable examples in these stubs.
- Remove pending status when the translated prose, heading structure and examples have been reviewed. Merely updating the English hash does not complete a translation.
- The figure manifest is `content/media/figures.json`; detailed production briefs are `content/media/figure-briefs.json`. The reader-facing component loads only display metadata.
- Existing component overrides live in `content/component-pages`; generated output lives in `.generated`. Do not patch generated or vendored files.
- On requested verification use `pnpm check:docs-research`, `pnpm check:docs-presentation`, `pnpm check:docs-consolidation`, `pnpm check:styling`, `pnpm check:i18n`, `pnpm typecheck`, and `pnpm build`. Inspect links, headings and responsive figures in the rendered page. Builds can rewrite `next-env.d.ts`; preserve pre-existing unrelated changes.
