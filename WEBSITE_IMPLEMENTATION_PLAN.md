# Liquidify website implementation plan

**Status:** Proposed implementation plan
**Target:** `https://liquidify.dev`
**Primary product:** `@liquidify/react`
**Audience:** Web application developers and design-system teams
**Positioning:** An independent web implementation inspired by Apple's Liquid Glass design language
**Scope:** Website architecture, documentation, community surfaces, and deployment only. Package release work is explicitly out of scope.

## 1. Executive decision

Build one professional site at `liquidify.dev` and replace the current VitePress application with a **Next.js App Router + Fumadocs** application in `apps/site`.

The site should combine:

- a concise marketing homepage;
- complete, generated documentation for all public `@liquidify/*` packages;
- a stable-first component catalog with clearly separated experimental components;
- live, editable examples backed by the real monorepo packages;
- a public Storybook at `/playground`;
- versioned documentation;
- free local documentation search;
- AI-readable Markdown, `llms.txt`, structured JSON, and a read-only MCP server;
- community, showcase, examples, and contribution pages backed by GitHub rather than paid services.

Use a single Vercel project connected to the repository. Production deploys occur on every merge to `main`; pull requests receive Vercel previews. Storybook is built into the same deployment under `/playground`, avoiding a second hosting product or paid service.

This plan intentionally does **not** turn the website into a fidelity laboratory. It will state compatibility and material behavior truthfully, but it will not publish Apple-reference screenshots, private reference bundles, fidelity scoreboards, internal test evidence, or detailed browser-by-browser visual comparisons.

## 2. Why this architecture is the best fit

### Why replace VitePress

The current VitePress app builds successfully and is a good documentation starter, but Liquidify now needs a combined product site and documentation application with richer React behavior. The current implementation has only two top-level navigation items, four guide pages, a generated alphabetical component sidebar, local search, and many stub component pages. It does not yet provide the product hierarchy, generated API pipeline, editable examples, versioned content, community pages, AI resources, or Vercel-native dynamic endpoints required by the brief.

VitePress could be extended to do most of this, but the result would require substantial custom Vue integration around a React library. Next.js keeps the site, examples, and component packages in one React ecosystem. Fumadocs supplies documentation primitives without forcing Liquidify into a generic theme: content loading, page trees, search, MDX, table of contents, copy-Markdown affordances, and AI-oriented endpoints remain available while the visible UI can be owned by Liquidify.

### Why one domain instead of `docs.liquidify.dev`

Use one canonical origin:

- `liquidify.dev` for the product homepage;
- `liquidify.dev/docs` for current documentation;
- `liquidify.dev/playground` for Storybook;
- `liquidify.dev/examples`, `/showcase`, and `/community` for ecosystem content.

This gives the young project one search authority, one deployment, one analytics boundary, one design system, and one set of canonical links. A separate docs subdomain would add operational and navigation fragmentation without a corresponding product benefit.

### Why Fumadocs rather than a bespoke docs engine

Fumadocs covers the undifferentiated infrastructure—MDX sources, navigation trees, search, versionable routes, Markdown output, and AI integrations—while allowing custom React layouts. Liquidify should spend its bespoke work on its component catalog, generated API contract, global material controls, editable examples, and brand expression.

### Why keep Storybook

Storybook remains the development and exhaustive state surface. The website becomes the curated consumer documentation. These responsibilities should not be collapsed:

- **Website:** learning path, concepts, API truth, recipes, production guidance, discoverability.
- **Storybook:** exhaustive stories, controls, development review, unusual states, internal component exploration.

The public Storybook build must exclude internal-only stories, fidelity boards, private reference imagery, and test utilities. Consumer-facing component pages may deep-link to a relevant public Storybook story, but their primary examples should render directly in the docs site.

## 3. Reference-library audit and lessons to adopt

The comparison uses the five previously selected reference libraries: Material UI, Ant Design, Chakra UI, Mantine, and Radix Primitives.

| Library | Strong pattern | Liquidify adaptation | Avoid copying |
| --- | --- | --- | --- |
| Material UI | Separates narrative demos from exhaustive generated API pages; strong product/package hierarchy; version visible globally | Keep usage guidance readable while generating authoritative prop/type tables; make `@liquidify/react` the obvious entry point while documenting all packages | Its very large and sometimes overwhelming navigation density |
| Ant Design | Examples, API, semantic DOM, design tokens, FAQ, and design guidance live together | Include anatomy, API, SwiftUI mapping, tokens used, and focused usage guidance on each component page | Enterprise-product breadth and unrelated ecosystem promotion |
| Chakra UI | Concise “Usage → Examples → Props” flow; runnable examples; composition guidance | Make the first useful example and pnpm install command immediately visible; keep common tasks before reference tables | Hiding deeper behavioral contracts behind overly brief pages |
| Mantine | Excellent example density; source/package/LLM links; props and styles API are first-class page modes | Provide page actions for source, Markdown, npm/package docs, Storybook, and machine-readable data | Publishing dozens of near-duplicate examples without a learning sequence |
| Radix Primitives | Anatomy-first compound component documentation; explicit API per part; accessibility and keyboard tables | For compound Liquidify components, document parts and composition before raw props; include concise keyboard behavior | Treating Liquidify as headless—the material and visual defaults are part of its product promise |

The resulting Liquidify component-page sequence should be:

1. purpose and maturity;
2. live basic example;
3. installation/import;
4. anatomy for compound components;
5. task-oriented examples;
6. SwiftUI-to-React mapping;
7. generated API reference;
8. accessibility and keyboard behavior;
9. tokens/customization;
10. source, Storybook, Markdown, and JSON links.

Reference pages reviewed:

- Material UI: <https://mui.com/material-ui/react-button/> and <https://mui.com/material-ui/api/button/>
- Ant Design: <https://ant.design/components/button/>
- Chakra UI: <https://chakra-ui.com/docs/components/button>
- Mantine: <https://mantine.dev/core/button/>
- Radix Primitives: <https://www.radix-ui.com/primitives/docs/components/dialog>

## 4. Current Liquidify baseline

The implementation must begin from the repository as it exists, not from a greenfield assumption.

### Existing strengths to preserve

- pnpm/Turbo monorepo with Node 22 and React 19.
- Four public package surfaces: `@liquidify/react`, `@liquidify/glass`, `@liquidify/tokens`, and `@liquidify/motion`.
- `@liquidify/react` already exposes aggregate and per-component package exports.
- Component specs have a consistent, rich schema: purpose, anatomy, variants, states, sizes, interaction, accessibility, tokens, platforms, acceptance criteria, and out-of-scope sections.
- Specs already contain explicit SwiftUI-to-React prop maps for applicable components.
- Public TSDoc and package API snapshots already exist.
- Storybook already renders real workspace packages and exposes global material/platform controls.
- The current VitePress build passes.
- CI already has strong structural, type, unit, packaging, and visual gates.

### Gaps the website project must close

- `apps/docs` is a VitePress shell rather than a combined product and docs site.
- The current navbar exposes only Guide and Components.
- Component navigation is an alphabetical filesystem glob with no categories, maturity filters, or package hierarchy.
- A majority of the older component pages are marked `draft` and contain only an overview stub.
- Catalog parity is imperfect: the `panel` implementation lacks a docs page, while `picker-radio-group` and `toggle-checkbox` are variant-oriented docs pages rather than component directories.
- Docs content, package exports, component specs, TSDoc, and Storybook stories are not generated through one typed catalog.
- Storybook and docs deploy side by side but are not a coherent user experience.
- The current docs GitHub link points to `https://github.com/liquidify/liquidify`, not the provided canonical repository `https://github.com/juanchavezcornejo/liquidify`.
- Deployment is tag-triggered GitHub Pages rather than `main`-triggered Vercel.
- There is no `liquidify.dev` domain configuration in the repository.
- There are no version routes, `llms.txt`, per-page Markdown endpoints, public catalog JSON, or MCP endpoint.

## 5. Product and content principles

### Stable first, experimental visible by choice

The default component catalog and search results should prioritize stable components. Experimental components should remain publicly documented—otherwise users cannot evaluate or test them—but they must appear in a separate “Experimental” group and carry a visible warning on every page:

> Experimental: this API may change before the next stable release. Do not depend on it without pinning a version.

Draft content is not a public maturity level. A page is either sufficiently documented to publish or it is excluded from production. The build must fail if a public stable/experimental export lacks its required content.

### Package hierarchy

`@liquidify/react` is the default installation and owns the primary call to action. The other packages are independently installable advanced surfaces:

- `@liquidify/react` — components; primary product.
- `@liquidify/glass` — material providers and glass primitives.
- `@liquidify/tokens` — CSS variables, JSON tokens, and Tailwind preset.
- `@liquidify/motion` — springs and scheduling primitives.

All packages receive documentation. Only packages marked stable receive a prominent “Install” treatment; experimental packages receive the same warning contract as experimental components.

### Generated facts, curated teaching

Facts that can drift must be generated. Explanations that require judgment must be written.

Generated:

- package names, versions, exports, import paths, and peer dependencies;
- component maturity and category;
- props, types, defaults, descriptions, and inherited props;
- compound component parts;
- SwiftUI-to-React mapping tables extracted from validated specs;
- source and Storybook links;
- token names used by a component;
- search index, page Markdown, JSON metadata, and AI indexes.

Curated:

- why and when to use a component;
- example sequence and example copy;
- composition recipes;
- framework setup instructions;
- warnings, limitations, and migration notes inside the applicable version only;
- package concepts and architecture explanations.

## 6. Information architecture and routes

### Global navigation

Desktop navigation:

- Docs
- Components
- Examples
- Showcase
- Community
- Playground
- Search
- GitHub

The package/version selector belongs inside the docs shell, not the marketing navbar. Mobile navigation uses the same information hierarchy in a sheet.

### Route inventory

| Route | Purpose |
| --- | --- |
| `/` | Marketing homepage and immediate live Liquidify demonstration |
| `/docs` | Documentation orientation and recommended learning path |
| `/docs/getting-started` | Getting-started overview |
| `/docs/getting-started/installation` | pnpm-only package installation and CSS setup |
| `/docs/getting-started/quick-start` | Minimal working React example |
| `/docs/getting-started/frameworks` | Framework recipe index |
| `/docs/getting-started/frameworks/vite` | Vite setup |
| `/docs/getting-started/frameworks/nextjs` | Next.js App Router/RSC setup |
| `/docs/getting-started/frameworks/react-router` | React Router setup |
| `/docs/getting-started/frameworks/astro` | Astro with React setup |
| `/docs/getting-started/frameworks/plain-react` | Bundler-neutral React setup |
| `/docs/concepts/liquid-glass` | Independent material model and terminology |
| `/docs/concepts/providers` | Theme, Material, and Backdrop precedence |
| `/docs/concepts/composition` | `asChild`, compound components, refs, and native props |
| `/docs/concepts/controlled-state` | Controlled/uncontrolled contracts |
| `/docs/concepts/accessibility` | Library-wide accessibility behavior |
| `/docs/concepts/browser-support` | Supported browser floors and concise fallback behavior |
| `/docs/concepts/ssr-and-rsc` | SSR, hydration, and React Server Component boundaries |
| `/docs/components` | Searchable/filterable stable-first catalog |
| `/docs/components/[slug]` | Current component page |
| `/docs/experimental` | Experimental catalog and stability policy |
| `/docs/packages` | Package overview and dependency relationship |
| `/docs/packages/react` | `@liquidify/react` reference |
| `/docs/packages/glass` | `@liquidify/glass` reference |
| `/docs/packages/tokens` | `@liquidify/tokens` reference |
| `/docs/packages/motion` | `@liquidify/motion` reference |
| `/docs/tokens` | Token categories and usage |
| `/docs/examples` | Documentation recipe index |
| `/examples` | Visual, runnable application-pattern gallery |
| `/examples/[slug]` | Full example with editable source |
| `/showcase` | Community projects using Liquidify |
| `/community` | Discussions, support, contribution, and sponsorship hub |
| `/community/contributing` | Contribution workflow and local setup |
| `/community/showcase-submission` | GitHub-based showcase submission instructions |
| `/community/code-of-conduct` | Community expectations |
| `/playground` | Public Storybook static application |
| `/versions` | Supported documentation versions and policy |
| `/docs/v/[version]/[[...slug]]` | Immutable older documentation snapshots |
| `/ai` | Human-readable guide to Liquidify's AI resources |
| `/llms.txt` | Compact documentation index for language models |
| `/llms-full.txt` | Full processed documentation corpus |
| `/docs/[[...slug]].md` | Markdown representation of each current docs page |
| `/api/catalog.json` | Versioned package/component catalog |
| `/api/components/[slug].json` | Machine-readable component API and metadata |
| `/api/mcp` | Read-only Streamable HTTP MCP server |
| `/license` | Repository license and third-party notices |
| `/brand` | Logo assets, naming, and independent-project disclaimer |
| `/404` | Helpful not-found page with search and catalog links |

No public blog, roadmap, release-note center, migration center, or codemod center is included in this scope, per the product decision. Versioned docs may contain a narrowly scoped compatibility notice when necessary, but should not grow into a public release-management product.

## 7. Proposed repository structure

```text
apps/
├── site/
│   ├── app/
│   │   ├── (marketing)/
│   │   ├── docs/
│   │   ├── examples/
│   │   ├── showcase/
│   │   ├── community/
│   │   ├── ai/
│   │   ├── api/
│   │   │   ├── catalog.json/
│   │   │   ├── components/[slug].json/
│   │   │   └── mcp/
│   │   ├── llms.txt/
│   │   └── llms-full.txt/
│   ├── components/
│   │   ├── docs/
│   │   ├── examples/
│   │   ├── marketing/
│   │   └── shell/
│   ├── content/
│   │   ├── docs/
│   │   ├── examples/
│   │   ├── community/
│   │   └── versions/
│   ├── lib/
│   │   ├── catalog/
│   │   ├── examples/
│   │   ├── search/
│   │   └── versions/
│   ├── public/
│   │   ├── brand/
│   │   ├── social/
│   │   └── playground/       # generated Storybook output; gitignored
│   ├── source.config.ts
│   ├── next.config.ts
│   └── package.json
├── playground/               # existing Storybook source; retained
packages/
└── @liquidify/*               # existing packages; website reads, never duplicates
scripts/
└── docs/
    ├── generate-catalog.mts
    ├── validate-content.mts
    ├── build-sandpack-bundle.mts
    ├── snapshot-version.mts
    └── build-playground.mts
```

Rename `apps/docs` to `apps/site` only after the new shell can render the migrated guide content. Do not delete the VitePress app first. Migration order must preserve a working docs build throughout the change.

## 8. Typed catalog and documentation generation

### One canonical catalog

Create a generated `ComponentCatalog` artifact. It becomes the join point among package exports, component specs, TSDoc, docs pages, and Storybook stories.

Conceptual schema:

```ts
type Maturity = "stable" | "experimental"

interface CatalogPackage {
  name: `@liquidify/${string}`
  version: string
  maturity: Maturity
  summary: string
  install: string
  exports: CatalogExport[]
}

interface CatalogComponent {
  slug: string
  name: string
  packageName: "@liquidify/react"
  category: ComponentCategory
  maturity: Maturity
  summary: string
  importPath: string
  sourcePath: string
  storyIds: string[]
  anatomy: CatalogPart[]
  props: CatalogProp[]
  swiftUIMap: SwiftUIMapEntry[]
  tokens: string[]
  keyboard: KeyboardEntry[]
}
```

### Generator inputs

`scripts/docs/generate-catalog.mts` should read:

1. each package's `package.json`, including version, exports, peer dependencies, and package links;
2. public symbols and TSDoc through the TypeScript compiler/API reporting layer;
3. `packages/@liquidify/react/src/components/*/spec.md` through a strict Markdown parser;
4. CSF story metadata and public story IDs;
5. a small hand-maintained metadata file containing only judgment-based fields such as category and maturity.

### Generator outputs

- `apps/site/.generated/catalog.json`;
- `apps/site/.generated/catalog.ts` with validated types;
- one JSON payload per component;
- package relationship data;
- search records;
- current-version `llms.txt` inputs;
- validation diagnostics.

Generated artifacts should be deterministic. CI runs the generator and fails on a diff, just like the existing codegen checks.

### Required invariants

The site build fails when:

- a public package export has no catalog entry;
- a catalog component has no matching package export;
- a stable or experimental component lacks a publishable docs page;
- a component page references a missing public Storybook story;
- a SwiftUI map is absent for an applicable component;
- prop name/type/default data disagrees with the public TypeScript API;
- a stable page contains placeholder language, `TODO`, or `status: draft`;
- a link or version selector target is missing;
- a generated JSON/Markdown endpoint cannot be produced.

The existing `catalog_manifest` and `docs_link_integrity` concepts from the audit should be implemented or extended rather than duplicated under new names.

## 9. Component page specification

Every component page uses the same durable frame, with conditional sections for simple versus compound components.

### Header

- component name;
- one-sentence purpose;
- `Stable` or `Experimental` badge;
- package and import path;
- actions: Copy Markdown, View JSON, View source, Open Storybook.

### Basic example

- real component rendered over a meaningful backdrop;
- editable code;
- reset button;
- copy button;
- compact error panel;
- no implicit external network call after the example has loaded.

### Installation and import

Show pnpm only:

```sh
pnpm add @liquidify/react
```

Then show the aggregate import and the per-component import when both are supported. Always show the required stylesheet import in setup guidance; do not repeat it noisily in every example.

### Examples

Order examples by user task, not by prop-table order:

1. basic use;
2. variants and sizes;
3. controlled/uncontrolled state when applicable;
4. composition;
5. loading, disabled, empty, or error states;
6. form integration when applicable;
7. one realistic pattern.

### Anatomy

Compound components receive an anatomy diagram and part list. Simple controls omit the diagram rather than presenting an artificial one.

### SwiftUI-to-React mapping

Render the validated mapping from the component spec. Clearly distinguish:

- direct conceptual mappings;
- renamed web conventions;
- web-only props;
- Liquidify extensions with no direct SwiftUI analogue.

The mapping is explanatory; it must never imply that Liquidify is Apple software or an official Apple port.

### API reference

Generate tables for:

- props;
- types/unions;
- defaults;
- callbacks and payloads;
- ref target;
- compound parts;
- inherited native attributes;
- data attributes and CSS custom properties when public.

API rows should be filterable and anchorable. Every prop gets a stable URL fragment.

### Accessibility

Document semantics and keyboard behavior without exposing internal test evidence. Include a compact keyboard table for interactive controls. This follows the strongest Radix documentation pattern while preserving Liquidify's styled-component identity.

### Customization

List only public customization surfaces: providers, documented props, public CSS variables, token packages, and Tailwind preset. Internal engine variables must not leak into consumer docs merely because they are discoverable in source.

## 10. Editable examples architecture

Use **Sandpack** for the first implementation because it provides an isolated iframe, editor, bundler, error display, and React templates. Feed it a docs-specific local bundle of the workspace packages so examples work before or independently of npm publication.

### Build flow

1. Bundle the public entries of `@liquidify/react`, `glass`, `tokens`, and `motion` into docs-only ESM artifacts with tsup.
2. Inject those artifacts into Sandpack's virtual `node_modules` using its documented local-dependency mechanism.
3. Generate example files from committed, typechecked example modules.
4. Load the editor only when it approaches the viewport to protect initial-page performance.
5. Render a server-produced static preview placeholder until the editor hydrates.

### Example source of truth

Examples live as `.tsx` modules with metadata, not as opaque strings embedded in MDX. A build transform extracts their source for the editor. The same modules are:

- typechecked against workspace packages;
- rendered in docs;
- available to search and AI endpoints;
- optionally imported into Storybook;
- tested by Playwright.

### Failure behavior

If Sandpack or its bundler is unavailable, the page still shows the last committed static preview and copyable code. Editable execution is an enhancement, not a single point of failure for documentation access.

## 11. Global Liquidify control bar

All component and example pages receive one persistent, compact control bar that changes the preview environment:

- theme: light, dark, system;
- material: frosted, regular, clear;
- tint: supported Liquidify colors;
- backdrop: static, low, high;
- reduced motion: follow system, reduce;
- increased contrast: follow system, increase;
- reset.

Persist the selection in local storage and reflect shareable settings in URL search parameters only when the user explicitly chooses “Copy preview link.” Do not add all settings to every normal URL.

The toolbar must control docs previews, not the documentation chrome. Documentation readability must never depend on an experimental glass rendering mode.

## 12. Visual direction

The initial site should be structurally polished and visually restrained. Its most distinctive visual should be the library itself.

### Design subject and job

Subject: a precise web component library that translates a new translucent interaction material into production React controls.
Audience: web application engineers and design-system teams.
Homepage job: prove the material is real, interactive, and installable within the first viewport.

### Palette

- **Graphite:** `#111318` — primary text and dark surfaces.
- **Cloud:** `#F6F8FB` — primary light canvas.
- **Mist:** `#DCE4ED` — separators and quiet panels.
- **System blue:** `#0A84FF` — action and focus color.
- **Iris:** `#725CFF` — restrained secondary material accent.
- **Signal green:** `#30D158` — success and stable status only.

### Typography

- Display and body: **Geist Sans**, used with a compact, technical scale.
- Code and metadata: **Geist Mono**.
- Native system fonts remain the default inside component previews where platform fidelity requires them.

Do not attempt to redistribute San Francisco fonts. Do not use oversized editorial serif typography or a generic gradient-heavy startup aesthetic.

### Layout concept

```text
┌────────────────────────────────────────────────────────────┐
│ Liquidify   Docs  Components  Examples  Community   Search │
├────────────────────────────────────────────────────────────┤
│                                                            │
│  Liquid Glass controls,       ┌─────────────────────────┐  │
│  built for React.             │ live material workbench │  │
│                               │ buttons / fields / menu │  │
│  [pnpm command] [Get started] │ theme + material knobs  │  │
│                               └─────────────────────────┘  │
│                                                            │
├────────────────────────────────────────────────────────────┤
│ package contract │ component breadth │ accessibility       │
├────────────────────────────────────────────────────────────┤
│ selected components and one realistic application pattern  │
└────────────────────────────────────────────────────────────┘
```

### Signature element

The homepage's memorable element is a **live material workbench**: a small application-like composition built entirely from Liquidify components over a real backdrop, with three high-value controls—theme, material, and tint. It is proof, not decoration. Everything else on the homepage stays quiet.

### Motion

Use one coordinated entrance for the workbench and otherwise rely on component-native interactions. Respect `prefers-reduced-motion`. Avoid ambient blobs, constant floating, scroll-jacking, and decorative glass layers that compete with the components being documented.

## 13. Homepage content plan

1. **Header:** brand, product navigation, docs CTA, GitHub.
2. **Hero:** “Liquid Glass controls, built for React.” Supporting copy states independent inspiration and production intent without implying Apple affiliation.
3. **Immediate install:** `pnpm add @liquidify/react` with copy action.
4. **Live material workbench:** a composed example using stable components only.
5. **Three product promises:** real React APIs, accessible behavior, token-driven material.
6. **Component preview rail:** a curated sample, not the entire catalog.
7. **Package architecture:** `react` as the main entry, advanced packages beneath it.
8. **Framework compatibility:** Vite, Next.js, React Router, Astro, plain React.
9. **Community/showcase preview:** real entries only; use an honest empty-state before submissions exist.
10. **Final CTA:** Get started and explore components.
11. **Footer:** docs, packages, community, GitHub, npm, sponsorship, license, brand disclaimer.

Avoid unsupported claims such as “pixel perfect,” “official,” or “identical to Apple.” The canonical phrase is:

> Liquidify is an independent open-source project inspired by Apple's Liquid Glass design language. It is not affiliated with or endorsed by Apple Inc.

## 14. Versioned documentation

### URL policy

- `/docs/...` always represents the latest stable documentation.
- `/docs/v/0.1/...` represents an immutable `0.1.x` documentation snapshot.
- Before `1.0`, snapshot each minor line, not every patch.
- After `1.0`, snapshot each major line unless a minor release contains meaningful documentation incompatibility.

### Snapshot process

`pnpm --filter @liquidify/site docs:snapshot 0.1` should:

1. validate the current catalog;
2. copy processed MDX, generated API JSON, and example sources into `content/versions/0.1`;
3. pin package versions in the snapshot manifest;
4. add the version to the selector;
5. fail if the snapshot already exists unless an explicit repair mode is used.

Old snapshots are immutable in normal development. Link checks cover every supported version.

## 15. Search and AI surfaces

### Search

Use Fumadocs' self-hosted Orama search. It is free and avoids an Algolia or hosted-search dependency. Index:

- titles and summaries;
- section headings;
- component names and aliases;
- prop names;
- SwiftUI names and React equivalents;
- package exports;
- example titles.

Search results should be tagged by content type and maturity. Stable results rank above experimental results for equivalent matches.

### AI-readable routes

Implement:

- `/llms.txt` — compact page index with descriptions;
- `/llms-full.txt` — concatenated processed documentation;
- `*.md` — Markdown form of every docs page;
- `/api/catalog.json` — package/component overview;
- `/api/components/[slug].json` — exact generated component contract.

Each human docs page provides “Copy Markdown” and “Open Markdown” actions.

### MCP server

Expose a read-only MCP endpoint at `/api/mcp` using the stable v1 TypeScript SDK until the SDK's v2 line becomes production-stable. Use stateless Streamable HTTP to fit Vercel's function model.

Resources:

- `liquidify://docs/{path}`;
- `liquidify://components/{slug}`;
- `liquidify://packages/{name}`;
- `liquidify://versions/{version}`.

Tools:

- `search_docs(query, version?, maturity?)`;
- `get_component(name, version?)`;
- `get_component_api(name, version?)`;
- `list_components(category?, maturity?, version?)`;
- `get_installation(framework, package?, version?)`;
- `map_swiftui_api(component, term?, version?)`.

The MCP server must not execute code, mutate repositories, proxy arbitrary URLs, or expose internal specs/test artifacts. It reads only the same generated public catalog and processed content used by the website.

## 16. Community surfaces without paid infrastructure

Use GitHub as the system of record:

- Discussions for questions and ideas;
- Issues for bugs;
- pull requests for showcase submissions and docs improvements;
- GitHub Sponsors using the existing funding configuration;
- repository `CONTRIBUTING.md`, issue templates, PR template, code of conduct, and security policy.

The showcase is generated from reviewed files such as `apps/site/content/showcase/*.yml` or `.mdx`. Do not add a database, CMS, account system, upload service, email service, or custom form backend.

The site should provide direct, clearly labeled actions: “Ask in Discussions,” “Report a bug,” “Submit a project,” and “Sponsor Liquidify.”

## 17. Brand asset plan

Create an original Liquidify identity during implementation:

- simple SVG symbol that remains legible at 16 px;
- horizontal wordmark;
- monochrome and light/dark variants;
- favicon set;
- web app manifest icons;
- Open Graph image template;
- social profile image;
- README-compatible SVG lockup;
- `/brand` usage page.

The mark should express refraction or layered material without reproducing Apple's logo, system glyphs, or marketing artwork. Keep the source as SVG/code-native assets; rasterize only required social/favicon outputs.

## 18. SEO, accessibility, performance, and security

### SEO

- unique title and description per route;
- canonical URLs on `liquidify.dev`;
- sitemap and robots.txt;
- Open Graph/Twitter metadata;
- JSON-LD for `SoftwareSourceCode` on the homepage and `TechArticle` on docs pages;
- stable redirects from old VitePress paths;
- noindex for `/playground` and preview deployments to prevent duplicate/low-context search results.

### Accessibility

- WCAG 2.2 AA for the website chrome, independent of the library's documented fidelity choices;
- skip link, landmarks, logical heading order, visible focus, keyboard-complete navigation;
- search and version selector usable without pointer input;
- code editor has an explicit enter/exit interaction and does not trap Tab unexpectedly;
- global controls have labels and reset behavior;
- reduced motion and increased contrast honored;
- automated axe checks plus manual keyboard and VoiceOver passes.

### Performance budgets

- homepage ships no documentation editor code until the workbench is requested;
- Sandpack lazy-loads per example;
- static docs content uses React Server Components by default;
- no client component without a documented interaction need;
- fonts self-hosted and subset;
- generated Storybook assets cached immutably;
- initial JS and route-specific bundle budgets enforced in CI;
- Core Web Vitals measured on the homepage, component catalog, and a representative component page.

### Security

- editable examples run inside Sandpack's sandboxed iframe;
- strict Content Security Policy, tested against Sandpack requirements;
- no secrets in client bundles;
- MCP is read-only, stateless, rate-limited, input-limited, and Host/Origin validated;
- external community links use safe target/rel handling;
- dependency and license scanning remains in CI.

## 19. Vercel deployment plan

### Project configuration

- Connect `juanchavezcornejo/liquidify` to one Vercel project.
- Set the project root to the monorepo application configuration selected during the implementation spike; the preferred logical app is `apps/site`, with workspace-aware install/build commands.
- Attach `liquidify.dev` as the canonical domain and redirect `www.liquidify.dev` to it.
- Production branch: `main`.
- Enable preview deployments for pull requests.
- Use pnpm 9.15.9 and Node 22, matching the repository.

### Build pipeline

The Vercel build must run, in order:

1. frozen pnpm install;
2. token/package prerequisites needed by examples;
3. documentation catalog generation and validation;
4. docs-specific Sandpack bundle generation;
5. public Storybook build into `apps/site/public/playground`;
6. Next.js production build;
7. route/link/metadata smoke tests.

Use the existing Turbo graph so unchanged package and Storybook work can be cached.

### GitHub Pages retirement

After `liquidify.dev` passes production acceptance:

- remove `.github/workflows/deploy-docs.yml`;
- disable GitHub Pages for this repository;
- keep the general CI workflow;
- update README/docs links to `https://liquidify.dev`;
- preserve redirects where any old public URL has been shared.

Do not retire GitHub Pages until Vercel production, custom-domain HTTPS, `/playground`, and rollback behavior have all been verified.

## 20. Testing and CI gates

### Unit tests

- catalog parsers and schema validation;
- navigation/category generation;
- version resolver;
- Markdown/JSON serializers;
- global control state and URL sharing;
- MCP resource/tool handlers.

### Component tests

- docs shell keyboard behavior;
- search dialog;
- version selector;
- API table filtering and anchors;
- maturity warnings;
- copy actions;
- editable example reset/error states.

### End-to-end tests

At minimum:

1. homepage → installation → component page journey;
2. search by React component name;
3. search by SwiftUI term and reach its React mapping;
4. edit an example and observe preview change;
5. change global material settings and reset them;
6. open a stable and experimental component;
7. switch current docs to a version snapshot;
8. navigate to public Storybook and load a deep story URL;
9. retrieve `llms.txt`, page Markdown, catalog JSON, and component JSON;
10. connect an MCP inspector/client and call every public tool;
11. verify mobile navigation and keyboard-only navigation;
12. verify old VitePress URLs redirect correctly.

### Build gates

- `site:typecheck`;
- `site:test`;
- `site:build`;
- generated catalog is clean;
- docs link integrity;
- public-export/docs parity;
- no draft/placeholder public pages;
- no internal Storybook tags in the public build;
- accessibility smoke tests;
- route metadata/canonical checks;
- bundle budgets;
- Playwright Chromium/WebKit/Firefox smoke coverage for the website shell.

## 21. Phased implementation

Each phase ends with a deployable state and explicit exit criteria.

### Phase 0 — Freeze decisions and inventory content

Work:

- add a short architecture decision record for Next.js/Fumadocs/Vercel;
- define `stable` and `experimental` publication policy;
- inventory all package exports, components, pages, stories, and existing URLs;
- identify internal Storybook content that must not ship publicly;
- capture redirect mapping from every current VitePress route;
- define the catalog schema and component categories.

Exit:

- every current public export has an intended page or an explicit exclusion;
- no route or content source is ambiguous;
- VitePress remains buildable.

### Phase 1 — Scaffold the new site beside VitePress

Work:

- create `apps/site` with Next.js App Router, Fumadocs, TypeScript, and the existing workspace conventions;
- implement root layouts, metadata, fonts, basic navigation, 404, sitemap, and robots;
- establish pnpm/Turbo scripts and Vercel preview configuration;
- create tokenized site CSS without depending on unfinished website-specific Liquidify components.

Exit:

- homepage placeholder and one docs page build in CI;
- preview deployment works;
- no changes to production routing yet.

### Phase 2 — Build the catalog generator

Work:

- implement package/export/TSDoc/spec/story extraction;
- add maturity/category metadata;
- generate typed catalog, component JSON, and search records;
- add parity and drift gates;
- resolve current `panel`, `picker-radio-group`, and `toggle-checkbox` catalog mismatches explicitly.

Exit:

- every public package and component is represented exactly once;
- deliberate variants are modeled as variants, not fake standalone exports;
- generated output is deterministic and CI-enforced.

### Phase 3 — Migrate and complete documentation content

Work:

- migrate the four existing guides;
- write missing concept, framework, package, community, and AI pages;
- create the data-driven component page renderer;
- replace every draft component stub with publishable curated content;
- add explicit SwiftUI mapping and generated API sections;
- establish stable and experimental catalog groups.

Exit:

- no public page is a stub;
- every page passes content validation and link checks;
- package and component navigation is complete.

### Phase 4 — Add interactive examples and global controls

Work:

- build Sandpack package bundle pipeline;
- convert examples into typechecked source modules;
- implement editor, preview, copy, reset, and errors;
- implement the persistent global material control bar;
- build homepage material workbench from stable components;
- add performance budgets and fallback previews.

Exit:

- representative simple, controlled, and compound components edit successfully;
- examples work locally, in preview, and in production;
- failure fallback remains readable.

### Phase 5 — Integrate and sanitize public Storybook

Work:

- introduce public/internal story tags;
- exclude internal fidelity/reference/test stories from the public build;
- build Storybook under `/playground`;
- add Storybook links to component pages;
- add noindex metadata and verify deep links/assets.

Exit:

- `/playground` is public and complete for consumer-safe stories;
- no private/internal artifact is reachable;
- docs-to-story links are validated.

### Phase 6 — Versioning, search, and AI endpoints

Work:

- implement Orama search and ranking;
- implement version snapshots and selector;
- generate `llms.txt`, `llms-full.txt`, per-page Markdown, and JSON routes;
- implement the read-only MCP server and inspector tests;
- create `/ai` documentation.

Exit:

- all AI endpoints reflect the same generated catalog as human docs;
- a version snapshot can be created and navigated;
- MCP calls are deterministic, bounded, and read-only.

### Phase 7 — Community, showcase, and brand

Work:

- create the original logo/wordmark/favicon/social asset set;
- build examples, showcase, community, contributing, sponsorship, license, and brand pages;
- add GitHub issue/discussion/showcase templates;
- implement honest empty states where community content is not yet available.

Exit:

- community contribution paths work without a paid backend;
- brand assets render correctly in browser, GitHub, and social previews;
- Apple independence disclaimer is consistent.

### Phase 8 — Production hardening and cutover

Work:

- run accessibility, responsive, browser, SEO, performance, and security review;
- verify Vercel custom domain and `main` deployment behavior;
- verify every redirect and canonical URL;
- update root/package READMEs and repository metadata;
- cut production to `liquidify.dev`;
- observe the first deployment, then retire GitHub Pages/VitePress deployment.

Exit:

- all definition-of-done criteria pass;
- production and rollback are verified;
- VitePress code is removed only after content/route parity is proven.

## 22. VitePress removal checklist

When Phase 8 reaches cutover, remove:

- VitePress dependencies from the old `@liquidify/docs` package;
- `apps/docs/.vitepress/config.ts` and VitePress-specific theme files;
- the old docs package after all content has moved to `apps/site`;
- GitHub Pages assembly/deployment workflow;
- obsolete VitePress build references in Turbo, CI, release docs, and READMEs.

Preserve by migration, not deletion:

- every guide and component page with consumer value;
- canonical component slugs where sensible;
- last-updated metadata;
- search terminology;
- existing inbound links via redirects.

## 23. Principal risks and mitigations

| Risk | Mitigation |
| --- | --- |
| Generated docs repeat incorrect source contracts | Validate against public TypeScript exports, package snapshots, specs, and stories; fail on disagreement rather than choosing silently |
| Docs become a second component implementation | Render workspace packages directly; examples are imported/typechecked; no re-created CSS mock components |
| Experimental content looks stable | Separate catalog, persistent badge/warning, search ranking, version pin guidance |
| Storybook exposes internal reference material | Public/internal tags, explicit build filter, CI assertion over public `index.json` |
| Editable examples inflate every page | Lazy-load Sandpack, static fallback, route bundle budgets |
| Sandpack availability breaks docs | Keep copyable code and static preview functional without the editor runtime |
| Version snapshots multiply maintenance | Snapshot minor lines before 1.0 and major lines after 1.0; immutable generated facts; explicit support policy |
| MCP creates cost or abuse exposure | Read-only catalog, stateless transport, bounded queries, rate limits, cacheable responses, no model calls |
| Visual design implies Apple affiliation | Original identity, consistent independence disclaimer, no Apple logo/assets, careful wording |
| Migration breaks current docs | Build new app beside VitePress; content parity and redirects precede deletion |
| Vercel Hobby usage grows | Prefer static/RSC pages, static Orama search, cached JSON/Markdown, and only one lightweight MCP function |

## 24. Definition of done

The website project is complete when all of the following are true:

1. `liquidify.dev` serves the Vercel production deployment from `main` with HTTPS and canonical redirects.
2. The homepage clearly presents Liquidify as an independent project and demonstrates real stable components.
3. `@liquidify/react` is the primary product; all four packages have accurate documentation.
4. Every public stable or experimental component has a complete page generated from validated source facts.
5. Stable and experimental content is unmistakably separated.
6. Every applicable component includes an explicit SwiftUI-to-React mapping.
7. Props, types, defaults, exports, source links, and Storybook links cannot drift silently.
8. Editable examples work and degrade to readable static examples.
9. The global theme/material/tint/backdrop/accessibility controls work across previews.
10. Vite, Next.js, React Router, Astro, and plain React recipes are verified.
11. Storybook is public at `/playground` and contains no internal fidelity/reference material.
12. Current and snapshot documentation versions are navigable and link-clean.
13. Local search covers prose, exports, props, and SwiftUI aliases without a paid service.
14. `llms.txt`, `llms-full.txt`, page Markdown, catalog JSON, component JSON, and MCP are available and consistent.
15. Showcase and community contribution flows use GitHub and require no paid backend.
16. Logo, wordmark, favicon, social cards, and brand/disclaimer page are complete.
17. Accessibility, SEO, performance, security, responsive, and cross-browser gates pass.
18. README, npm-facing links, GitHub repository metadata, and website navigation point to the correct domain and repository.
19. Old VitePress URLs redirect or intentionally return a helpful 404.
20. GitHub Pages is retired only after production and rollback verification.

## 25. First implementation slice

The safest first pull request should include only:

1. the architecture decision record;
2. `apps/site` Next.js/Fumadocs scaffold;
3. root layout, homepage skeleton, docs shell, and one migrated guide;
4. Vercel preview configuration;
5. Turbo/CI scripts for typecheck, test, and build;
6. no production-domain or GitHub Pages cutover.

That slice proves the framework, monorepo resolution, Vercel build, and basic design direction before catalog generation and content migration enlarge the change surface.

## 26. Authoritative external references

- Next.js MDX: <https://nextjs.org/docs/app/guides/mdx>
- Next.js static generation/export behavior: <https://nextjs.org/docs/app/guides/static-exports>
- Fumadocs overview: <https://www.fumadocs.dev/docs>
- Fumadocs self-hosted Orama search: <https://www.fumadocs.dev/docs/headless/search/orama>
- Fumadocs AI/LLM outputs: <https://www.fumadocs.dev/docs/integrations/llms>
- Fumadocs versioning primitives: <https://www.fumadocs.dev/docs/navigation>
- Storybook static publishing: <https://storybook.js.org/docs/sharing/publish-storybook>
- Sandpack local packages: <https://sandpack.codesandbox.io/docs/guides/local-dependencies>
- Vercel custom domains: <https://vercel.com/docs/domains/working-with-domains/add-a-domain>
- MCP TypeScript SDK v1 server documentation: <https://ts.sdk.modelcontextprotocol.io/server>
