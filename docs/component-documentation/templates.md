# Author the approved presentation with JSON

The website registers the 50 official component guides at `/docs/components/<slug>`, including [Button](https://liquidify.dev/docs/components/button). The React package index identifies the canonical source for each guide. Template authoring and official route registration are separate actions.

The single primary source is `docs/components/<slug>/documentation/template.json`. Start with the maintained [schema](template.schema.json), [TypeScript model](template.types.d.ts), and [small authoring example](template-example/template.json). The official Button demonstrates the larger format. Its state comparison uses a dedicated capture example. Capture examples produce figures and appear as code listings only if an article block references them.

## Commands

Run in the library. Every existing documentation command retains its old behavior without `--template`.

```sh
pnpm docs:scaffold --template text
pnpm docs:scaffold --template --all       # creates missing drafts; never overwrites
pnpm docs:examples --template text       # checks actual JSX/TSX and bundles it
pnpm docs:validate --template text
pnpm docs:validate --template --all
pnpm docs:build                          # package metadata + legacy and template bundles
pnpm docs:build --template --all         # template-only artifacts; run docs:build before consumer sync
pnpm docs:capture --template text
pnpm docs:readiness --template --all     # separate template-readiness.json
pnpm docs:readiness --template --all --check  # report without writing
# Only when editorial approval is explicitly requested and after actual review:
pnpm docs:review --template text --reviewer "Reviewer name"
pnpm docs:build
```

The standalone template build does not rewrite package metadata; the full documentation build binds its outputs to the package artifact manifest. `docs:release --template --all` checks the entire declared inventory and performs no publication or route promotion. A template's ready status is independent of an existing page's ready status.

In the website, consume built artifacts with:

```sh
pnpm sync:vendor
pnpm install --offline
pnpm sync:component-template
pnpm exec fumadocs-mdx
pnpm check:component-template
```

Unregistered templates preview at `/design-preview/component-template/<slug>` (English-only, noindex). Registered templates use their canonical docs URL; their preview returns HTTP 404. The sync reads only built packages, never the sibling authoring checkout. It also creates a separate Sandpack runtime from those same verified artifacts, including local example CSS and required package dependencies; other example runtimes stay unchanged. Do not run broad content synchronization to preview a template.

## Content structure

For each component introduction, create one minimal illustration of its defining feature. Use generic labels distinct from its live example. Set `header.figure` to the illustration ID (normally `heading-artwork`). Render it once, directly after the header import code block and before Usage. Keep topic-specific diagrams beside the passage they explain.

Keep Header and Usage first. Follow with as many `topic` sections as the component needs; use their titles and order to explain its actual decisions. End with Accessibility, API reference, Customization and tokens, and Related guidance. Each ready page includes those core sections. Drafts may be incomplete and receive actionable diagnostics.

Use stable section and subsection IDs. Aliases preserve old links. Heading levels derive from nesting; do not encode presentation choices in JSON. The section index derives from the same sections. A subsection may nest until heading level five, leaving level six for its examples. Each example and figure is rendered once so its heading and caption identifiers remain unique.

Rich text uses explicit nodes: `text`, `code`, `strong`, `emphasis`, `link`, and `fact`. Use `content` arrays for prose, notes, table cells and captions. Text remains literal even if it contains Markdown, angle brackets or braces. Links accept local routes, known page anchors, and HTTP(S) destinations. JSON cannot supply JSX, HTML or styling.

Blocks include prose, lists, subsections, notes, disclosures, code, examples/groups, figures, editorial tables, and generated references. `note` is an inline titled explanation using the existing presentation; `disclosure` uses an actual expandable control. Use a `code` block for non-runnable snippets and an `example` for executable demonstrations. Put developer-resource references inside Related guidance.

Generated references select facts instead of copying them. For example:

```json
{"kind":"fact","reference":{"kind":"prop","name":"children","field":"type"}}
```

Prop facts expose compact types, requirement status, and defaults. Branch selectors and availability details are not part of the template format. Defaults that vary between forms, and unknown defaults, display as unspecified. Token facts must name an exact shipped token and selector. Notes and editorial tables are explanations; they must not recreate hand-maintained API or token tables. Automated gates check structured references and examples, not arbitrary prose. Review responsibility remains with the author.

## Examples and figures

An example's `source` is a local JSX or TSX module with a default React component export. Static relative imports bring local helper modules and CSS into its editor, compilation, and evidence fingerprint. Use only exported package imports. Dynamic computed imports and CommonJS `require` are rejected because they prevent complete source accounting. Include the component stylesheet and local layout CSS in the source when needed. The template adds no invented component styling.

Use real examples for component captures. Define light/dark asset destinations and pixel dimensions; an optional `mobile` mapping supplies separate mobile captures. `docs:capture --template` uses those same compiled files and records package evidence, complete example-source fingerprint, browser, viewport, themes and asset hashes. A `[data-capture-focus]` element requests real keyboard focus before capture. Arrange an overlay's initial state in its documented source when its figure needs to show it open.

Author diagram artwork with the [Liquidify documentation image skill](../../skills/liquidify-docs-image/SKILL.md). Keep the editable scene with the template sources. Render both SVG variants at the dimensions declared in the template. Set the figure source to the local `.scene.json` file and run `pnpm docs:capture --template <slug>` to produce the SVGs and receipt. Capture uses the installed skill renderer by default. Set `LIQUIDIFY_DOCS_IMAGE_RENDERER` to the path to `scripts/render` for a different installation.

Diagrams use `kind: "diagram"` and a local `.mjs` source exporting `renderFigure({theme, width, height})`, which returns SVG. Capture invokes this explicitly, validates safe SVG and dimensions, and records source/asset evidence. Keep production imports local and static. Never substitute an illustration for evidence of component behavior.

`kind: "retained"` preserves an approved asset and its historical provenance for comparison. It always reports pending review and cannot silently become ready. Do not relabel retained imagery as a new capture. Figures are optional when they add no teaching value. Required missing assets and stale production evidence block readiness.

## Scope and diagnostics

The template index includes all declared public component records, including components without individual package subpaths. Imports and Source/Storybook links derive from metadata; unavailable Storybook links are omitted. The generated token reference automatically includes all public tokens found in the component and its applicable shared implementation/styles, across states and variants. The `tokens` array only supplies ordering for used tokens; token selections accept only `name`; it is not a whitelist. Exact names and themed values come from shipped artifacts. Private variables and unrelated catalog tokens are excluded. Unresolved dependencies remain actionable diagnostics. A component without public token usage keeps its customization guidance without an empty token table.

Structural errors, unsafe paths, protected-field overrides and unresolved references fail even for drafts. Missing content, example compilation, captures and editorial review are actionable draft diagnostics. Ready templates must pass all gates. Changing a source dependency invalidates compilation and associated figure/editorial review.

Button reads only its template bundle, referenced sources/assets and generated technical facts. A website-owned registration list controls official routes; a build or review does not modify it. The old `@liquidify/react/documentation/button.json` import aliases the same template bundle, with its new format. Historical snapshot readers remain supported.

API references contain only selected props. The template has no full-contract viewer or conditional-detail payloads. Underlying callable contracts still validate examples; authoring cannot override technical facts. Template table headers and cells align left. Technical identifiers and values use Liquidify Code; literal color token values include circular swatches. Standalone code uses the same server-side syntax highlighting as the homepage.

## Deterministic export checks and format ownership

Template source format is **4**; resolved bundle format is **5**. Bundle v5 adds callable-derived `linkedComponents`; each member has its own qualified name, source, ownership, stable anchor and props. Generated `displayTypes` keep API tables readable while exact `type` contracts remain available to tools. Historical template v1–v4 and legacy page v1–v2 readers remain supported. Property selections support explanatory `note`; token selections accept only `name`. The mixed documentation index is version **3** and declares each record's `format` and `bundleSchemaVersion`. The template adoption index is version 3 and remains complete across all 50 public React component records. Package per-component export targets identify canonical format ownership; the Button, TextField, and Dialog aliases point to their current `templates/<slug>.json` bundles. Legacy page sources use format 3; resolved legacy bundles use format 3. Historical sources and release bundles remain frozen.

```sh
pnpm docs:check:exports button
pnpm docs:check:exports --all --json
pnpm docs:check:exports --all --require-ready
pnpm docs:check:exports --package /path/to/react --all
```

Checks are read-only and return nonzero for malformed JSON, unsupported formats, unknown fields, protected overrides, mismatched facts, bad references, broken exports, unsafe paths, missing assets or stale fingerprints. Draft diagnostics are sorted and reported without claiming review; `--require-ready` makes incomplete coverage fail. Package-only checks use shipped standalone schema validators and matching sibling dependencies, without the authoring repository. Library CI and website consumer sync run the same validator.

The website generates its article MDX and portable discovery/download Markdown from the same bundle. Authors never maintain both. Sync removes obsolete owned outputs. Register new routes explicitly. Rebuild captures after changing their inputs and review the rendered figures, examples and prose before recording approval. Run `pnpm docs:readiness --all` for the canonical inventory and `pnpm docs:check:exports --all --require-ready` to verify the packaged result.

## Research before authoring

Use the single component skill for research → understand → plan content → author JSON/examples → produce useful figures → validate → show preview. See [research and source evidence](research.md) for source-backed related references, explicit retrieval/read/review commands, exceptions and offline readiness gates. The default handoff is a draft preview with editorial approval pending. Normal related-link descriptions no longer require manually authored leading whitespace.

## Compound families

Select a member with `linkedComponents: [{"member": "Item", "description": [{"kind": "text", "text": "A selectable row."}], "props": [{"name": "ref", "note": [{"kind": "text", "text": "Connects to the row control."}]}]}]`. Technical types, requirements, defaults, refs and member identities come from the shipped compiler contract. Omitted selections still produce a generated API group for every member. Owned children have no separate page record. `Form.Section` is shared with standalone `Section`.

Structured property facts can specify a member, for example `{"kind":"prop","member":"Item","name":"ref","field":"type"}`. A member reference resolves only against that member. Unknown members or properties, duplicate selections and technical overrides fail validation. Use the schema definitions for the exact fact variants.

The library registry in `scripts/metadata/component-families.mjs` owns family membership, documentation destinations and retired names. Migrate imports using [Component families](../../scripts/metadata/guidance/component-families.md); do not add compatibility aliases. AppBar continues composing through slots and region items arrays.
