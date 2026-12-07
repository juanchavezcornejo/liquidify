# Readable API references

The compiler contract and the display label serve different purposes. Author property selections and explanatory notes in template JSON. Never transcribe or override types, display values, required flags, defaults, or callable evidence.

## Generation

The exported callable contract remains authoritative, including native, anchor, slotted, single-line, multiline, and controlled/uncontrolled forms. Bundle v4 retains exact `type` and adds generated `displayTypes`. Source JSON stays v3. The compiler resolves callable aliases at their original declaration locations; `api-type-evidence.json` ships those classifications with package artifact fingerprints. The standalone parser/checker is shipped for offline validation and is not imported into the browser.

Parse TypeScript structure rather than splitting on pipes. Flatten only top-level unions and unwrap redundant grouping; deduplicate in stable order. Remove top-level undefined only when the property can be omitted. Preserve explicit undefined on required properties, null, nested unions, objects, tuples, intersections, generic arguments, and meaningful named types. Collapse both boolean literals to boolean; do not confuse string literals with booleans. Direct function signatures, callable aliases, and overloads display as function. Mixed callable/object types retain their identity.

Omit a top-level `readonly` modifier from array and tuple display values: `readonly DialogAction[]` displays as `DialogAction[]`. Preserve the exact readonly contract for compilation, and preserve nested readonly members, quoted literals, and other operators such as `keyof`. The deterministic gate rejects labels that retain this collection modifier.

Render each generated alternative in Code, with top-level union separators outside. Markdown uses the same values. Keep unknown defaults empty and show the required marker only for universally required properties. Explain conditional requirements directly in notes, for example: Required when as="a". Never render internal branches as properties or detail payloads.

Examples: `(undefined | "button") | ("a")` becomes `"button" | "a"`; `(() => void) | undefined` becomes `function`; `(false | undefined) | (true)` becomes `boolean`. Do not change a component API merely to simplify its documentation label.

Keep property descriptions to one or two sentences. Add a third when it explains a consequence such as loss of focus or a rejected value. Give optional scalar settings their effective default when omission and explicitly passing that value have equivalent behavior. Describe controlled and uncontrolled modes when omission selects a different owner or behavior.

Use a multiline `@defaultValue` list for conditional defaults. Write one `- condition → result` line for each mode, including modes with the same result. The official table presents these as individual list items. A bare `undefined` default produces an empty cell. A quoted string value such as `"undefined"` and descriptions of meaningful omission remain intact.

## Deterministic checks

```sh
pnpm docs:check:api Button
pnpm docs:check:api --all --json
pnpm docs:check:api --package /path/to/react --all
pnpm docs:check:exports --all
```

These commands are read-only. The API command compares each selected property with callable metadata and regenerates display values using shipped semantic evidence. It reports component, property, actual output, and expected output, and fails for unknown properties, protected overrides, branch details, missing/stale labels, malformed types, and artifact mismatches. Unauthored components are reported separately. Export checks additionally validate schemas, source equality, fingerprints, examples, assets, and readiness. CI, packed-package checks, and website sync invoke these gates; website tests compare rendered code nodes and Markdown cells to the same bundle.

## Lessons for future authoring skills

Use [liquidify-api-quality](../../skills/liquidify-api-quality/SKILL.md) to audit a component's contract and generated references, then apply fixes when requested. These maintained rules remain the source of truth for the skill.

- Preserve precise contracts for compilation; generate readable labels for humans.
- Optionality belongs in requirement metadata, not repeated undefined labels.
- Parse syntax structurally: regex union splitting destroys callbacks and nested types.
- Resolve callable aliases semantically; names ending in Handler are not proof.
- Keep formatting upstream so every JSON consumer agrees.
- Review callback payload explanations and conditional usage in prose/examples; the compact function label is not a complete signature.
- Deterministic checks establish traceability and formatting, not editorial accuracy or approval.

## Verification of this migration

On November 22, 2026: 62 library documentation/package regression tests, 31 MCP tests, 300 Button/TextField/Dialog runtime tests, 9 website consumer tests, and 181 website unit tests passed. React, MCP, and website typechecks passed. Source/package export validation, the new API checker, and deterministic metadata regeneration passed. The production website build passed.

Chromium and WebKit passed 108 browser checks covering light/dark themes, 390/1024/1440px widths, 200% text, API/Markdown consistency, existing controls, interactions, and canonical/retired routes. All 25 example source files and 16 figure assets were preserved, as were exact property contracts, defaults, requirements, selection order, sections, tokens, and review status.

TextField and Dialog package documentation aliases now target their current templates with explicit user approval. Historical readers and fixtures remain. Template adoption remains 3 drafts, 54 not authored, and 0 ready. No package version or approval receipt changed.

The unrelated website styling gate still reports four pre-existing token overrides in `components/preview-styles/inline.css` (lines 4, 5, 12, 13). Missing package/MCP build artifacts encountered during verification were rebuilt through the normal generators; their checks subsequently passed.

A property declaration may use `@referenceType` to identify the public type that explains its fields. The compiler resolves the name in the declaration’s scope. The compact label and expandable details are generated together, while the original callable property type still controls assignability. Native forwarding aliases show their React element signature. Object fields and callback signatures come from the named declaration, including consumer guidance in each field’s JSDoc. Conditional label requirements stay in the component’s public prop union and in the relevant field descriptions.
