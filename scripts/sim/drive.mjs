#!/usr/bin/env node
// drive.mjs — thin, deterministic driver for the authentic demo-app on the iOS
// simulator. It is the hands; the simulator-reference / visual-reviewer agents
// are the eyes. Every state-changing verb is idempotent-ish and followed by a
// screenshot the caller is expected to read back and verify.
//
// Why a driver at all: the per-component reference is now the *live* Apple
// render (demo-app uses the OS-native .glass / .glassEffect), driven via idb +
// simctl. See docs/adr/0027 and scripts/sim/README is the command list below.
//
// Hard-won facts baked in (discovered on iPhone 17 Pro / iOS 26.5):
//   * simctl & xcodebuild need DEVELOPER_DIR pointed at Xcode (the box defaults
//     to CommandLineTools, which has no simctl).
//   * idb taps in POINTS (logical 402-wide), screenshots are 3x px.
//   * SwiftUI *toolbar* bar-buttons (theme / background) are NOT in idb's a11y
//     tree — they must be tapped by computed coordinate. Everything else (list
//     rows, section headers, menu items, the CheckBox/Switch examples) IS in the
//     tree and is tapped by accessibility label.
//   * `defaults read` is unreliable for live state: the running app's in-memory
//     @AppStorage is newer than cfprefsd. Never branch on it — screenshot+verify.
//   * No foreground `sleep`; we spin with Atomics.wait, and use describe-all as a
//     natural render barrier.
//
// Usage:  node scripts/sim/drive.mjs <command> [args]
//   doctor                      tooling + booted-device check
//   boot [udid]                 boot device + open Simulator.app
//   build                       xcodebuild demo-app (Debug, simulator)
//   install | launch | reset    install / launch / terminate+launch (-> home)
//   up                          build + install + launch
//   describe [out.json]         dump the accessibility tree (parsed summary to stdout)
//   screenshot <out.png>        capture the screen
//   tap <x> <y>                 tap a point (logical points)
//   tap-label "<AXLabel>"       find element by label, tap its centre
//   toggle-theme                tap the leading toolbar button (flip light/dark)
//   background "<Kind>"         open the trailing toolbar menu, pick e.g. Diagonal
//   navigate "<Component>"      reset to home, then tap the list row by label
//   swipe <x1> <y1> <x2> <y2>   drag (sliders etc.)

import { execFileSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';

const HOME = process.env.HOME;
const XCODE = process.env.SIM_DEVELOPER_DIR || '/Applications/Xcode.app/Contents/Developer';
const IDB = process.env.IDB_BIN || `${HOME}/.local/bin/idb`;
const BUNDLE = 'com.liquidify.demo-app';
const PROJECT = `${HOME}/Projects/demo-app/demo-app.xcodeproj`;
const DERIVED = '/tmp/demo-app-dd';
const APP = `${DERIVED}/Build/Products/Debug-iphonesimulator/demo-app.app`;
const FALLBACK_UDID = 'AFD0DEFE-A2E4-4A3A-A42D-EF974155B9E6'; // iPhone 17 Pro
const env = { ...process.env, DEVELOPER_DIR: XCODE };

// Synchronous sleep without the (blocked) `sleep` command.
function sleep(ms) { Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms); }
function xcrun(args, opts = {}) { return execFileSync('xcrun', args, { env, encoding: 'utf8', ...opts }); }
function idb(args, opts = {}) { return execFileSync(IDB, args, { env, encoding: 'utf8', ...opts }); }

function udid() {
  if (process.env.SIM_UDID) return process.env.SIM_UDID;
  try {
    const out = xcrun(['simctl', 'list', 'devices', 'booted']);
    const m = out.match(/\(([0-9A-Fa-f-]{36})\) \(Booted\)/);
    if (m) return m[1];
  } catch { /* fall through */ }
  return FALLBACK_UDID;
}

// Walk idb's accessibility JSON into a flat list of {type,label,value,cx,cy,frame}.
function flatten(node, acc) {
  if (Array.isArray(node)) { for (const n of node) flatten(n, acc); return acc; }
  if (!node || typeof node !== 'object') return acc;
  const f = node.frame || {};
  const { x, y, width: w, height: h } = f;
  acc.push({
    type: node.type ?? null,
    label: node.AXLabel ?? null,
    value: node.AXValue ?? null,
    cx: x != null && w ? x + w / 2 : x,
    cy: y != null && h ? y + h / 2 : y,
    frame: f,
  });
  for (const v of Object.values(node)) if (v && typeof v === 'object') flatten(v, acc);
  return acc;
}

function tree(id = udid()) {
  const json = idb(['ui', 'describe-all', '--udid', id, '--json']);
  return { json, els: flatten(JSON.parse(json), []) };
}

// describe-all also serves as a ~1s render barrier after a tap/navigation.
function settle(id = udid()) { try { idb(['ui', 'describe-all', '--udid', id, '--json']); } catch {} }

function appFrame(els) {
  const app = els.find((e) => e.type === 'Application' && e.frame.width);
  return app ? app.frame : { width: 402, height: 874 };
}

function shot(out, id = udid()) {
  mkdirSync(dirname(out), { recursive: true });
  xcrun(['simctl', 'io', id, 'screenshot', out]);
  return out;
}

const r = (n) => String(Math.round(Number(n)));               // idb taps want integers
function tap(x, y, id = udid()) { idb(['ui', 'tap', '--udid', id, r(x), r(y)]); }
function swipe(a, b, c, d, id = udid()) { idb(['ui', 'swipe', '--udid', id, r(a), r(b), r(c), r(d)]); }

function tapLabel(label, id = udid()) {
  const { els } = tree(id);
  const hit = els.find((e) => e.label === label && e.cx != null);
  if (!hit) {
    const labels = els.filter((e) => e.label).map((e) => `${e.type}:${e.label}`);
    throw new Error(`label not found: ${JSON.stringify(label)}\nvisible: ${labels.join(', ')}`);
  }
  tap(hit.cx, hit.cy, id);
  return hit;
}

// Toolbar buttons are invisible to a11y -> coordinate taps. Leading = theme,
// trailing = background menu. y≈95pt sits in the expanded large-title bar.
function toolbar(id = udid()) {
  const { els } = tree(id);
  const W = appFrame(els).width;
  return { leading: [38, 95], trailing: [W - 38, 95] };
}

const COMMANDS = {
  doctor() {
    const id = udid();
    process.stdout.write(`DEVELOPER_DIR ${XCODE}\n`);
    process.stdout.write(`xcode        ${xcrun(['--version']).split('\n')[0] || '?'}\n`);
    process.stdout.write(`idb          ${IDB}\n`);
    process.stdout.write(`udid         ${id}\n`);
    process.stdout.write(xcrun(['simctl', 'list', 'devices', 'booted']));
  },
  boot([id = FALLBACK_UDID]) {
    try { xcrun(['simctl', 'boot', id]); } catch { /* already booted */ }
    execFileSync('open', ['-a', 'Simulator'], { env });
    xcrun(['simctl', 'bootstatus', id, '-b']);
    process.stdout.write(`booted ${id}\n`);
  },
  build() {
    process.stdout.write('building demo-app (read-only on its source)...\n');
    execFileSync('xcodebuild', [
      '-project', PROJECT, '-scheme', 'demo-app', '-configuration', 'Debug',
      '-destination', 'generic/platform=iOS Simulator',
      '-derivedDataPath', DERIVED, 'CODE_SIGNING_ALLOWED=NO', 'build',
    ], { env, stdio: ['ignore', 'ignore', 'inherit'] });
    process.stdout.write(`built ${APP}\n`);
  },
  install() { xcrun(['simctl', 'install', udid(), APP]); process.stdout.write('installed\n'); },
  launch() { process.stdout.write(idb_launch()); },
  reset() { try { xcrun(['simctl', 'terminate', udid(), BUNDLE]); } catch {} process.stdout.write(idb_launch()); settle(); },
  up() { COMMANDS.build(); COMMANDS.install(); COMMANDS.launch(); },
  describe([out]) {
    const { json, els } = tree();
    if (out) writeFileSync(out, json);
    for (const e of els) if (e.label) process.stdout.write(`${String(e.type).padEnd(11)} ${JSON.stringify(e.label)} (${Math.round(e.cx)},${Math.round(e.cy)}) val=${e.value}\n`);
  },
  screenshot([out]) { if (!out) throw new Error('screenshot <out.png>'); process.stdout.write(shot(out) + '\n'); },
  tap([x, y]) { tap(Number(x), Number(y)); settle(); process.stdout.write('tapped\n'); },
  'tap-label'([label]) { const h = tapLabel(label); settle(); process.stdout.write(`tapped ${JSON.stringify(label)} @(${Math.round(h.cx)},${Math.round(h.cy)})\n`); },
  home() { COMMANDS.reset(); process.stdout.write('at home\n'); },
  // Theme + background controls live ONLY on the home toolbar. On a detail page
  // the leading slot is the Back button, so both verbs return home first.
  'toggle-theme'() { COMMANDS.reset(); const t = toolbar(); tap(...t.leading); settle(); process.stdout.write('theme toggled — screenshot to verify\n'); },
  background([kind]) {
    if (!kind) throw new Error('background "<Kind>" e.g. Diagonal');
    COMMANDS.reset();
    const t = toolbar(); tap(...t.trailing); settle();      // open menu
    const h = tapLabel(kind); settle();                     // pick option
    process.stdout.write(`background -> ${JSON.stringify(kind)} @(${Math.round(h.cx)},${Math.round(h.cy)})\n`);
  },
  navigate([component]) {
    if (!component) throw new Error('navigate "<Component>"');
    COMMANDS.reset();                                        // -> home (theme/bg persist)
    const h = tapLabel(component); settle();
    process.stdout.write(`navigated -> ${JSON.stringify(component)}\n`);
  },
  swipe([a, b, c, d]) { swipe(Number(a), Number(b), Number(c), Number(d)); settle(); process.stdout.write('swiped\n'); },
};

function idb_launch() { try { xcrun(['simctl', 'launch', udid(), BUNDLE]); } catch {} sleep(600); return `launched ${BUNDLE}\n`; }

const [cmd, ...rest] = process.argv.slice(2);
if (!cmd || !COMMANDS[cmd]) {
  process.stderr.write(`unknown command ${JSON.stringify(cmd)}\nsee header of ${import.meta.url} for the command list\n`);
  process.exit(2);
}
try { COMMANDS[cmd](rest); } catch (err) { process.stderr.write(`${err.message}\n`); process.exit(1); }
