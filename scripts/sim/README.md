# scripts/sim — driving the authentic demo-app reference

The per-component visual/behavioural reference is the **live** Apple render:
`~/Projects/demo-app` is a SwiftUI app (iOS 26) that uses the OS-native
`.glass` / `.glassEffect`, so the simulator shows real Liquid Glass. We drive it
with `idb` + `simctl` and read the result back as screenshots. See ADR-0027.

**The demo-app source is read-only.** We build/install/launch it; we never edit it.

## Verify access (the handshake)

```sh
node scripts/sim/smoke.mjs            # full: boot → build → install → launch → navigate → assert → shot
node scripts/sim/smoke.mjs --no-build # skip the ~30s rebuild if already installed
```

`ACCESS VERIFIED` + a screenshot path means the box can drive and observe. Read
the PNG to confirm glass fidelity (the assertions only check section names).

## Driver verbs

```sh
node scripts/sim/drive.mjs doctor
node scripts/sim/drive.mjs up                  # build + install + launch
node scripts/sim/drive.mjs background Diagonal # home-only toolbar menu
node scripts/sim/drive.mjs toggle-theme        # flip light/dark (home-only); screenshot to confirm direction
node scripts/sim/drive.mjs navigate Toggle     # reset to home, tap the list row
node scripts/sim/drive.mjs describe            # parsed a11y tree (labels + centres + values)
node scripts/sim/drive.mjs screenshot out.png
node scripts/sim/drive.mjs tap-label "On"      # tap an example by accessibility label
node scripts/sim/drive.mjs swipe 120 600 300 600
```

The driver is the **hands**; the `simulator-reference` / `visual-reviewer` agents
are the **eyes**. State-changing verbs are followed by a screenshot the caller
reads back to verify.

## The 12-step capture protocol (per component)

Light pass: `background Diagonal` → ensure light (`toggle-theme` + verify) →
`navigate <Component>` → read section/example names (`describe`, cross-check the
demo-app `<Name>Demo.swift` source) → interact (`tap-label` / `swipe`, screenshot
each state). Dark pass: flip theme, re-navigate, repeat. Then confirm findings
before implementing, and implement with `/loop`, re-grading each iteration.

## Hard-won facts (don't relearn these)

- **`DEVELOPER_DIR` must point at Xcode** (`/Applications/Xcode.app/Contents/Developer`).
  The box's `xcode-select` is CommandLineTools, which has no `simctl`. Override with
  `SIM_DEVELOPER_DIR=` if Xcode lives elsewhere (a `-beta` variant also exists).
- **idb taps in points** (logical 402-wide); screenshots are 3× pixels. Coords must be **integers**.
- **Toolbar bar-buttons (theme / background) are invisible to idb's a11y tree** →
  tapped by computed coordinate (leading `(38,95)`, trailing `(W-38,95)`). Everything
  else — list rows, section headers, menu items, the CheckBox/Switch examples — IS
  in the tree and is tapped by label.
- **Theme + background live only on the home toolbar.** On a detail page the leading
  slot is Back, so the theme/background verbs return home first.
- **Never trust `defaults read`** for live state — the running app's in-memory
  `@AppStorage` is newer than cfprefsd. Screenshot and verify instead.
- **No foreground `sleep`** in this harness; the driver spins with `Atomics.wait` and
  uses `describe-all` as a render barrier.
- Device: iPhone 17 Pro `AFD0DEFE-A2E4-4A3A-A42D-EF974155B9E6` (override with `SIM_UDID=`).
