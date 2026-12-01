# Component documentation

The library owns authoring JSON, examples, assets, schemas and technical evidence. The website owns presentation and consumes built package artifacts. Do not hand-edit dist, vendor, generated MDX or exported JSON.

Use [Template authoring](templates.md) for new component content. Its primary source is `docs/components/<slug>/documentation/template.json`, using template format 4. It supports the approved Button presentation, flexible middle topics, rich content and generated references. Property selections may explain facts; token selections contain only names. Generated technical facts cannot be overridden.

Button uses that template for its official page, portable Markdown, search and resource links. Its previous MDX, curated JSON, v2 source and comparison routes have been removed. The existing `@liquidify/react/documentation/button.json` import aliases its current template bundle. Other components keep their existing legacy sources until separately migrated; do not replace them during unrelated authoring.

## Authoring and validation

Follow **scaffold → author JSON/examples/assets → validate and preview → review → explicitly register**. The complete command guide is in [templates.md](templates.md).

```sh
pnpm docs:scaffold --template <slug>
pnpm docs:examples --template <slug>
pnpm docs:validate --template <slug>
pnpm docs:build
pnpm docs:check:exports <slug>
pnpm docs:check:exports --all --json
pnpm docs:readiness --template --all --check
```

The declared inventory includes all 50 public React component records and their linked members, including root-only imports. The mixed documentation index is version 3 and identifies each record's bundle format/version. All-component commands respect canonical format ownership; they do not recreate a migrated component's deleted v2 source. Commands without template mode continue supporting unconverted legacy documents.

The export checker is deterministic and read-only. It rejects malformed formats, protected overrides, unresolved references, broken exports, unsafe paths, stale facts and damaged assets. Package-only checks use the shipped validator without the authoring repository. Draft diagnostics remain explicit; `--require-ready` additionally rejects incomplete pages. Automated checks do not certify arbitrary prose or perform editorial review.

Read [Writing](writing.md) and [Figures](figures.md). Actual callable contracts, including overloads and forwarded refs, own property facts. Matching shipped token artifacts own names, units and themed values. An accessible name does not make `aria-label` universally required.

## Website delivery and review

Sync built packages into the website, then run `sync:component-documentation`, `sync:component-template` and `pnpm exec fumadocs-mdx`. Unregistered templates preview at `/en/design-preview/component-template/<slug>`; the website's explicit registration list assigns official destinations. Authoring and a successful build never promote a page automatically. Button is registered at `/en/docs/building-blocks/components/button`, and its retired previews return HTTP 404.

Registration and review status are independent. Button's approved retained figures stay visible with pending capture provenance; editorial review also remains pending. Do not recapture them or fabricate receipts merely to clear diagnostics. English is authoritative and Spanish/French remain pending.

A named review binds prose, examples, figure definitions and evidence. Source or runtime changes invalidate stale review. Release validation requires the complete declared inventory to be ready and performs no publication. Historical v1/v2 snapshot readers and compatibility-only fixtures remain supported. Package versions are unchanged. The compound-family API migration is described in [Component families](../../scripts/metadata/guidance/component-families.md).

Start with the single [component documentation skill](../../skills/liquidify-component-docs/SKILL.md). It researches actual Liquidify evidence and relevant official Apple sections, authors JSON/examples/useful figures, then validates and shows a draft preview. [Source evidence](research.md) describes generated Apple references, section review and pending-state checks. Final editorial approval and website registration remain separate.
