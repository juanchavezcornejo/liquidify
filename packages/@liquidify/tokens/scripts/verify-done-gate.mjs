#!/usr/bin/env node
/**
 * verify-done-gate.mjs — LQ-324 WS3 acceptance probe.
 *
 * Asserts the three things the LQ-324 done-when list requires that
 * cannot be expressed as a static lint:
 *
 *   1. `pnpm --filter @liquidify/tokens build` produced
 *      `build/web/variables.css` (and the per-variant outputs).
 *   2. `no_raw_css_units` returns a *specific* `var(--lq-*)`
 *      suggestion when it sees a planted raw px value. Validated by
 *      writing a tiny probe CSS file in `src/`, running the checker
 *      via the orchestrator, parsing the JSON findings, and asserting
 *      the suggestion text contains `var(--lq-space-8)`.
 *   3. The build CSS itself is rem-only (no raw px/em leaks). The
 *      separate `no_raw_css_units_in_build` checker enforces this
 *      from `pnpm run check --stage pre-commit --strict`; this probe
 *      cross-asserts the same fact directly so a single command can
 *      report the whole gate.
 *
 * The probe file is created in `src/` (so it matches the checker's
 * FILE_GLOBS) but outside any allow-listed path. It is deleted in a
 * `finally` block — interrupt-safe via process.on('exit').
 *
 * Exit code is 0 only when all three assertions pass.
 *
 * @see LQ-324 — WS3 done-gate verify
 * @see ADR-0003 — CSS units / tokens-only
 */

import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const repoRoot = resolve(__dirname, '../../../..');
const tokensDir = resolve(repoRoot, 'packages/@liquidify/tokens');
const probePath = resolve(tokensDir, 'src/__gate-probe__/probe.css');
const probeDir = dirname(probePath);

/** Tiny ANSI helpers; no chalk dep. */
const c = {
  green: (s) => `\x1b[32m${s}\x1b[0m`,
  red: (s) => `\x1b[31m${s}\x1b[0m`,
  bold: (s) => `\x1b[1m${s}\x1b[0m`,
};

function pass(label) { console.log(`${c.green('✓')} ${label}`); }
function fail(label, detail) {
  console.log(`${c.red('✗')} ${label}`);
  if (detail) console.log(`  ${detail}`);
  process.exitCode = 1;
}

function cleanupProbe() {
  if (existsSync(probeDir)) {
    rmSync(probeDir, { recursive: true, force: true });
  }
}

process.on('exit', cleanupProbe);
process.on('SIGINT', () => { cleanupProbe(); process.exit(130); });

console.log(c.bold('LQ-324 · WS3 done-gate'));

// ---------------------------------------------------------------------------
// 1. Build artifacts exist.
// ---------------------------------------------------------------------------

const artifacts = [
  'build/web/variables.css',
  'build/web/tokens.json',
  'build/web/macos/variables.css',
  'build/web/macos/tokens.json',
  'build/web/ios/variables.css',
  'build/web/ios/tokens.json',
  'build/web/ipados/variables.css',
  'build/web/ipados/tokens.json',
  'build/tokens.ts',
];
const missing = artifacts.filter((p) => !existsSync(resolve(tokensDir, p)));
if (missing.length === 0) {
  pass(`Build artifacts present (${artifacts.length} files)`);
} else {
  fail('Build artifacts missing', missing.join(', '));
}

// ---------------------------------------------------------------------------
// 2. Build CSS is rem-only (no raw px/em). Independently asserted here so
//    the gate prints a single useful error rather than only flagging the
//    pre-commit checker output.
// ---------------------------------------------------------------------------

const RAW_PX = /\b\d+(?:\.\d+)?\s*px\b/i;
const RAW_EM = /\b\d+(?:\.\d+)?\s*em\b/i;
const leaks = [];
for (const p of artifacts.filter((p) => p.endsWith('.css'))) {
  const full = resolve(tokensDir, p);
  if (!existsSync(full)) continue;
  const lines = readFileSync(full, 'utf8').split('\n');
  lines.forEach((line, i) => {
    if (RAW_PX.test(line)) leaks.push(`${p}:${i + 1}: ${line.trim()}`);
    if (RAW_EM.test(line)) leaks.push(`${p}:${i + 1}: ${line.trim()}`);
  });
}
if (leaks.length === 0) {
  pass('Build CSS is rem-only (no raw px / em)');
} else {
  fail('Raw px/em leaked into build CSS', leaks.slice(0, 5).join('\n  '));
}

// ---------------------------------------------------------------------------
// 3. no_raw_css_units suggests a specific token for a planted raw value.
// ---------------------------------------------------------------------------

try {
  mkdirSync(probeDir, { recursive: true });
  // 8px probe: padding maps to space → var(--lq-space-8) (rem over px enforcement).
  writeFileSync(probePath, '.probe { padding: 8px; }\n', 'utf8');

  const relProbe = 'packages/@liquidify/tokens/src/__gate-probe__/probe.css';
  let stdout = '';
  try {
    stdout = execFileSync(
      'python3',
      ['scripts/check.py', '--stage', 'pre-commit', '--paths', relProbe, '--json'],
      { cwd: repoRoot, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] },
    );
  } catch (err) {
    // Orchestrator returns non-zero whenever any finding exists — expected here.
    stdout = err.stdout?.toString() ?? '';
  }

  let parsed;
  try {
    parsed = JSON.parse(stdout);
  } catch (parseErr) {
    fail('Could not parse orchestrator JSON output', stdout.slice(0, 200));
    parsed = { findings: [] };
  }

  const findings = parsed.findings ?? [];
  const probeFinding = findings.find(
    (f) =>
      f.checker === 'no_raw_css_units' &&
      f.file?.endsWith('probe.css') &&
      /8\s*px/i.test(f.message),
  );

  if (!probeFinding) {
    fail(
      'no_raw_css_units did not flag the planted 8px probe',
      JSON.stringify(findings, null, 2),
    );
  } else if (!/var\(--lq-space-8\)/.test(probeFinding.fix ?? '')) {
    fail(
      'no_raw_css_units flagged probe but did not suggest var(--lq-space-8)',
      `fix hint was: ${probeFinding.fix}`,
    );
  } else {
    pass(`rem-over-px enforcement: 8px → \`${probeFinding.fix.match(/var\(--lq-[^)]+\)/)?.[0]}\``);
  }
} catch (err) {
  fail('Probe step crashed', err.message);
}

// ---------------------------------------------------------------------------
// 4. Three-variant matrix proves real divergence.
//    macOS Text Styles (smaller ramp) vs iOS HIG values — emitted CSS must
//    differ. If macos/variables.css == ios/variables.css the variant
//    pipeline is a no-op and the LQ-318 / LQ-319 work was decorative.
// ---------------------------------------------------------------------------

const macosCss = readFileSync(resolve(tokensDir, 'build/web/macos/variables.css'), 'utf8');
const iosCss = readFileSync(resolve(tokensDir, 'build/web/ios/variables.css'), 'utf8');
const ipadosCss = readFileSync(resolve(tokensDir, 'build/web/ipados/variables.css'), 'utf8');

// LQ-324 follow-up — assert all three pairs differ. Earlier version
// asserted (macos,ios) and (macos,ipados) but skipped (ios,ipados);
// iPadOS today diverges from iOS only by shadow values. A future
// change that collapses iPadOS shadows onto iOS would silently
// reduce a three-variant matrix to two. Guard the third pair.
const pairs = [
  ['macOS', 'iOS', macosCss, iosCss],
  ['macOS', 'iPadOS', macosCss, ipadosCss],
  ['iOS', 'iPadOS', iosCss, ipadosCss],
];
const collapsed = pairs.filter(([, , a, b]) => a === b);
if (collapsed.length === 0) {
  pass('All three variant pairs emit distinct CSS (real three-variant matrix)');
} else {
  fail(
    'Variant matrix collapsed — pairs emit identical CSS',
    collapsed.map(([a, b]) => `${a} ≡ ${b}`).join(', '),
  );
}

// ---------------------------------------------------------------------------
// 5. LQ-312 follow-up: glass-edge + ambient shadow tokens emitted.
// ---------------------------------------------------------------------------

const expectedShadowVars = [
  '--lq-shadow-glass-edge',
  '--lq-shadow-ambient-1',
  '--lq-shadow-ambient-2',
  '--lq-shadow-ambient-3',
];
const missingShadows = expectedShadowVars.filter((v) => !macosCss.includes(v));
if (missingShadows.length === 0) {
  pass(`Shadow composites emitted (${expectedShadowVars.join(', ')})`);
} else {
  fail('Shadow composites missing from macOS variables.css', missingShadows.join(', '));
}

if (process.exitCode && process.exitCode !== 0) {
  console.log(c.red(c.bold('\nGate FAILED.')));
} else {
  console.log(c.green(c.bold('\nGate PASSED.')));
}
