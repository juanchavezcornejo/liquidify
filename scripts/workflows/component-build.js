export const meta = {
  name: 'component-build',
  description: 'Drive one @liquidify/react component from understand → visual-grade as deterministic, gated, resumable phases — replacing hand-launched per-phase agents (retro B1)',
  whenToUse: 'Building a new component (or migrating one) end to end. Pass the kebab-case name as args, e.g. Workflow({name:"component-build", args:{name:"checkbox"}}).',
  phases: [
    { title: 'Understand', detail: 'component-researcher + video-analyst → briefs' },
    { title: 'Plan-spec', detail: 'spec-writer → spec.md, lock, spec_validate gate' },
    { title: 'Implement', detail: 'implementer (TDD) → component, unit-tests gate' },
    { title: 'Visual-grade', detail: 'render → grade vs refs → polish, loop ≤ N' },
    { title: 'Verify', detail: 'pre-push gates green, commit checkpoints' },
  ],
}

// ---------------------------------------------------------------------------
// Parameters. `args` is the value passed to Workflow({args}); accept a bare
// string or { name, maxVisualRounds }.
// ---------------------------------------------------------------------------
const NAME = typeof args === 'string' ? args : args?.name
const MAX_VISUAL_ROUNDS = (typeof args === 'object' && args?.maxVisualRounds) || 3
if (!NAME) throw new Error('component-build: pass the component name as args (string or {name})')

const DIR = `packages/@liquidify/react/src/components/${NAME}`

// The invariants every phase sub-agent must obey — loaded from the skill so
// they stay in one place (retro B3). Prepended to every phase prompt.
const PREAMBLE = `Load and obey the \`component-agent-preamble\` skill: scope to ${DIR} only;
tokens-only CSS (ADR-0003/0025); mirror the Toggle exemplar, not legacy Button; keep ALL
checkers green (\`pnpm run check --stage pre-commit\`); TDD ordering; stage only the listed
files (never git add -A); spec.md + spec.lock git-tracked; Conventional Commit
\`type(scope): desc · LQ-NNN\`, subject ≤72, Mutation-Probe trailer when a test file is
staged, Co-Authored-By trailer; never push. Self-check messages with
\`python3 scripts/tools/commit_preflight.py --message "<msg>" --staged\`.`

// ---------------------------------------------------------------------------
// Schemas — each phase returns structured data the script gates on.
// ---------------------------------------------------------------------------
const BRIEF = {
  type: 'object', additionalProperties: false,
  required: ['written', 'path', 'summary'],
  properties: {
    written: { type: 'boolean', description: 'brief file written' },
    path: { type: 'string' },
    summary: { type: 'string' },
  },
}

const SPEC_RESULT = {
  type: 'object', additionalProperties: false,
  required: ['specValid', 'locked', 'tracked', 'notes'],
  properties: {
    specValid: { type: 'boolean', description: 'spec_validate passed on the spec.md' },
    locked: { type: 'boolean', description: 'spec.lock written by spec_lock.py' },
    tracked: { type: 'boolean', description: 'spec.md + spec.lock are git-tracked' },
    notes: { type: 'string' },
  },
}

const IMPL_RESULT = {
  type: 'object', additionalProperties: false,
  required: ['unitTestsGreen', 'typecheckGreen', 'checkersGreen', 'committed', 'notes'],
  properties: {
    unitTestsGreen: { type: 'boolean' },
    typecheckGreen: { type: 'boolean' },
    checkersGreen: { type: 'boolean', description: 'pnpm run check --stage pre-commit clean on the component files' },
    committed: { type: 'boolean', description: 'TDD-ordered commits landed (failing test first, impl next)' },
    notes: { type: 'string' },
  },
}

const GRADE = {
  type: 'object', additionalProperties: false,
  required: ['score', 'accurate', 'issues'],
  properties: {
    score: { type: 'number', description: '0–10 fidelity vs the reference' },
    accurate: { type: 'boolean', description: 'true when score ≥ 9 and no major issue remains' },
    issues: {
      type: 'array',
      items: {
        type: 'object', additionalProperties: false,
        required: ['cell', 'nature', 'fix'],
        properties: {
          cell: { type: 'string', description: 'state×size×scheme cell' },
          nature: { type: 'string', enum: ['layout', 'colour', 'geometry', 'motion', 'artefact'] },
          fix: { type: 'string', description: 'one-line corrective edit' },
        },
      },
    },
  },
}

const VERIFY_RESULT = {
  type: 'object', additionalProperties: false,
  required: ['prePushGreen', 'baselinesCommitted', 'findings'],
  properties: {
    prePushGreen: { type: 'boolean', description: 'pnpm run check --stage pre-push exits 0' },
    baselinesCommitted: { type: 'boolean', description: 'Playwright __screenshots__ baselines committed' },
    findings: { type: 'array', items: { type: 'string' } },
  },
}

// ---------------------------------------------------------------------------
// Phase 1 — Understand (parallel, read-only). Both briefs land before spec.
// ---------------------------------------------------------------------------
phase('Understand')
// Capture first (the researcher consumes the sim reference), then synthesise.
const capture = await agent(
  `${PREAMBLE}\n\nCapture the authentic reference for "${NAME}" from the demo-app on the
simulator (READ-ONLY on demo-app — ADR-0027). Verify access (\`node scripts/sim/smoke.mjs
--no-build\`), then via \`scripts/sim/drive.mjs\` run the light+dark passes on a diagonal
background: set theme, navigate, screenshot each section/example into refs/sim/${NAME}/, and
read the demo-app Swift source for the naming surface. Write tmp/refs/${NAME}/sim-brief.md
(verbatim sections/examples, naming, frame-cited render+motion, proposed STORY_SECTION_VOCAB
sections). On a failed tap, stop and report for human hand-off.`,
  { agentType: 'simulator-reference', phase: 'Understand', label: `capture:${NAME}`, schema: BRIEF },
)
const understand = await agent(
  `${PREAMBLE}\n\nUsing refs/sim/${NAME}/ (primary render truth) + tmp/refs/${NAME}/sim-brief.md +
the demo-app Swift source + the doc-fetcher bundle, synthesise tmp/refs/${NAME}/understand.md
with the SwiftUI→React API map. HIG is the design-intent authority (ADR-0005/0027). Read-only on source.`,
  { agentType: 'component-researcher', phase: 'Understand', label: `understand:${NAME}`, schema: BRIEF },
)
const briefs = [capture, understand]
log(`understand: ${briefs.filter((b) => b?.written).length}/2 briefs written`)

// ---------------------------------------------------------------------------
// Phase 2 — Plan-spec. Gate: spec_validate must pass before Implement.
// ---------------------------------------------------------------------------
phase('Plan-spec')
const spec = await agent(
  `${PREAMBLE}\n\nUsing tmp/refs/${NAME}/understand.md + tmp/refs/${NAME}/sim-brief.md, author
${DIR}/spec.md — the EXACT 11 sections spec_validate enforces, with the
\`### SwiftUI → React prop map\` H3 under Variants (load the \`spec-authoring\` skill). Then
run \`python3 scripts/check.py --stage pre-commit --paths ${DIR}/spec.md\` until spec_validate
is green, lock it with \`python3 scripts/spec_lock.py ${NAME}\`, and \`git add\` spec.md +
spec.lock. Report specValid/locked/tracked.`,
  { agentType: 'spec-writer', phase: 'Plan-spec', label: `plan-spec:${NAME}`, schema: SPEC_RESULT },
)
if (!spec?.specValid) {
  log(`plan-spec: spec_validate NOT green (${spec?.notes ?? 'no spec'}) — stopping before implement`)
  return { ok: false, stage: 'plan-spec', spec }
}
log(`plan-spec: spec valid${spec.locked ? ', locked' : ''}${spec.tracked ? ', tracked' : ''}`)

// ---------------------------------------------------------------------------
// Phase 3 — Implement (TDD). Gate: unit tests + checkers green before grading.
// ---------------------------------------------------------------------------
phase('Implement')
const impl = await agent(
  `${PREAMBLE}\n\nImplement ${NAME} against the locked spec, mirroring the Toggle exemplar
(scaffold from it). TDD: land the failing ${NAME}.test.tsx + a stub in one commit (the
mutation probe is the first thing removed), then iterate ${NAME}.tsx to green; author
${NAME}.stories.tsx (no in-story <Theme>) and ${NAME}.e2e.spec.ts. Reuse the lab motion via
LENS_PRESETS. Run \`pnpm --filter @liquidify/react typecheck\`, \`pnpm --filter
@liquidify/react test\`, and \`pnpm run check --stage pre-commit\` until all green; commit at
TDD checkpoints. Report the four green booleans + committed.`,
  { agentType: 'implementer', phase: 'Implement', label: `implement:${NAME}`, schema: IMPL_RESULT },
)
if (!impl?.unitTestsGreen || !impl?.typecheckGreen || !impl?.checkersGreen) {
  log(`implement: not green (tests:${impl?.unitTestsGreen} tc:${impl?.typecheckGreen} checks:${impl?.checkersGreen}) — stopping`)
  return { ok: false, stage: 'implement', impl }
}
log('implement: typecheck + unit tests + checkers green')

// ---------------------------------------------------------------------------
// Phase 4 — Visual-grade: an INTERNAL loop (render → grade → polish), max N.
// Sequential by design — no parallel free-agents racing on the component files.
// ---------------------------------------------------------------------------
phase('Visual-grade')
let grade = null
for (let round = 1; round <= MAX_VISUAL_ROUNDS; round++) {
  grade = await agent(
    `${PREAMBLE}\n\nRound ${round}/${MAX_VISUAL_ROUNDS}. Render the matrix with
\`pnpm component:shots ${NAME}\` (writes refs/out/${NAME}/), then grade each cell against
refs/sim/${NAME}/ (the authentic Apple render) as cross-engine PERCEPTUAL PARITY, not a
pixel-diff (ADR-0027). Score 0–10. Set accurate:true only at ≥9 with no major issue. List
remaining issues with a one-line token-level fix each.`,
    { agentType: 'visual-reviewer', phase: 'Visual-grade', label: `grade:${NAME}:r${round}`, schema: GRADE },
  )
  log(`visual-grade round ${round}: score ${grade?.score ?? '?'}/10, ${grade?.issues?.length ?? 0} issue(s)`)
  if (!grade || grade.accurate || (grade.issues?.length ?? 0) === 0) break
  if (round === MAX_VISUAL_ROUNDS) break
  // Polish: one implementer pass applying the graded fixes, then re-render next round.
  await agent(
    `${PREAMBLE}\n\nApply ONLY these visual fixes to ${NAME} (tokens-only, keep all tests +
checkers green, commit the polish): ${JSON.stringify(grade.issues)}`,
    { agentType: 'implementer', phase: 'Visual-grade', label: `polish:${NAME}:r${round}`, schema: IMPL_RESULT },
  )
}

// ---------------------------------------------------------------------------
// Phase 5 — Verify: pre-push gates + committed baselines.
// ---------------------------------------------------------------------------
phase('Verify')
const verify = await agent(
  `${PREAMBLE}\n\nFinalise ${NAME}: generate + commit the Playwright visual baselines
(\`pnpm --filter @liquidify/react e2e --update-snapshots\` for ${NAME}), regenerate coverage,
and run \`pnpm run check --stage pre-push --strict\` until it exits 0. Do NOT push. Report
prePushGreen, baselinesCommitted, and any findings.`,
  { agentType: 'verification-guard', phase: 'Verify', label: `verify:${NAME}`, schema: VERIFY_RESULT },
)
log(`verify: pre-push ${verify?.prePushGreen ? 'green' : 'RED'}, baselines ${verify?.baselinesCommitted ? 'committed' : 'missing'}`)

return {
  ok: Boolean(spec?.specValid && impl?.unitTestsGreen && verify?.prePushGreen),
  name: NAME,
  spec,
  impl,
  visualScore: grade?.score ?? null,
  verify,
}
