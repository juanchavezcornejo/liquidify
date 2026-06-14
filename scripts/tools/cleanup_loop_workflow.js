export const meta = {
  name: 'liquidify-cleanup-loop',
  description: 'One cleanup tick: score, fix the top-priority track, commit, re-score',
  whenToUse: 'Driven by /loop overnight. Each run advances one staged track and re-scores until score >= 95.',
  phases: [
    { title: 'Score' },
    { title: 'Fix' },
    { title: 'Commit' },
    { title: 'Verify' },
  ],
}

// ---------------------------------------------------------------------------
// Contract
//   - The scorer (scripts/tools/cleanup_score.py) is the single source of truth
//     for what is done and what remains. This workflow never invents work; it
//     only acts on the scorer's `gaps[]`.
//   - STAGED ESCALATION: each run picks the highest-priority non-empty track and
//     fixes only that. Within a track, every fix-agent owns disjoint files, so
//     parallel edits cannot collide. Cross-track dependencies (e.g. the Button
//     refactor needs the shared-props base) resolve across ticks: a track that
//     can't fully land this tick simply reappears in the scorer next tick.
//   - Fix-agents EDIT ONLY. A single Commit agent stages + commits once per tick
//     so the git hooks fire exactly once with the right conventional message.
//   - Pass args.lq with the active Notion ticket, e.g. Workflow(..., {lq:'LQ-7xx'}).
// ---------------------------------------------------------------------------

const REPO = '/Users/juan/Projects/liquidify'
const LQ = (args && args.lq) || 'LQ-700'

const SCORE_SCHEMA = {
  type: 'object',
  required: ['score', 'raw_score', 'passed', 'gaps'],
  properties: {
    score: { type: 'number' },
    raw_score: { type: 'number' },
    passed: { type: 'boolean' },
    gaps: {
      type: 'array',
      items: {
        type: 'object',
        required: ['dim', 'id', 'detail', 'fix_hint', 'severity'],
        properties: {
          dim: { type: 'string' }, id: { type: 'string' },
          detail: { type: 'string' }, fix_hint: { type: 'string' },
          severity: { type: 'string' },
        },
      },
    },
  },
}

const FIX_SCHEMA = {
  type: 'object',
  required: ['summary', 'files_changed'],
  properties: {
    summary: { type: 'string' },
    files_changed: { type: 'array', items: { type: 'string' } },
  },
}

const VERDICT_SCHEMA = {
  type: 'object',
  required: ['regressed', 'note'],
  properties: { regressed: { type: 'boolean' }, note: { type: 'string' } },
}

const scoreCmd =
  `cd ${REPO} && .venv/bin/python scripts/tools/cleanup_score.py --json`

async function readScore(phase) {
  // The score agent occasionally dies on a transient API/socket error and
  // agent() then returns null. Retry a few times before giving up — the
  // command itself is deterministic and cheap.
  for (let attempt = 1; attempt <= 3; attempt++) {
    const r = await agent(
      `Run this exact command and return ONLY the parsed JSON object it prints:\n\n` +
        `    ${scoreCmd}\n\n` +
        `Do not edit anything. Return the JSON verbatim.`,
      { label: attempt === 1 ? 'score' : `score-retry${attempt}`, phase, schema: SCORE_SCHEMA },
    )
    if (r) return r
    log(`score read attempt ${attempt}/3 failed${attempt < 3 ? '; retrying' : '; giving up'}`)
  }
  return null
}

// Ordered tracks. First track with >=1 matching ERROR gap wins this tick.
const TRACKS = [
  {
    name: 'WS1-cruft',
    style: 'single',
    match: g => g.dim === 'D4' || g.id.startsWith('stub:'),
    brief:
      'Remove cruft so the repo reads as a fresh first release. Untrack docs/html ' +
      '(git rm -r --cached docs/html) and add `docs/html/` to .gitignore; relocate ' +
      'docs/prompts/opus-audit.md into .claude/agents/ (or delete if redundant); delete ' +
      'packages/@liquidify/react/src/hello.test.ts and remove the `_react` placeholder ' +
      'export from packages/@liquidify/react/src/index.ts.',
  },
  {
    name: 'WS2+WS3-history',
    style: 'single',
    match: g =>
      g.id.startsWith('adr') ||
      g.id.startsWith('sec-dangling') ||
      g.id.startsWith('index') ||
      (g.dim === 'D1' && (g.id.includes('/docs/adr/') || /residue:docs\/s\d{2}/.test(g.id))),
    brief:
      'Collapse history to a pristine v1 (coordinated, single agent — touches the shared ' +
      'ADR/section reference space). Drop superseded ADR-0010; fold every "amended/superseded ' +
      'by" cross-reference into its target ADR as plain present-tense truth; renumber docs/adr/* ' +
      'contiguous from 0001 and rewrite every ADR-NNNN reference across docs/**, packages/*/src/** ' +
      'and scripts/checks/*.py via a single mapping table. Rewrite docs/s05 to the iOS-only reality, ' +
      'distribute docs/s24 (the era-two charter) into the sections it amends, strip era/supersession ' +
      'prose from all sections, renumber sections if any are removed, and update docs/index.md + ' +
      'scripts/load_bible.py. The adr_refs_exist and bible_refs_exist hooks must stay green.',
  },
  {
    name: 'WS5/WS6/WS7-checkers',
    style: 'parallel-by-checker',
    match: g => g.id.startsWith('checker:'),
    brief:
      'Build one deterministic checker, test-first (write scripts/test_<name>.py with failing cases, ' +
      'then scripts/checks/<name>.py until green), matching the conventions in ' +
      'scripts/checks/contrast_color_only.py (subclass Checker, set name/file_globs/stage, return ' +
      'list[Report]). Dropping the file in scripts/checks/ auto-wires it — do NOT edit scripts/check.py. ' +
      'Do NOT create an ADR in this step: parallel agents would collide on the next ADR number. ' +
      'ADRs for the new rules are backfilled in a separate coordinated step. Touch only your two ' +
      'files (scripts/checks/<name>.py + scripts/test_<name>.py) so parallel agents never conflict.',
  },
  {
    name: 'WS5-shared-props',
    style: 'single',
    match: g => g.id === 'shared-props:button',
    brief:
      'Define a LiquidComponentProps base type (className, ref, asChild, size, tint, material, perf) ' +
      'in packages/@liquidify/react/src/ and make ButtonProps extend it. The videos confirm a `tint` ' +
      '(system-accent) axis distinct from variant on every control — include it. Keep button.test.tsx green.',
  },
  {
    name: 'WS6-coverage',
    style: 'single',
    match: g => g.id.startsWith('v8ignore:') || g.id.startsWith('coverage:line:'),
    brief:
      'Make the coverage floor honest. Append `-- <reason>` to every bare /* v8 ignore */ in ' +
      'packages/*/src (e.g. "Chrome-only warp path; Safari/Firefox no-op", "SSR guard — no DOM", ' +
      '"ResizeObserver callback jsdom cannot drive"). Hold the 100% line floor (do not lower it). ' +
      'The coverage_ignore_reason checker must pass.',
  },
  {
    name: 'WS4-code-residue',
    style: 'parallel-by-file',
    match: g => g.id.startsWith('residue:'),
    brief:
      'Rewrite this file to present-tense truth: remove era-one/era-two/v1/v2/superseded/amended ' +
      'narrative asides while preserving all behavioral TSDoc and code. The history is gone; the ' +
      'comment should read as if the current design was always the design.',
  },
  {
    name: 'WS7-polish',
    style: 'parallel-by-file',
    match: g => g.id.startsWith('readme:') || g.id.startsWith('tsdoc:'),
    brief:
      'Bring this artifact to a professional-library bar (Material UI / PrimeReact baseline): for a ' +
      'README, an h1, one-line pitch, install block, minimal usage example, and an API/links section; ' +
      'for a TSDoc gap, add or repair the doc comment on the export.',
  },
]

function fileKey(gap) {
  // residue:<file>:<line>, v8ignore:<file>:<line>, tsdoc:<file>:<line>, readme:<label>
  const m = gap.id.match(/^[a-z0-9]+:(.+?)(?::\d+)?$/i)
  return m ? m[1] : gap.id
}

phase('Score')
const before = await readScore('Score')
if (!before) {
  return { done: false, error: 'score-agent-failed', note: 'transient; re-fire the loop' }
}
log(`score ${before.score}/100 (raw ${before.raw_score}); ${before.gaps.length} gaps`)
if (before.passed || before.score >= 95) {
  return { done: true, score: before.score }
}

const errors = before.gaps.filter(g => g.severity === 'error')
const track = TRACKS.find(t => errors.some(t.match))
if (!track) {
  return { done: false, score: before.score, note: 'only advisory gaps remain', gaps: before.gaps }
}
const items = errors.filter(track.match)
log(`track ${track.name}: ${items.length} gaps`)

phase('Fix')
const ctx =
  `Working dir: ${REPO}. Branch enforces conventional commits + deterministic hooks ` +
  `(run \`pnpm run check --stage pre-commit\` to self-check). Do NOT git commit — a later ` +
  `step commits once. ${track.brief}`

let fixes
if (track.style === 'single') {
  fixes = [
    await agent(
      `${ctx}\n\nGaps to resolve (${items.length}):\n` +
        items.map(g => `- [${g.id}] ${g.detail} → ${g.fix_hint}`).join('\n'),
      { label: track.name, phase: 'Fix', schema: FIX_SCHEMA },
    ),
  ]
} else {
  // group by checker name or by file so each agent owns disjoint paths
  const groups = {}
  for (const g of items) {
    const key = track.style === 'parallel-by-checker' ? g.id : fileKey(g)
    ;(groups[key] ||= []).push(g)
  }
  fixes = await parallel(
    Object.entries(groups).map(([key, gs]) => () =>
      agent(
        `${ctx}\n\nTarget: ${key}\nGaps (${gs.length}):\n` +
          gs.map(g => `- [${g.id}] ${g.detail} → ${g.fix_hint}`).join('\n'),
        { label: `${track.name}:${key}`, phase: 'Fix', schema: FIX_SCHEMA },
      ),
    ),
  )
}
const changed = fixes.filter(Boolean).flatMap(f => f.files_changed || [])
log(`edited ${changed.length} file(s)`)

phase('Commit')
await agent(
  `cd ${REPO}. Stage and commit the working-tree changes from track ${track.name}. ` +
    `Use a Conventional Commit with the \`· ${LQ}\` suffix and, if any *.test.* changed, a ` +
    `\`Mutation-Probe:\` trailer. If the pre-commit/commit-msg hooks reject, fix the reported ` +
    `issue and retry; if a check is genuinely blocked, report it and leave the tree uncommitted. ` +
    `Summary of edits: ${fixes.filter(Boolean).map(f => f.summary).join(' | ')}`,
  { label: 'commit', phase: 'Commit' },
)

phase('Verify')
const after = await readScore('Verify')
const verdict = await agent(
  `cd ${REPO} && pnpm -w typecheck. Report whether typecheck regressed (true/false) and a one-line note. ` +
    `Context: cleanup track ${track.name} just ran (score was ${before.score}).`,
  { label: 'verify', phase: 'Verify', schema: VERDICT_SCHEMA },
)
if (!after) {
  // Fix + commit already happened; only the re-score read failed. Report
  // progress as unknown rather than crashing — next tick re-scores cleanly.
  log(`re-score failed after ${track.name}; typecheck regressed=${verdict?.regressed}`)
  return { done: false, track: track.name, before: before.score, after: null,
           regressed: verdict?.regressed, note: 'verify re-score failed; re-fire' }
}
log(`score ${before.score} → ${after.score}; typecheck regressed=${verdict?.regressed}`)
return {
  done: after.passed || after.score >= 95,
  track: track.name,
  before: before.score,
  after: after.score,
  regressed: verdict?.regressed,
  remaining: after.gaps.filter(g => g.severity === 'error').length,
}
