export const meta = {
  name: 'overnight-components',
  description: 'Autonomous overnight batch: fix Slider/Toggle/Segmented/Button + build Stepper/TextField/Progress, then the overlay family (Picker/Pop-up/Menu) gated on first building a shared popover primitive. Serial (one simulator), per-component committed, resumable.',
  whenToUse: 'Unattended overnight build/fix of the iOS-26 control set against the authentic demo-app simulator reference (ADR-0027).',
  phases: [
    { title: 'Fix', detail: 'Slider, Toggle, Segmented, Button — capture → grade → polish → verify (specs locked)' },
    { title: 'Build', detail: 'Stepper, Text Field, Progress Indicator — full pipeline' },
    { title: 'Overlay', detail: 'popover primitive (gated) → Picker, Pop-up Button, Menu' },
    { title: 'Review', detail: 'completeness critic over the whole batch' },
  ],
}

// One simulator = one idb driver, and styles.css + the barrel are shared, so the
// whole batch is SERIAL. Thoroughness lives inside each component (multi-round
// grade + an independent adversarial parity audit), not in cross-component
// parallelism. Read-only on the demo-app (ADR-0027). Resumable via runId.

const PREAMBLE = `Load and obey the \`component-agent-preamble\` skill: tokens-only CSS (ADR-0003/0025);
mirror the Toggle exemplar; keep ALL checkers green (\`pnpm run check --stage pre-commit\`); TDD ordering;
stage only the listed files (never git add -A); spec.md + spec.lock git-tracked; Conventional Commit
\`type(scope): desc · LQ-NNN\`, subject <=72, Mutation-Probe trailer when a test file is staged,
Co-Authored-By + Claude-Session trailers; never push. The authentic reference is the demo-app on the
iOS simulator via scripts/sim (READ-ONLY on demo-app; ADR-0027). Verify access once with
\`node scripts/sim/smoke.mjs --no-build\`. Drive the sim ONLY through scripts/sim/drive.mjs — one sim,
serial; on a repeated failed tap, report it rather than thrashing.`

const STR = { type: 'string' }
const BOOL = { type: 'boolean' }
const STRARR = { type: 'array', items: STR }
const CAPTURE = { type: 'object', additionalProperties: false, required: ['written', 'summary'], properties: { written: BOOL, path: STR, sections: STRARR, summary: STR } }
const BRIEF = { type: 'object', additionalProperties: false, required: ['written', 'summary'], properties: { written: BOOL, path: STR, summary: STR } }
const SPEC = { type: 'object', additionalProperties: false, required: ['specValid', 'locked', 'tracked', 'notes'], properties: { specValid: BOOL, locked: BOOL, tracked: BOOL, notes: STR } }
const IMPL = { type: 'object', additionalProperties: false, required: ['unitTestsGreen', 'typecheckGreen', 'checkersGreen', 'committed', 'notes'], properties: { unitTestsGreen: BOOL, typecheckGreen: BOOL, checkersGreen: BOOL, committed: BOOL, notes: STR } }
const ISSUE = { type: 'object', additionalProperties: false, required: ['cell', 'nature', 'fix'], properties: { cell: STR, nature: { type: 'string', enum: ['layout', 'colour', 'geometry', 'material', 'motion', 'artefact', 'missing'] }, fix: STR } }
const GRADE = { type: 'object', additionalProperties: false, required: ['score', 'accurate', 'issues'], properties: { score: { type: 'number' }, accurate: BOOL, issues: { type: 'array', items: ISSUE } } }
const AUDIT = { type: 'object', additionalProperties: false, required: ['parityConfirmed', 'residualIssues'], properties: { parityConfirmed: BOOL, residualIssues: STRARR } }
const VERIFY = { type: 'object', additionalProperties: false, required: ['prePushGreen', 'baselinesCommitted', 'findings'], properties: { prePushGreen: BOOL, baselinesCommitted: BOOL, findings: STRARR } }

// liquidify kebab name -> demo-app row label (the navigate target + <Label>Demo.swift)
const FIX = [
  { name: 'slider', label: 'Slider' },
  { name: 'toggle', label: 'Toggle' },
  { name: 'segmented', label: 'Segmented Control' },
  { name: 'button', label: 'Button' },
]
const BUILD = [
  { name: 'stepper', label: 'Stepper' },
  { name: 'text-field', label: 'Text Field' },
  { name: 'progress-indicator', label: 'Progress Indicator' },
]
const OVERLAY = [
  { name: 'picker', label: 'Picker' },
  { name: 'pop-up-button', label: 'Pop-up Button' },
  { name: 'menu', label: 'Menu' },
]
const MAX_ROUNDS = 3

async function safe(fn, name) {
  try { return await fn() } catch (e) { log(`${name}: ERROR ${e?.message ?? e}`); return { name, status: 'error', error: String(e?.message ?? e) } }
}

function capture(name, label, ph) {
  return agent(
    `${PREAMBLE}\n\nCapture the authentic reference for "${label}" (liquidify name: ${name}) from the demo-app.
Via scripts/sim/drive.mjs run the LIGHT and DARK passes on a diagonal background: set theme, navigate "${label}",
and screenshot each section/example into refs/sim/${name}/{light,dark}/. Locate and read the matching
~/Projects/demo-app/Sources/Screens/**/*Demo.swift (the "${label}" screen) + VariantGrid.swift for the exact
naming surface. Write tmp/refs/${name}/sim-brief.md: verbatim sections/examples, naming surface (props/sizes/
tints/states identifiers), frame-cited render + motion notes, and proposed STORY_SECTION_VOCAB sections.
Report written/path/sections/summary.`,
    { agentType: 'simulator-reference', phase: ph, label: `capture:${name}`, schema: CAPTURE },
  )
}

async function gradeAndFix(name, ph) {
  let grade = null
  for (let r = 1; r <= MAX_ROUNDS; r++) {
    grade = await agent(
      `${PREAMBLE}\n\nRound ${r}/${MAX_ROUNDS}: render ${name} (\`pnpm component:shots ${name}\` -> refs/out/${name}/)
and grade EACH cell vs refs/sim/${name}/{light,dark} as cross-engine PERCEPTUAL PARITY (geometry / colour /
material blur+refraction / motion), NOT a pixel-diff (ADR-0027). Score 0-10; accurate only at >=9 with no major issue.`,
      { agentType: 'visual-reviewer', phase: ph, label: `grade:${name}:r${r}`, schema: GRADE },
    )
    log(`${name} grade r${r}: ${grade?.score ?? '?'}/10, ${grade?.issues?.length ?? 0} issue(s)`)
    if (!grade || grade.accurate || (grade.issues?.length ?? 0) === 0) break
    if (r === MAX_ROUNDS) break
    await agent(
      `${PREAMBLE}\n\nApply ONLY these visual fixes to ${name} (token-level; do NOT edit spec.md/spec.lock if present —
locked; keep ALL unit tests + checkers green; then commit the polish): ${JSON.stringify(grade.issues)}`,
      { agentType: 'implementer', phase: ph, label: `polish:${name}:r${r}`, schema: IMPL },
    )
  }
  return grade
}

function audit(name, ph) {
  return agent(
    `${PREAMBLE}\n\nAdversarial parity audit for ${name}: INDEPENDENTLY compare refs/out/${name}/ vs refs/sim/${name}/.
Be skeptical — set parityConfirmed:false if ANY cell is uncertain or any major geometry/colour/material gap remains.
List residualIssues.`,
    { agentType: 'visual-reviewer', phase: ph, label: `audit:${name}`, schema: AUDIT },
  )
}

function verify(name, ph) {
  return agent(
    `${PREAMBLE}\n\nFinalise ${name}: generate + commit the Playwright visual baselines
(\`pnpm --filter @liquidify/react e2e --update-snapshots\` for ${name}), regenerate coverage, and run
\`pnpm run check --stage pre-push --strict\` until it exits 0. Do NOT push. Report prePushGreen, baselinesCommitted, findings.`,
    { agentType: 'general-purpose', phase: ph, label: `verify:${name}`, schema: VERIFY },
  )
}

async function fixComponent(c) {
  const ph = 'Fix'
  const cap = await capture(c.name, c.label, ph)
  const grade = await gradeAndFix(c.name, ph)
  const aud = await audit(c.name, ph)
  const ver = await verify(c.name, ph)
  return { name: c.name, action: 'fix', captured: !!cap?.written, score: grade?.score ?? null, parity: !!aud?.parityConfirmed, prePush: !!ver?.prePushGreen, residual: aud?.residualIssues ?? [] }
}

async function buildComponent(c, ph = 'Build', extra = '') {
  const cap = await capture(c.name, c.label, ph)
  await agent(
    `${PREAMBLE}\n\nUsing refs/sim/${c.name}/ (primary render truth) + tmp/refs/${c.name}/sim-brief.md + the demo-app
Swift source + the doc-fetcher bundle (prop/colour/a11y names), synthesise tmp/refs/${c.name}/understand.md including
the SwiftUI->React API map. HIG is the design-intent authority (ADR-0005/0027). Read-only on source.`,
    { agentType: 'component-researcher', phase: ph, label: `understand:${c.name}`, schema: BRIEF },
  )
  const spec = await agent(
    `${PREAMBLE}\n\nAuthor packages/@liquidify/react/src/components/${c.name}/spec.md from understand.md + sim-brief.md —
the EXACT 11 H2 sections (load the \`spec-authoring\` skill) with the \`### SwiftUI -> React prop map\` H3 under Variants.
Run \`python3 scripts/check.py --stage pre-commit --paths packages/@liquidify/react/src/components/${c.name}/spec.md\`
until spec_validate is green, lock with \`python3 scripts/spec_lock.py ${c.name}\`, and git add spec.md + spec.lock.
${extra} Report specValid/locked/tracked.`,
    { agentType: 'spec-writer', phase: ph, label: `spec:${c.name}`, schema: SPEC },
  )
  if (!spec?.specValid) { log(`${c.name}: spec not valid — stopping this component`); return { name: c.name, action: 'build', status: 'spec-failed', notes: spec?.notes ?? '' } }
  const impl = await agent(
    `${PREAMBLE}\n\nImplement ${c.name} against the locked spec, scaffolding from the Toggle exemplar. TDD: land the
failing ${c.name}.test.tsx + a stub in one commit (the mutation probe is removed first), then iterate ${c.name}.tsx to
green; author ${c.name}.stories.tsx (StorySections from sim-brief, vocab-bound) + ${c.name}.e2e.spec.ts. ${extra}
Run typecheck + unit tests + \`pnpm run check --stage pre-commit\` until all green; commit at TDD checkpoints.
Report the four green booleans + committed.`,
    { agentType: 'implementer', phase: ph, label: `implement:${c.name}`, schema: IMPL },
  )
  if (!impl?.unitTestsGreen || !impl?.checkersGreen) { log(`${c.name}: impl not green — stopping this component`); return { name: c.name, action: 'build', status: 'impl-failed', notes: impl?.notes ?? '' } }
  const grade = await gradeAndFix(c.name, ph)
  const aud = await audit(c.name, ph)
  const ver = await verify(c.name, ph)
  return { name: c.name, action: 'build', captured: !!cap?.written, score: grade?.score ?? null, parity: !!aud?.parityConfirmed, prePush: !!ver?.prePushGreen, residual: aud?.residualIssues ?? [] }
}

async function overlayPhase() {
  const ph = 'Overlay'
  // 1. Capture the trio references first (serial; the primitive design needs them).
  for (const c of OVERLAY) await safe(() => capture(c.name, c.label, ph), `capture:${c.name}`)
  // 2. Research the shared overlay presentation.
  await agent(
    `${PREAMBLE}\n\nStudy the demo-app Menu / Picker / Pop-up Button presentation (refs/sim/* + the *Demo.swift source)
plus the WAI-ARIA menu/listbox/dialog patterns. Write tmp/refs/_overlay/understand.md specifying a SHARED popover/overlay
primitive: portal mount, positioning/anchoring, focus trap + restore, dismiss on outside-click/Escape, glass surface via
useGlass, tokens-only, full ARIA wiring. Read-only.`,
    { agentType: 'component-researcher', phase: ph, label: 'understand:_overlay', schema: BRIEF },
  )
  // 3. Build the primitive — GATED. No primitive, no trio (don't fake per-component overlays).
  const prim = await agent(
    `${PREAMBLE}\n\nBuild a shared, accessible popover/overlay primitive under packages/@liquidify/react/src/ (e.g. src/overlay/)
per tmp/refs/_overlay/understand.md: portal-based, tokens-only, glass surface, focus trap + restore, dismiss on
outside-click/Escape, ARIA wiring, exported from the barrel. TDD: tests first (probe removed first), iterate to green.
Run typecheck + unit tests + \`pnpm run check --stage pre-commit\` until green; commit. Report the four booleans.
If the primitive cannot be completed SAFELY tonight, report checkersGreen:false with a clear note — do NOT commit a partial/unsafe primitive.`,
    { agentType: 'implementer', phase: ph, label: 'build:_overlay-primitive', schema: IMPL },
  )
  if (!prim?.unitTestsGreen || !prim?.checkersGreen) {
    log(`overlay primitive NOT green — Picker/Pop-up Button/Menu BLOCKED. ${prim?.notes ?? ''}`)
    return OVERLAY.map((c) => ({ name: c.name, action: 'build', status: 'blocked-overlay-primitive', notes: prim?.notes ?? 'overlay primitive unavailable' }))
  }
  log('overlay primitive green — building the trio on top of it')
  const out = []
  for (const c of OVERLAY) out.push(await safe(() => buildComponent(c, ph, 'Build on the shared overlay/popover primitive — do NOT invent a per-component overlay.'), c.name))
  return out
}

// ---- main -----------------------------------------------------------------
log('overnight batch start: 4 fixes (slider/toggle/segmented/button), 3 builds (stepper/text-field/progress-indicator), 3 overlay (picker/pop-up-button/menu, gated on a popover primitive). Serial, per-component committed.')
const results = []
for (const c of FIX) { phase('Fix'); log(`--- FIX ${c.name} ---`); results.push(await safe(() => fixComponent(c), c.name)) }
for (const c of BUILD) { phase('Build'); log(`--- BUILD ${c.name} ---`); results.push(await safe(() => buildComponent(c), c.name)) }
phase('Overlay'); log('--- OVERLAY phase ---'); results.push(...(await overlayPhase()))

phase('Review')
const review = await agent(
  `${PREAMBLE}\n\nCompleteness critic over the overnight batch. Per-component results: ${JSON.stringify(results)}.
VERIFY the claims against the tree — \`git log --oneline -40\`, ls the component dirs, and a \`pnpm --filter @liquidify/react test\`
summary. Be skeptical of any unverified 'done'. Return: landed (committed + tests/checkers green + parity confirmed),
residual (built but with parity/test gaps), blocked (with reason + next action), and notes.`,
  {
    agentType: 'general-purpose', phase: 'Review', label: 'completeness-critic',
    schema: { type: 'object', additionalProperties: false, required: ['landed', 'residual', 'blocked', 'notes'], properties: { landed: STRARR, residual: STRARR, blocked: STRARR, notes: STR } },
  },
)
log(`DONE. landed:${review?.landed?.length ?? 0} residual:${review?.residual?.length ?? 0} blocked:${review?.blocked?.length ?? 0}`)
return { results, review }
