§13 
## Documentation as code.
Five documentation types — README, ADR, spec, doc-site, and a load-bearing fifth: **TSDoc on package entry points** — each with its own lifecycle. The architectural narrative lives in TSDoc rather than in `.claude/rules/` or per-directory READMEs. Code is the doc. 
### The five documentation types 
| Type | Location | Reviewer profile | Lifecycle |
| --- | --- | --- | --- |
| README | Repo root + per-published-package + ADR index + AGENT_HOOKS.md | Maintainer · consumer | Slow-changing. Updated on major release or onboarding pain. Four files total at v0.1 (§07). |
| TSDoc | packages/*/src/index.ts + every public export | Implementer · API consumer | Changes with the symbol it describes. Hook-enforced presence (§15). Carries the architectural narrative, rather than a separate .claude/rules/. |
| ADR | docs/adr/NNNN-*.md | Architect · future-you | Append-only. Records why a non-obvious decision was made. Three are locked (0001, 0002, 0003). |
| Spec | packages/*/src/components/<name>/spec.md | Spec author · reviewer | 11-section schema validated by spec_validate.py. Locked at sprint start; reopens only via §11 amendment. Source of truth for tests & docs. |
| Doc site | apps/docs/ (Vitepress) | External consumer | Embeds Storybook stories via iframe so docs and stories never drift (§11 R11). Written prose only where TSDoc cannot reach (architecture, getting started, recipes). |

### §13.2 — TSDoc as load-bearing prose 
Every symbol exported from a package's `src/index.ts` carries TSDoc. The hook `tsdoc_presence.py` denies the commit if an export lacks a leading `/** */` block; `tsdoc_syntax.py` (which invokes the `@microsoft/tsdoc` parser via a tiny Node wrapper at `scripts/checks/_tsdoc_parse.ts`) denies if the syntax is malformed. 
The expectation is not "name the parameter" — TypeScript handles that. The expectation is that the TSDoc carries the prose that consumers and future maintainers need to understand _why_ and _how_ , not _what_. Examples below. 
#### `Material` — replaces `.claude/rules/glass-layers.md`
```
export const Material = ...   // provider + shared SVG filter-host mount; L1–L3 layer contract
```

#### `Material` — replaces `.claude/rules/platform-precedence.md`
```
export const Material = ...   // TSDoc: platform is fixed to iOS (ADR-0016); no platform attribute
```

### §13.3 — CLAUDE.md · sub-80 lines 
With deterministic hooks enforcing rules and TSDoc carrying architectural narrative, CLAUDE.md collapses to the small set of facts that genuinely require agent intent. The template: 

```
A React component library that renders Apple's Liquid Glass material with
SwiftUI-grade fidelity. Solo developer. Spec-driven + TDD per the bible.

1.  /spec <name>
2.  /fetch-components-documentation <path>
3.  /fetch-{ios-ipados,macos}-design
4.  /scaffold <name>
5.  /create-component-unit-test <name>       
6.  /create-component <name>                   
7.  /create-examples <name>
8.  /create-component-integration-test <name>
9.  /check-component <name>

- Tests fail first. Implementation makes them pass. Never modify tests
  to accommodate implementation.
- The orchestrator session never reads raw HIG markdown or raw Figma
  JSON — those go through the doc-fetcher / figma-extractor subagents.
- One component per session. Spanning tasks split into multiple sessions.

- Behaviour:  source code (TSDoc on entry points carries the narrative).
- Progress:   Notion (kanban). LQ-XXX identifiers. See AGENT_HOOKS.md.
- Decisions:  docs/adr/. 0001/0002/0003 locked; era-two §24 charter in 0011–0015 (0010 retired).

It probably already is. Run `pnpm run check --stage pre-commit` locally
to see what the hooks would catch. If a rule is not in scripts/checks/
and not in TSDoc and not in an ADR, ask whether it should be written
down at all.
```

### §13.4 — The doc site 
Vitepress at `apps/docs/`. Embeds Storybook stories via iframe so the playground and the docs cannot drift. Written prose pages cover only what TSDoc cannot: 
  * Getting started · install, peer deps, zero-config (`<Theme>` / `<Material>` / `<Backdrop>` are optional, §24.4).
  * Architecture overview · the three CSS/SVG layers, the material scale, the solid fallback, SSR boundary.
  * Token reference · derived from the Style Dictionary build output.
  * Platform variants · the iOS / iPadOS / macOS contract.
  * Recipes · multi-component patterns that no single component owns.

Component pages are not written; they are _generated_ from the component's TSDoc and its embedded Storybook stories. A page that doesn't have a story to embed doesn't get a page. This is the §11 R11 anti-drift rule applied to docs. 
> The discipline · operational summary — Before writing a sentence of prose, ask: would this fit in a TSDoc block? If yes, write it there. Would it fit in a hook's error message? If yes, put it there. Is it a one-time decision that future-me will need to understand? If yes, write an ADR. Only if all three answer no does Markdown earn its place.
