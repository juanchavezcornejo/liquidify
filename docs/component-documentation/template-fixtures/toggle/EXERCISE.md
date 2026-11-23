# Toggle template authoring exercise

Completed in `/tmp/liquidify-template-authoring-exercise` using the requested library-owned skill at `/Users/juan/Projects/liquidify/skills/liquidify-component-docs/SKILL.md`.

The authored template explains controlled boolean state, visible naming, keyboard behavior, application-owned persistence and feedback, generated API facts, supported presentation choices, and public-token customization. It remains **draft**. No editorial review receipt was recorded.

## Deliverables

- `docs/components/toggle/documentation/template.json`
- `docs/components/toggle/documentation/examples/controlled.tsx`
- `docs/components/toggle/documentation/examples/presentations.tsx`
- `docs/components/toggle/documentation/examples/layout.css`
- Resolved package bundle: `packages/@liquidify/react/dist/documentation/templates/toggle.json`
- Compiled examples: `.cache/documentation-templates/toggle/controlled/index.html` and `.cache/documentation-templates/toggle/presentations/index.html`
- Evidence hashes: `results/artifact-summary.json`

The final TSX sources use the documented `@liquidify/react/toggle` package subpath. No root-import workaround remains in the authored examples.

## Inputs inspected

Read the maintained `templates.md`, `template.schema.json`, `template.types.d.ts`, `writing.md`, and `figures.md`, plus the small template example and Button template. Inspected the emitted `dist/components/toggle/toggle.d.ts` callable, Toggle implementation, checkbox face implementation, generated Toggle metadata, public token CSS, and relevant existing tests for naming, state ownership, disabled behavior, keyboard activation, variants, tint, and label forwarding.

Matching artifact copies were made from `/Users/juan/Projects/liquidify/packages`. The artifact context verified runtime and dependency hashes before compilation and validation. Node was `v26.0.0`; package metadata identifies `@liquidify/react` version `0.0.0`. Installed dependency directories were reused through read-only symlinks. No dependency installation was run.

## Checks completed

| Check | Result | Evidence |
| --- | --- | --- |
| Maintained scaffold command | Passed; created the isolated Toggle draft | `results/scaffold.log` |
| Maintained example compiler, final documented subpath imports | Passed; both TSX modules type-checked and bundled | `results/examples.log` |
| Maintained source/bundle validation | Passed for one Toggle template; only editorial review remains pending | `results/validate.log` |
| Maintained template-only build | Passed in the isolated workspace | `results/build.log` |
| Maintained readiness report with `--check` | 57-component inventory, scope 1, draft 1, ready 0; one expected editorial-review diagnostic | `results/readiness.log` |
| Chromium smoke checks | **15 passed, 0 failed**, no page errors; Chromium `151.0.7922.34` | `results/browser-checks.json` |

The browser checks exercised pointer activation, Space and Enter on the controlled switch; text-only names and controlled activation for checkbox and button presentations; supported size/tint values; and native disabled state. They ran in both light and dark themes. The smoke script is `check-examples.mjs`. It starts a loopback server and closes it at completion.

Four smoke screenshots were generated and inspected: `results/controlled-light.png`, `results/controlled-dark.png`, `results/presentations-light.png`, and `results/presentations-dark.png`. Labels and example layouts were visible without clipping at 720 by 440. These are debugging screenshots of the interaction checks, not authored figures or production capture receipts.

No full website preview, full rendered-page heading audit, accessibility scanner, browser matrix, or library unit suite was run. Existing tests were read as implementation evidence, not represented as newly passing tests. No named editorial review is claimed.

## Obstacles and outcomes

1. **Documented subpath imports initially failed compilation.** The generated Toggle import is `@liquidify/react/toggle`, but the original template compiler mapped `@liquidify/react/*` to `dist/*.d.ts`; the real export points to `dist/entries/toggle.d.ts`. Both example sources failed with TS2307. The exact failing sources and log are preserved in `results/subpath-repro/`. The parent task fixed the maintained compiler to derive paths from package exports. After copying that confirmed fix into this isolated workspace, the original subpath sources passed compilation, validation, build, and browser checks. An interim root-import compile passed, but it was not accepted as the final solution; its log is retained only as `results/root-import-workaround-examples.log`.

2. **Some generated declaration prose is less accurate than the callable and implementation.** The children remark says `aria-label` or `aria-labelledby` is always required even with children, while both are optional in the callable and meaningful plain text children name the button and checkbox examples in the browser. The labelProps comment describes the button variant only, while checkbox forwards it too. The tint prose mentions a system-blue button default, while implementation resolves the non-checkbox default to green. The authored guidance separates naming responsibility from TypeScript optionality and uses explicit tint values in its comparison example. These existing library prose inconsistencies were not edited by this exercise and can still appear in generated full-contract descriptions.

3. **Isolation requires repository-shaped inputs.** The documented commands assume a library root containing package artifacts, source evidence, schema files, metadata, and installed dependencies. The exercise copied those inputs and kept every generated output under the temporary root. There was no schema or renderer capability gap for the requested teaching structure.

4. **The sandbox initially blocked the local preview server.** The browser attempt failed with `listen EPERM` on loopback; `results/browser-sandbox-block.log` preserves that environment failure. The same isolated smoke script then ran successfully with approved loopback/browser execution. No browser-check failure remains.

## Deliberate pending work and scope

Figures were omitted because the live examples convey the requested behavior directly; there are no missing required figures. English is the authored source. No localized content was authored or marked reviewed. Full rendered-page editorial review remains pending and is the sole readiness diagnostic.

This exercise did not edit either active repository, the installed skill, any renderer, package manifests, or public routes. It did not run shared builds, broad website synchronization, publication, or route promotion. The parent-owned compiler fix is separate from the exercise's isolated writes.

To reproduce the successful content gates inside this directory:

```sh
node scripts/documentation/dispatch.mjs examples --template toggle
node scripts/documentation/dispatch.mjs validate --template toggle
node scripts/documentation/dispatch.mjs build --template toggle
node scripts/documentation/dispatch.mjs report --template toggle --check
node check-examples.mjs
```

Do not run `docs:review` until the actual rendered template and its complete relevant outputs have been reviewed.
