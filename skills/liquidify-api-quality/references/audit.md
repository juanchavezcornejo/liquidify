# Audit and findings

## Establish matching evidence

Resolve the component through `pnpm docs:inspect <name-or-slug>` and the declared public inventory. Use the returned source and import path, including root-only exports. Inspect the callable exported symbol, not just a conveniently named `Props` interface: unions, overloads, forwarded refs, native attributes, and polymorphic forms may supply the rest of the contract.

Read implementation, declarations, component tests, relevant styles/dependencies, example sources, metadata, and the current documentation bundle together. Check artifact fingerprints and package versions before comparing them. Missing artifacts are an audit limitation; never silently regenerate them during an audit. For package-only work, validate the supplied package and state which implementation evidence is unavailable.

Use read-only checks where artifacts exist:

```sh
pnpm docs:inspect Button
pnpm docs:check:api button --json
pnpm docs:check:exports button --json
# Validate a supplied built package without requiring its sibling source checkout:
pnpm docs:check:api button --package /path/to/react --json
pnpm docs:check:exports button --package /path/to/react --json
```

For export checking, matching tokens, motion, and glass artifacts must be siblings of the React package. `--all` reports the declared inventory; unauthored templates and pending reviews are gaps, not automatically defects. Do not run scaffold, build, sync, capture, review, install, formatting, or receipt-producing example commands during an audit. Additional tests are suitable only after verifying their outputs stay in temporary/cache locations and do not change author work or owned generated outputs.

## Locate the problem

| Layer | Evidence to compare | Questions that matter |
| --- | --- | --- |
| Contract and runtime | Exported signatures, implementation, tests, consumers | Do accepted combinations work? Do defaults, event payloads, refs, controlled state, native semantics, and keyboard/focus behavior match the contract? Does a proposed simplification break supported usage? |
| Extraction and generation | Callable metadata, semantic evidence, generated bundle, shared formatter | Were any signatures lost? Are required flags and defaults supported across the applicable forms? Are labels derived structurally and consistently? |
| Documentation and consumer | Primary JSON, runnable examples, rendered table, portable Markdown | Do notes accurately explain restrictions and application responsibilities? Do page and Markdown use the same generated values? Is a missing explanation being mistaken for a code defect? |

Use the maintained `docs/component-documentation/api-references.md` for exact label rules. In particular, a readable `function` or `DialogAction[]` label does not justify weakening callback or readonly compiler contracts. A conditional requirement is not universal, and accessible-name guidance does not make `aria-label` universally required. Unknown defaults remain unknown.

For missing templates, inspect the component and available legacy documentation, report which display checks were unavailable, and propose authoring only when relevant. Do not declare a component undocumented solely because it has no new-format template.

## Return a reviewable audit

For each confirmed finding, include severity, affected layer, source location or reproducible check, observed behavior, proposed correction, compatibility impact, and the regression test that would establish the fix. Use priority according to developer impact; cosmetic label defects are not runtime failures. Keep design preferences and evidence gaps separate from confirmed defects.

Summarize passing checks and limitations. Report “no confirmed defects” when appropriate; previously observed Button, TextField, and Dialog issues may already be fixed. Do not present remembered failures as current evidence. End with the concrete proposed scope, without modifying files or marking review status.

## Check the rendered API reference

- Compare optionality and defaults with every applicable public branch. Show an optional `id` as optional `string`. Describe generated IDs only when the implementation supplies them. Show `defaultValue` as optional wherever omission is supported and preserve controlled and uncontrolled restrictions.
- Check the reader-facing order independently of the default. In EmptyState’s API reference, list `headingAs` from `h1` through `h6` and verify the default against the shipped component. Display `aria-invalid` as `boolean`, `"false"`, `"true"`, `"grammar"`, `"spelling"`.
- Render identifiers, literals and expressions in API notes with Liquidify Code. Put each branch on its own line. In the following rendered example, the keywords and arrow are plain text.

  if `currentValueLabel ≠ blank` → `currentValueLabel`  
  else `aria-valuetext`

- Keep longer walkthroughs in the main sections. Named types such as `DatePickerLabels` get always-visible headings under their own names, retaining existing anchors.
- On multi-component pages, check that the family tab bar and panels fill the parent. Tabs share the width equally when labels fit. On narrow screens, confirm every label stays readable and reachable. Verify keyboard selection, direct prop links (including a prop in an inactive panel) and browser Back.
