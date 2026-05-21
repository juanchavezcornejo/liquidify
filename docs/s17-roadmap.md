§17 
## Roadmap & sprints.
Twelve components, sequenced into sprints with a token-budget ceiling per sprint (§14), front-loading a validation Sprint 0 whose only purpose is to confirm the pipeline (§10) actually works end-to-end before we commit the team to it. Slipping Sprint 0 is a project-killer — Sprint 1 onwards depends on the pipeline being load-bearing. 
### Sprint 0 · validation 
| Goal | Component | Cost ceiling | Exit criteria |
| --- | --- | --- | --- |
| Prove the pipeline | Switch · the simplest possible non-trivial component, at static and dynamic tiers only | ≤ 65K orchestrator tokens | All §10 pipeline steps executed; no step skipped, including step 02a recon. /recon-init executed; docs/_recon/ populated with the 12 sample artefacts (§08.3a). <GlassRoot> mounted in the playground; the GlassRenderer singleton functional with element registry, IO viewport gate, and RAF dirty-flag loop. Cinematic tier deferred to Sprint 2 — proving the static + dynamic path is enough validation for the tier model. Switch shipped to internal beta on npm with the @liquidify/react scope, version 0.0.1-alpha.1. One regression test added (intentionally — find any small bug, write it up, fix it, demonstrate the corpus works). Cost report matches the ceiling within 10%. Onboarding runbook (§16) tested by one team member who did not author it. Post-sprint retro produces ≥ 3 ADRs (the surprises we found). |

> ⚠ Sprint 0 is a tripwire — If Sprint 0 cannot complete on budget and on time, the bet is wrong somewhere. Likely culprits, in order of frequency: glass-engine architecture is over-elaborate (revisit §04), spec contract is too rigid (revisit §11), routing matrix is wrong for our team's working style (revisit §09). The 65K Sprint 0 budget reflects the recon protocol (§08.3a) plus the GlassRenderer singleton scaffolding; if it overshoots even that, the engine architecture itself is the issue, not the pipeline.
### Subsequent sprints 
| Sprint | Components | Cost ceiling | Sprint goals beyond shipping |
| --- | --- | --- | --- |
| S1 · core controls | Button · TextField · Checkbox · all at static + dynamic tier | ≤ 240K tokens | First Opus turn (form-control category spec). Establish the tokens for --lq-control-height family. Validate platform-variant precedence (§05) on three real components. Confirm tier-negotiation downgrade paths fire correctly under prefers-reduced-motion. |
| S2 · overlays + cinematic | Modal · Popover · Tooltip · all at static + dynamic + cinematic on Modal hero path only | ≤ 320K tokens | Focus-management primitives. <GlassRoot> stress-test. First cinematic-tier deployment: the GGX specular pass on Modal's hero variant, executed in OffscreenCanvas. Validates the worker bridge, the perf probe, the silent-downgrade path. One Opus turn for overlay-category spec, one Opus turn for cinematic-tier review. |
| S3 · navigation + display | Tabs · Segmented · Card · List | ≤ 300K tokens | First component-on-component composition (Tabs containing Cards). Visual-diff regime under stress because layered glass over busy backgrounds is when the engine reveals weaknesses. Resolve ADR-0016 (RSC boundary policy) — the static tier makes this viable. |
| S4 · public RC | — | ≤ 120K tokens | No new components. Hardening: a11y audit, public docs site, semver discipline, external review by one consumer team. Resolve all ADR-pending entries (0023 tier API, 0024 perf probe, 0025 WebGPU trigger, 0026 Web Components v1.5 evaluation). Move from 0.x alpha to 0.x RC. |
| S5 · 1.0 | Final pass + 1.0 release | ≤ 80K tokens | Stabilisation. Documentation polish. Final ADRs converting all ADR-pending items to accepted or rejected. First semver-stable public release. |

### Graduation criteria for 1.0 
  1. Twelve components shipped at the `spec.md` contract; zero with status `draft` or `reviewed`.
  2. Zero ADR-pending markers in this document.
  3. Visual-snapshot suite green on Chromium-stable + WebKit-stable across all 12 components × all states (estimated ~ 240 snapshots).
  4. Public docs site live, link-check green, every Vitepress code example typechecks.
  5. One external consumer (a real product team) has integrated the library into production for ≥ four weeks without a Sev-2 issue.
  6. Token budget for S5 is met within 10%; weekly tier-share is within ±3pp of the 80/15/5 target.
  7. The regression corpus has ≥ 15 entries — i.e., we have actually been finding bugs and turning them into permanent witnesses.
