export const meta = {
  name: 'fidelity-fixes',
  description: '9 fidelity fixes on the overnight components (section cards, shadows, Toggle, Slider, Segmented, ProgressIndicator) — serial (shared styles.css/story-kit), each group implemented then graded vs the authentic refs/sim frames, committed per group.',
  whenToUse: 'Apply the approved fidelity fix-pass to packages/@liquidify/react after the overnight build.',
  phases: [
    { title: 'Globals', detail: '§1 strip frosted section cards, §2 discrete shadows, §9 progress tint grid' },
    { title: 'Toggle', detail: '§3 longer track, §4 Button-style section (labeled, tinted-on)' },
    { title: 'Slider+Progress', detail: '§5 shared track, §6 pill thumb, §7 reach both ends' },
    { title: 'Segmented', detail: '§8 block prop + thumb fills segment − padding' },
    { title: 'Review', detail: 'render all touched, confirm parity + checkers green' },
  ],
}

// Serial: every group edits shared files (styles.css, story-kit/primitives.tsx,
// token source). Authority for "correct" = the refs/sim/<name>/ frames (ADR-0027,
// perceptual parity, not pixel-diff). Branch overnight/components-batch.

const PREAMBLE = `Load and obey the \`component-agent-preamble\` skill: tokens-only CSS (ADR-0003/0025 — every
new length/size is a \`var(--lq-*)\` token, NO raw px/rem/em); keep ALL checkers green (\`pnpm run check
--stage pre-commit\`); stage only the files you touched (never git add -A); Conventional Commit
\`type(scope): desc · LQ-NNN\`, subject <=72, Mutation-Probe trailer when a test file is staged,
Co-Authored-By + Claude-Session trailers; never push. The authentic reference is refs/sim/<name>/ (the
iOS app render). When you edit a LOCKED spec.md you MUST re-run \`python3 scripts/spec_lock.py <name>\`
and keep spec_validate green. Stories carry NO inline style/className — layout only via story-kit
primitives (Stack/Row/Grid/Caption/StorySection), ADR-0020.`

const STR = { type: 'string' }
const STRARR = { type: 'array', items: STR }
const BOOL = { type: 'boolean' }
const IMPL = { type: 'object', additionalProperties: false, required: ['done', 'checkersGreen', 'testsGreen', 'committed', 'notes'], properties: { done: BOOL, checkersGreen: BOOL, testsGreen: BOOL, committed: BOOL, notes: STR } }
const ISSUE = { type: 'object', additionalProperties: false, required: ['cell', 'nature', 'fix'], properties: { cell: STR, nature: { type: 'string', enum: ['layout', 'colour', 'geometry', 'material', 'motion', 'shadow', 'artefact', 'missing'] }, fix: STR } }
const GRADE = { type: 'object', additionalProperties: false, required: ['score', 'accurate', 'issues'], properties: { score: { type: 'number' }, accurate: BOOL, issues: { type: 'array', items: ISSUE } } }

const MAX_POLISH = 2

// shots use collapsed slugs for the hyphenated components
const SLUG = { 'progress-indicator': 'progressindicator', 'text-field': 'textfield', 'pop-up-button': 'popupbutton' }
const slug = (n) => SLUG[n] ?? n

function gradePrompt(name) {
  const s = slug(name)
  return `${PREAMBLE}\n\nRender ${name}: \`pnpm component:shots ${s} --theme both\` (-> refs/out/${s}/). Grade EACH cell
vs refs/sim/${name}/{light,dark} as cross-engine PERCEPTUAL PARITY (geometry / colour / material / shadow), NOT
a pixel-diff (ADR-0027). Score 0-10; accurate only at >=9 with no major issue. List remaining issues + a one-line
token-level fix each.`
}

async function gradeLoop(group) {
  let grade = null
  for (let r = 1; r <= MAX_POLISH + 1; r++) {
    // grade each component in the group; merge issues
    const grades = []
    for (const c of group.grade) grades.push(await agent(gradePrompt(c), { agentType: 'visual-reviewer', phase: group.phase, label: `grade:${c}:r${r}`, schema: GRADE }))
    const issues = grades.flatMap((g, i) => (g?.issues ?? []).map((x) => ({ ...x, comp: group.grade[i] })))
    const worst = Math.min(...grades.map((g) => g?.score ?? 0))
    grade = { score: worst, issues }
    log(`${group.phase} grade r${r}: min ${worst}/10, ${issues.length} issue(s)`)
    if (issues.length === 0 || grades.every((g) => g?.accurate)) break
    if (r === MAX_POLISH + 1) break
    await agent(
      `${PREAMBLE}\n\nApply ONLY these token-level fixes to bring the components to parity with refs/sim, keeping all
tests + checkers green, then commit: ${JSON.stringify(issues)}`,
      { agentType: 'implementer', phase: group.phase, label: `polish:${group.phase}:r${r}`, schema: IMPL },
    )
  }
  return grade
}

async function runGroup(group) {
  phase(group.phase)
  log(`--- ${group.phase} ---`)
  const impl = await agent(group.prompt, { agentType: 'implementer', phase: group.phase, label: `impl:${group.phase}`, schema: IMPL })
  if (!impl?.done) { log(`${group.phase}: implement reported not done — ${impl?.notes ?? ''}`) }
  const grade = await gradeLoop(group)
  return { phase: group.phase, implemented: !!impl?.done, checkers: !!impl?.checkersGreen, score: grade?.score ?? null, residual: grade?.issues ?? [] }
}

const GROUPS = [
  {
    phase: 'Globals',
    grade: ['button', 'toggle', 'progress-indicator'],
    prompt: `${PREAMBLE}\n\nThree GLOBAL fidelity fixes:
§1 SECTION CARDS — packages/@liquidify/react/src/story-kit/primitives.tsx (SECTION_CARD_FILLED_STYLE ~lines 94-114,
used by every story's StorySection). The frosted glass card is too heavy. Strip the \`background\` fill and the
\`backdropFilter: blur\`; keep ONLY a thin hairline border (adopt the existing \`outline\` variant's border:
~0.5-1px light-dark hairline). Result: a subtle bordered card like the demo-app DemoSection — visible in
refs/sim/*/page.png. Affects all stories.
§2 SHADOWS — too big everywhere; make discrete. Find the SOURCE shadow tokens (packages/@liquidify/tokens/src/raw/**,
NOT the generated build/web/variables.css) for --lq-shadow-ambient-1/2/3 (and level2/3 if used by thumbs). Tighten
them (e.g. ambient-1 ~ \`0 0.0625rem 0.1875rem rgba(0,0,0,0.10)\`) so the toggle/slider/stepper/picker thumbs cast a
small discrete shadow. Then regenerate tokens (\`pnpm tokens build\` or the repo's token build script). Compare the
toggle/slider thumb shadow to refs/sim — it should be subtle.
§9 PROGRESS TINT PALETTE — packages/@liquidify/react/src/components/progress-indicator/progress-indicator.stories.tsx
(~lines 86-97): the tint sweep is a vertical Stack of tiny bars. Replace with a story-kit <Grid> (≈2 cols, wider
cells) so each linear bar is full-width like demo TintSweep(minWidth:140). USE THE Grid PRIMITIVE — no inline style
(no_story_styling).
Run typecheck + \`pnpm run check --stage pre-commit\` + \`pnpm --filter @liquidify/react test\` green; commit as
\`fix(stories): subtle section cards + discrete shadows + progress tint grid · LQ-710\`. Report done/checkersGreen/testsGreen/committed.`,
  },
  {
    phase: 'Toggle',
    grade: ['toggle'],
    prompt: `${PREAMBLE}\n\nTwo Toggle fixes (authority: refs/sim/toggle/light/switch-states--default.png +
button-style--default.png; demo ~/Projects/demo-app/Sources/Screens/Controls/ToggleDemo.swift:15-22).
§3 TRACK LONGER — styles.css ~lines 459-460 (--lq-toggle-track-w/h). The switch track is too short vs the app.
Lengthen the track (widen, keep height) to match the sim switch proportions. Tokens only.
§4 BUTTON STYLE — toggle.tsx already has variant="switch"|"button" (~line 115) but the button variant renders empty.
(a) Make the button variant render its label/icon child + fill with the tint accent when on (a labeled glass capsule),
matching the app's Bold / Italic / Off buttons. (b) toggle.stories.tsx (~lines 54-64): rename the "Styles" section to
"Button style" and give the three toggles icon+label content (Bold, Italic, Off) — story-kit primitives only.
(c) toggle/spec.md says "no variant axis" — update the Variants section to document switch|button, then
\`python3 scripts/spec_lock.py toggle\` to re-lock; keep spec_validate green.
Run checks + tests green; commit (e.g. \`fix(toggle): longer track + labeled button-style variant · LQ-710\`, with a
separate test commit + Mutation-Probe trailer if you touch toggle.test.tsx). Report the booleans.`,
  },
  {
    phase: 'Slider+Progress',
    grade: ['slider', 'progress-indicator'],
    prompt: `${PREAMBLE}\n\nThree fixes — a Slider is a ProgressIndicator with a thumb (authority: refs/sim/slider/light/
variants--default-top.png, variants--bounds-dragged.png; refs/sim/progress-indicator/).
§5 SHARE TRACK LOGIC — the track + fill is duplicated: slider (.lq-slider-rail/.lq-slider-fill, styles.css ~864-895)
and progress (.lq-progress-track/.lq-progress-fill, ~2440-2476). Consolidate into ONE shared rule set / class (e.g.
.lq-progress-bar) that both compose (slider = the bar + thumb + lens). Internal refactor only — DO NOT change either
public API or DOM anatomy in the specs (no spec edit).
§6 THUMB = VERTICAL PILL — styles.css ~803, 816-820: the thumb is ~32×36 (reads as a circle). Make it a clear vertical
PILL/capsule (narrower width, taller height, pill radius) at rest AND while dragging, matching the sim. Tokens only.
§7 REACH BOTH ENDS — styles.css ~826-830: clamp-rest (half-width + pad) stops the thumb ~4px short of 0%/100%. Reduce
so the thumb's leading edge hits 0% and trailing edge hits 100% (stays fully inside). Re-tune with the new pill width.
Run checks + tests green; commit (e.g. \`refactor(slider): share progress track; pill thumb reaching both ends · LQ-710\`).
Report the booleans.`,
  },
  {
    phase: 'Segmented',
    grade: ['segmented'],
    prompt: `${PREAMBLE}\n\nSegmented fix (authority: refs/sim/segmented/light/overview--default.png, counts--default.png;
demo SegmentedDemo.swift).
§8a WIDTH — add a \`block?: boolean\` prop (DEFAULT false = hug content, the current behavior) to segmented.tsx; ensure
props still extend the correct shared base (shared_props_base). CSS: keep \`width: max-content\` by default, and
\`width: 100%\` under \`[data-block]\` (set data-block when the prop is true). Add a "block / fill-width" example to
segmented.stories.tsx (story-kit primitives only).
§8b THUMB WIDTH — styles.css ~1602-1609: the selection indicator is a fixed narrow pill (rest-h × 1.4). Change it to
FILL its segment: thumb width = (segment column width) − (2 × track padding), so it spans the selected segment minus
the inset — matching the sim where the white thumb fills the segment. Keep it centred per segment and animating between
segments.
§8c SPEC — segmented/spec.md is locked; document the new \`block\` prop, then \`python3 scripts/spec_lock.py segmented\`
to re-lock; keep spec_validate green.
Run checks + tests green; commit (e.g. \`fix(segmented): block width prop + thumb fills segment · LQ-710\`, test commit
with Mutation-Probe trailer if segmented.test.tsx changes). Report the booleans.`,
  },
]

// ---- main -----------------------------------------------------------------
log('fidelity fix-pass: Globals -> Toggle -> Slider+Progress -> Segmented (serial; graded vs refs/sim)')
const results = []
for (const g of GROUPS) results.push(await runGroup(g))

phase('Review')
const review = await agent(
  `${PREAMBLE}\n\nFinal review of the fidelity fix-pass. Per-group results: ${JSON.stringify(results)}. VERIFY against
the tree: \`git log --oneline -12\`, run \`pnpm --filter @liquidify/react test\` + \`pnpm run check --stage pre-commit\`
and report whether both are green, and re-confirm (by reading refs/out vs refs/sim) that the section cards are now
subtle, shadows discrete, toggle track longer + button-style labeled, slider thumb a pill reaching both ends, segmented
thumb filling the segment, progress tint bars larger. List any residual gap with a one-line fix.`,
  { agentType: 'general-purpose', phase: 'Review', label: 'fidelity-review', schema: { type: 'object', additionalProperties: false, required: ['testsGreen', 'checkersGreen', 'confirmed', 'residual'], properties: { testsGreen: BOOL, checkersGreen: BOOL, confirmed: STRARR, residual: STRARR } } },
)
log(`DONE. tests:${review?.testsGreen} checkers:${review?.checkersGreen} confirmed:${review?.confirmed?.length ?? 0} residual:${review?.residual?.length ?? 0}`)
return { results, review }
