#!/usr/bin/env node
// smoke.mjs — the access handshake. Proves the box can drive + observe the
// authentic demo-app end to end: boot -> build -> install -> launch -> set
// diagonal background -> navigate to Toggle -> read the accessibility tree ->
// screenshot. The section-name assertions are the machine-checkable part; the
// final visual confirmation (glass refraction, thumb geometry) is the agent's
// job — it reads the emitted PNG.
//
// Run:  node scripts/sim/smoke.mjs [--no-build]
// Exit: 0 = access verified, 1 = a step failed (message names the step).

import { execFileSync } from 'node:child_process';

const DRIVE = new URL('./drive.mjs', import.meta.url).pathname;
const SHOT = '/tmp/sim-smoke-toggle.png';
const EXPECT = ['Switch — states', 'Button style', 'Tint palette']; // from ToggleDemo.swift
const noBuild = process.argv.includes('--no-build');

function drive(args) {
  return execFileSync('node', [DRIVE, ...args], { encoding: 'utf8' });
}
function step(name, fn) {
  process.stdout.write(`• ${name} ... `);
  try { const out = fn(); process.stdout.write('ok\n'); return out; }
  catch (e) { process.stdout.write('FAIL\n'); throw new Error(`${name}: ${e.message}`); }
}

try {
  step('doctor', () => drive(['doctor']));
  step('boot', () => drive(['boot']));
  if (!noBuild) step('build', () => drive(['build']));
  step('install', () => drive(['install']));
  step('launch', () => drive(['launch']));
  step('background -> Diagonal', () => drive(['background', 'Diagonal']));
  step('navigate -> Toggle', () => drive(['navigate', 'Toggle']));
  const tree = step('read a11y tree', () => drive(['describe']));
  const missing = EXPECT.filter((s) => !tree.includes(s));
  step('assert Toggle sections present', () => {
    if (missing.length) throw new Error(`missing sections: ${missing.join(', ')}`);
    return 'ok';
  });
  step('screenshot', () => drive(['screenshot', SHOT]));

  process.stdout.write(`\nACCESS VERIFIED — sections found: ${EXPECT.join(', ')}\n`);
  process.stdout.write(`Read the render to confirm glass fidelity: ${SHOT}\n`);
  process.exit(0);
} catch (err) {
  process.stderr.write(`\nSMOKE FAILED — ${err.message}\n`);
  process.exit(1);
}
