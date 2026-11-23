# API quality maintenance and authoring backlog

This plan records the P3 documentation and maintenance decisions from November
22, 2026. It does not make pending component templates authored or reviewed.

## Compiler contracts and readable references

Follow [Readable API references](api-references.md). Exact callable contracts
remain authoritative for compilation. JSON, website tables, and portable
Markdown consume the same structural `displayTypes` output. Optional undefined
and redundant top-level grouping disappear from labels; internal branches stay
available for validation and never become human-facing property/detail rows.
Preserve native, polymorphic, callback, readonly, null, and required-undefined
contracts. Do not broaden a component's types to shorten its reference table.

Add extractor/formatter regressions to the existing library test suites when
new contracts expose a defect. Rebuild upstream, validate all package API and
export bundles, then synchronize the consumer through its generators. Do not
patch vendored output or transcribe generated facts into authored overrides.

## Compatible integration decisions

- Form is a layout group. Native submission, validation, reset, and serialized
  values remain application-owned; native TextField/TextEditor names do not
  imply that every other control supplies a public field name or hidden input.
- Preserve accepted controlled/default prop pairs and document controlled
  precedence where those pairs are supported. Existing exclusive state unions
  stay exclusive. A broad tightening is a separate compatibility migration.
- ProgressIndicator children are visible content, not an automatic accessible
  name. Use an explicit root label or caller-owned labelled element.
- Label's `as` changes its inner primitive title. Its surrounding spans and
  outer-span ref remain fixed. Recommend phrasing content without silently
  removing currently accepted TextElement values.
- ShareLink's current `onShare(item)` covers both native-share completion and
  the lack-of-Web-Share fallback. A distinct result/status callback, file
  sharing, and consumer-exception separation require a separate API proposal.

## Authoring sequence

There are three authored templates and 54 unauthored entries in the current
catalog. Missing templates are an authoring backlog, not 54 API defects. Keep
the current routes, figures, locales, package versions, and draft/review status.
Use the component documentation workflow for each explicitly selected batch.

| Batch | Safe-use guidance to establish first | Required evidence before review |
| --- | --- | --- |
| Stateful controls | Controlled ownership, finite numeric domains, gesture cancellation, keyboard paths, native form boundaries, refs, DatePicker action labels and formatting-only alternate calendars | Callable compilation, focused interactions, real browser direction/resize/capture checks, validated examples |
| Overlays and actions | Trigger shape, accessible names/descriptions, modal isolation, dismissal reasons/focus return, numeric timing/detent policies, childless disclosure and share fallback | Portal/focus browser checks, current narrow-host measurements, positive/negative contract fixtures, runnable compositions |
| Layout and navigation | Independent state axes, concrete prop/ref targets, sidebar/RTL geometry, retained IDs versus remounted cells, public compound exports | Family-specific plan, lifecycle/focus tests, nested-shell geometry, actual root/subpath exports |
| Presentation | Gauge range normalization, explicit progress naming, EmptyState semantic heading levels, Label composition, unchanged typography | Numeric tests, semantic naming tests, both-theme browser appearance comparison |

For every component: inspect its current public callable; research supported
design concepts; author explanations, runnable examples, and useful figures;
validate against matching package artifacts; preview and review separately.
Passing generation, typechecks, or browser tests does not grant editorial
approval. Defaults that cannot be proven remain unknown. Do not introduce
capabilities, route migrations, translations, or release claims to fill a gap.

## Measurements and later design work

Keep measurement separate from a decision to change behavior. RTL, interrupted
gestures, narrow Dialog hosts, and plain primitives' glass-engine participation
need reproducible observations. Preserve intentional engine/provider/host
lifecycle unless profiling and an explicit design decision justify a change.
Record the fixture, browser, input size, timing method, and limits of any
performance claim. Shared-host persistence in the no-provider path is an
intentional document-lifetime policy, not evidence of a leak by itself.

Narrow Dialog fitting, different popup focus-return policies, stricter state
unions, Label wrapper restructuring, and automatic rich progress-label linkage
can change interaction, compatibility, or layout. Keep their current policies
or obtain a concrete decision before implementing those changes.
