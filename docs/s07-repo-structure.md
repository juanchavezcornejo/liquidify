§07 
## Repository structure.
The shape on disk. Two choices shape it: there is no per-directory README contract (TSDoc on entry points carries that load), and hooks live in `.githooks/` at the repo root rather than inside `.claude/`, because enforcement is agent-agnostic. 
### Canonical tree 
```
liquidify/
├── .githooks/                          ↳ NEW · POSIX shims · §15 · ADR-0001
│   ├── pre-commit                     
│   ├── commit-msg                     
│   └── pre-push                       
│
├── .claude/                          
│   ├── CLAUDE.md                      
│   ├── agents/                       
│   │   ├── spec-writer.md
│   │   ├── doc-fetcher.md
│   │   ├── figma-extractor.md
│   │   ├── test-author.md
│   │   ├── implementer.md
│   │   ├── visual-reviewer.md
│   │   └── verification-guard.md
│   ├── commands/                     
│   │   └── (see §08)
│   └── skills/                       
│       ├── spec-authoring/
│       ├── adr-writer/
│       └── verification-guardrail/    
│
├── .mcp.json                         
│
├── AGENT_HOOKS.md                      ↳ NEW · ~40 lines · how agents may layer on top of the git stack
│
├── scripts/                            ↳ NEW SHAPE · §15 · ADR-0001
│   ├── check.py                      
│   ├── lib/
│   │   ├── git.py                     
│   │   ├── report.py                  
│   │   └── ts_parse.py                
│   ├── checks/
│   │   ├── _base.py                   
│   │   ├── _tsdoc_parse.ts            
│   │   ├── biome_format_lint.py
│   │   ├── loc_limits.py
│   │   ├── no_default_export.py
│   │   ├── no_raster.py
│   │   ├── tsdoc_presence.py
│   │   ├── tsdoc_syntax.py
│   │   ├── no_debug_statements.py
│   │   ├── no_raw_css_units.py        
│   │   ├── token_refs_exist.py
│   │   ├── package_boundaries.py
│   │   ├── no_circular_imports.py
│   │   ├── spec_validate.py
│   │   ├── spec_lock.py
│   │   ├── component_files.py        
│   │   ├── viewport_matrix.py
│   │   ├── waapi_present.py
│   │   ├── todo_format.py
│   │   ├── branch_protection.py
│   │   ├── branch_name.py
│   │   ├── conventional_commit.py    
│   │   ├── mutation_probe.py         
│   │   ├── lockfile_drift.py
│   │   ├── generated_dirs.py
│   │   ├── secrets.py                
│   │   ├── env_files.py
│   │   ├── coverage_floor.py         
│   │   ├── force_push_denial.py
│   │   ├── typecheck.py
│   │   ├── unit_tests.py
│   │   └── visual_regression.py
│   ├── spec_validate.py              
│   ├── component_scaffold.py
│   ├── token_sync.py
│   ├── snapshot_diff.py
│   ├── ccusage_report.py
│   └── bootstrap.sh                  
│
├── packages/
│   ├── @liquidify/tokens             
│   │   ├── README.md                 
│   │   ├── src/raw/                  
│   │   └── build/                    
│   ├── @liquidify/glass              
│   │   ├── README.md                 
│   │   └── src/
│   │       ├── index.ts              
│   │       ├── Material.tsx           ← provider + shared SVG filter-host mount (was GlassRoot)
│   │       ├── Backdrop.tsx           ← perf / volatility scope
│   │       ├── GlassPrimitive.tsx
│   │       ├── useGlass.ts
│   │       ├── shape/                 ← SDF → SVG displacement-map + mask generation
│   │       └── layers/                (L1 svg-filter · L2 backdrop · L3 tint & specular — no L4)
│   ├── @liquidify/react              
│   │   ├── README.md
│   │   └── src/components/
│   │       └── <component>/        
│   │           ├── spec.md
│   │           ├── <name>.tsx
│   │           ├── <name>.test.tsx
│   │           ├── <name>.stories.tsx
│   │           └── <name>.e2e.spec.ts
│   └── (no per-directory README anywhere else)
│
├── apps/
│   ├── playground/                   
│   └── docs/                         
│
├── docs/
│   ├── adr/                          
│   │   ├── README.md                 
│   │   ├── 0001-hook-architecture.md … 0003-css-units-and-tokens.md   (locked)
│   │   └── 0004 … 0015                  (era-two charter + amendments · §19 · §24)
│   ├── LIQUID_GLASS.md               
│   ├── FOUNDATIONS.md
│   ├── COMPONENTS.md
│   ├── foundations/
│   ├── components/
│   └── resources/
│
├── tests/
│   └── regression/                   
│
├── README.md                         
├── package.json
├── pnpm-workspace.yaml
├── turbo.json
├── tsconfig.base.json
├── biome.json
├── .gitmessage                       
├── .nvmrc                            
└── .tool-versions
```

### The per-directory README contract · removed 
> **ADR** — No per-directory README contract — There is no requirement for a README.md in every "meaningful directory." Per-directory READMEs duplicate information that lives in code: a package's purpose is in its package.json description plus its entry-point TSDoc; a directory's conventions are encoded in the deterministic checkers under scripts/checks/; ownership for a solo project is implicit. Maintaining parallel prose copies of these facts is the MD-hell pattern this structure is built to avoid.
### What READMEs survive 
| Path | Purpose | Length |
| --- | --- | --- |
| README.md (repo root) | Public face of the repo. Install snippet, quick example, link to docs site, license. | ~50 lines |
| packages/@liquidify/<pkg>/README.md | npm-published; appears on the package page. What it is, install, link to docs. | ~25 lines each |
| docs/adr/README.md | One-line index of ADRs. Updated when an ADR lands. | ~30 lines |
| AGENT_HOOKS.md (repo root) | One-page guide for agent operators. Explains the git-hook stack as the source of truth and how agents may layer on top. | ~40 lines |

### Where documentation concerns live 
| Concern | Where it lives |
| --- | --- |
| .claude/rules/glass-layers.md | TSDoc on `<Material>` and each L1–L3 layer module in @liquidify/glass/src/ |
| .claude/rules/platform-precedence.md | TSDoc on `<Material>`; platform is fixed to iOS (ADR-0016), no document-root attribute |
| .claude/rules/caching-discipline.md | Folded into CLAUDE.md (sub-20-line section) |
| .claude/skills/token-conventions/SKILL.md | TSDoc on @liquidify/tokens entry point + the tokens README |
| .claude/skills/platform-variant-rules/SKILL.md | Subsumed by `<Material>` TSDoc; single iOS variant (ADR-0016) |
| .claude/skills/commit-style/SKILL.md | The commit-msg hook + the .gitmessage template |
| .claude/skills/glass-engine-internals/SKILL.md | TSDoc on useGlass, `<Material>`, the three providers (§24.4) |
| Per-directory README.md ("what lives here") | TSDoc on src/index.ts of each package |
| Per-component README.md | TSDoc on the component's default export + spec.md for spec §§1–11 |

### CLAUDE.md shrinks 
CLAUDE.md targets sub-80 lines. With deterministic hooks doing the enforcement and TSDoc carrying the architectural narrative, CLAUDE.md reduces to: project identity, the 9-step pipeline names, the handful of process rules that require agent intent (not hook enforcement), and pointers to the three durable sources (code, ADRs, Notion). See §13 for the canonical CLAUDE.md template.
