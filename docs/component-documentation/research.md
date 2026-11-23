# Component research and source evidence

The component skill is a single research-to-preview workflow. Its default result is a complete draft with useful finished assets, not automatic editorial approval. Existing official/reviewed pages are audited unless revision is requested. `pnpm docs:inspect <exported-name-or-slug>` resolves case variations and returns create/resume/audit plus verified evidence paths. Unknown internal names return alternatives and never create a public API alias.

Apple HIG supplies design guidance. SwiftUI supplies useful conceptual comparisons. Actual exported Liquidify callables, implementation, tests and shipped styling prove React behavior. Read the relevant source sections before writing original explanations. Component documentation does not require a native simulator, component implementation workflow, copied Apple imagery or new renderer code.

## Discovery inputs

Use the existing website `content/research/apple-liquidify-map.json`, component specs and `.claude/agents/doc-fetcher.md` / `component-researcher.md` as discovery inputs. The installed `liquidify-docs-research` reference `research-contract.md` describes the established URL, relationship, selected-heading and retrieval/review conventions. Preserve their actual status; do not turn an old retrieved record into current review evidence by copying it.

Start with official HIG and SwiftUI indexes when no exact source is known. Deduplicate URL case and trailing slashes. Keep Carbon tree correspondence internal; it is not a published design reference or proof of behavior. The component source catalog below follows the same provenance conventions while remaining independent of non-component page review records.

## Source catalog and retrieval

The library owns `sources.json`, validated by `sources.schema.json`. Each entry has a stable ID, canonical official URL, title, category, retrieval status/time, content hash, available headings and optional named section-review evidence. No raw manuals or machine-specific cache paths ship in the catalog. Fetching never records review.

```sh
pnpm docs:sources list
pnpm docs:sources fetch apple-hig-text-fields --url https://developer.apple.com/design/human-interface-guidelines/text-fields --kind apple-hig --refresh
pnpm docs:sources read apple-hig-text-fields --heading "Best practices"
# Only after reading the requested sections:
pnpm docs:sources review apple-hig-text-fields --heading "Best practices" --reviewer "Reviewer name"
```

Retrieval uses official Markdown endpoints and caches raw text in `.cache/documentation-sources` (override with `LIQUIDIFY_DOC_SOURCE_CACHE`). Ordinary builds/checks remain offline. A failed refresh records unavailable status rather than claiming freshness. For isolated authoring exercises, `LIQUIDIFY_DOCS_ROOT` redirects source commands to the exercise root.

## Authoring references

Template v3 keeps ordinary project links and adds source-backed related entries:

```json
{
  "sourceId": "apple-hig-text-fields",
  "relationship": "direct",
  "rationale": "Supports persistent labels and concise text entry.",
  "adaptation": "Browser labels and validation follow the shipped TextField contract; native formatting is not implied.",
  "headings": ["Best practices"]
}
```

External related references, including source-backed Apple references, appear as links only, matching Button. Do not supply `description` on them; keep explanatory rationale and native/web differences in evidence. Internal project links may have rich-text descriptions beginning with a lowercase connecting word such as “for”. The generator supplies exactly one separator, so authors do not need leading spaces. Current authoring and package validation enforce these editorial conventions; historical snapshot readers are unchanged. Source titles and URLs are generated read-only from the catalog. Each selected heading must exist, and current section review must cover those used. Do not add generic or irrelevant sources merely to satisfy presence checks.

Ready pages need relevant, reviewed Apple HIG guidance. SwiftUI references are useful when applicable, not a universal quota. If no suitable Apple design guidance exists, supply `researchException: {"reason": "..."}`; final named editorial review must cover that rationale. An empty/whitespace reason is invalid. Missing or unreviewed sources are actionable draft diagnostics. Unknown IDs, invalid headings, malformed evidence and source title/URL overrides fail even for drafts.

Bundles export resolved related links and the selected source records. The package checker derives them again from shipped source artifacts. Only the selected records and applicability enter a page's research evidence fingerprint. A changed referenced source invalidates example/figure/editorial evidence; unrelated source additions do not. Schema changes remain shared evidence changes. A source-section review is not editorial approval of a page. Scripts verify structure, traceability and freshness; authors/reviewers assess relevance and meaning.

## Versioning and compatibility

Current source, bundle and template-index versions are 3. The mixed documentation index stays version 3 and identifies each bundle's version. Historical template v1/v2 readers remain available; v2 schemas and a frozen bundle are retained for compatibility tests. No React API or package version changes are implied.
