/**
 * Unit suite for the hide-others manager (audit §5 P0.B5 / §16.10).
 *
 * The manager replaces Overlay's direct `inert`/`aria-hidden` writes with a
 * module-level, reference-counted registry: `hideOthers(except)` hides every
 * other `<body>` child (snapshotting whatever attributes were already there)
 * and returns a release function. Multiple concurrent owners (nested/stacked
 * overlays) increment ownership; the ORIGINAL snapshot is restored only when
 * the final owner releases. Exempt roots of live owners are never hidden.
 *
 * Written FIRST (TDD, §16.10) — this suite pins the contract before
 * `hide-others.ts` exists and stays as the regression guard.
 *
 * Coverage target (ADR-0002): 100% line.
 *
 * Mutation probe (ADR-0002): drop the ownership count decrement in release
 * (never restore) — the "final release restores the snapshot" tests go red.
 */

/// <reference types="@testing-library/jest-dom" />
import { afterEach, describe, expect, it } from "vitest"
import { hideOthers } from "./hide-others"

/** Append a fresh `<div>` to `<body>` and return it. */
const addChild = (label: string): HTMLElement => {
  const el = document.createElement("div")
  el.textContent = label
  document.body.appendChild(el)
  return el
}

afterEach(() => {
  document.body.innerHTML = ""
})

// ---------------------------------------------------------------------------
// 1. Single owner — hide + release
// ---------------------------------------------------------------------------
describe("hideOthers — single owner", () => {
  it("hides every other body child with inert + aria-hidden='true'", () => {
    const root = addChild("root")
    const bg1 = addChild("bg1")
    const bg2 = addChild("bg2")

    hideOthers(root)

    expect(bg1).toHaveAttribute("inert")
    expect(bg1).toHaveAttribute("aria-hidden", "true")
    expect(bg2).toHaveAttribute("inert")
    expect(bg2).toHaveAttribute("aria-hidden", "true")
  })

  it("never hides the exempt root itself", () => {
    const root = addChild("root")
    addChild("bg")

    hideOthers(root)

    expect(root).not.toHaveAttribute("inert")
    expect(root).not.toHaveAttribute("aria-hidden")
  })

  it("release removes the attributes it added from a clean child", () => {
    const root = addChild("root")
    const bg = addChild("bg")

    const release = hideOthers(root)
    release()

    expect(bg).not.toHaveAttribute("inert")
    expect(bg).not.toHaveAttribute("aria-hidden")
  })

  it("release is idempotent — a double call neither throws nor corrupts state", () => {
    const root = addChild("root")
    const bg = addChild("bg")

    const release = hideOthers(root)
    release()
    expect(() => release()).not.toThrow()
    expect(bg).not.toHaveAttribute("inert")
    expect(bg).not.toHaveAttribute("aria-hidden")
  })
})

// ---------------------------------------------------------------------------
// 2. Snapshot restore — pre-existing attributes come back exactly
// ---------------------------------------------------------------------------
describe("hideOthers — snapshot restore", () => {
  it("restores a pre-existing inert + aria-hidden='true' exactly", () => {
    const root = addChild("root")
    const bg = addChild("bg")
    bg.setAttribute("inert", "")
    bg.setAttribute("aria-hidden", "true")

    const release = hideOthers(root)
    release()

    expect(bg).toHaveAttribute("inert")
    expect(bg).toHaveAttribute("aria-hidden", "true")
  })

  it("restores a pre-existing aria-hidden='false' to 'false', not removal", () => {
    const root = addChild("root")
    const bg = addChild("bg")
    bg.setAttribute("aria-hidden", "false")

    const release = hideOthers(root)
    expect(bg).toHaveAttribute("aria-hidden", "true")
    release()

    expect(bg).toHaveAttribute("aria-hidden", "false")
    expect(bg).not.toHaveAttribute("inert")
  })

  it("a re-acquire after a full release re-snapshots the ORIGINAL state (StrictMode double-invoke)", () => {
    const root = addChild("root")
    const bg = addChild("bg")
    bg.setAttribute("inert", "")

    // StrictMode runs effect → cleanup → effect: acquire, release, acquire.
    const first = hideOthers(root)
    first()
    const second = hideOthers(root)
    second()

    expect(bg).toHaveAttribute("inert")
    expect(bg).not.toHaveAttribute("aria-hidden")
  })
})

// ---------------------------------------------------------------------------
// 3. Reference counting — nested / stacked owners
// ---------------------------------------------------------------------------
describe("hideOthers — reference counting", () => {
  it("LIFO release: the background stays hidden until the FINAL owner releases", () => {
    const rootA = addChild("rootA")
    const bg = addChild("bg")
    const releaseA = hideOthers(rootA)
    const rootB = addChild("rootB")
    const releaseB = hideOthers(rootB)

    releaseB()
    expect(bg).toHaveAttribute("inert")
    expect(bg).toHaveAttribute("aria-hidden", "true")

    releaseA()
    expect(bg).not.toHaveAttribute("inert")
    expect(bg).not.toHaveAttribute("aria-hidden")
  })

  it("FIFO release: the first owner releasing does not undo the second's isolation", () => {
    const rootA = addChild("rootA")
    const bg = addChild("bg")
    const releaseA = hideOthers(rootA)
    const rootB = addChild("rootB")
    const releaseB = hideOthers(rootB)

    releaseA()
    expect(bg).toHaveAttribute("inert")
    expect(bg).toHaveAttribute("aria-hidden", "true")

    releaseB()
    expect(bg).not.toHaveAttribute("inert")
    expect(bg).not.toHaveAttribute("aria-hidden")
  })

  it("never hides a live owner's exempt root (an overlay root is never inert)", () => {
    const rootA = addChild("rootA")
    addChild("bg")
    const releaseA = hideOthers(rootA)
    const rootB = addChild("rootB")
    const releaseB = hideOthers(rootB)

    expect(rootA).not.toHaveAttribute("inert")
    expect(rootA).not.toHaveAttribute("aria-hidden")
    expect(rootB).not.toHaveAttribute("inert")
    expect(rootB).not.toHaveAttribute("aria-hidden")

    releaseB()
    releaseA()
  })

  it("nested owners restore a pre-existing snapshot only at the final release", () => {
    const rootA = addChild("rootA")
    const bg = addChild("bg")
    bg.setAttribute("aria-hidden", "false")
    const releaseA = hideOthers(rootA)
    const rootB = addChild("rootB")
    const releaseB = hideOthers(rootB)

    releaseB()
    expect(bg).toHaveAttribute("aria-hidden", "true")
    releaseA()
    expect(bg).toHaveAttribute("aria-hidden", "false")
  })
})

// ---------------------------------------------------------------------------
// 4. Mid-lifetime DOM churn — elements mounted/unmounted between acquire/release
// ---------------------------------------------------------------------------
describe("hideOthers — mid-lifetime churn", () => {
  it("a hidden element removed from the DOM before release does not throw", () => {
    const root = addChild("root")
    const bg = addChild("bg")

    const release = hideOthers(root)
    expect(bg).toHaveAttribute("inert")
    bg.remove()

    expect(() => release()).not.toThrow()
  })

  it("an element mounted after the first acquire is hidden by a later acquire and released cleanly", () => {
    const rootA = addChild("rootA")
    const bg = addChild("bg")
    const releaseA = hideOthers(rootA)

    const late = addChild("late")
    const rootB = addChild("rootB")
    const releaseB = hideOthers(rootB)
    expect(late).toHaveAttribute("inert")

    releaseB()
    // The shared background keeps A's ownership; only B's stamps on it lift.
    expect(bg).toHaveAttribute("inert")

    releaseA()
    expect(bg).not.toHaveAttribute("inert")
    expect(bg).not.toHaveAttribute("aria-hidden")
  })
})

it("a removed owner cannot retain background ownership during a later acquire", () => {
  const rootA = addChild("rootA")
  const background = addChild("background")
  background.setAttribute("aria-hidden", "false")
  const releaseA = hideOthers(rootA)
  rootA.remove()
  const rootB = addChild("rootB")
  const releaseB = hideOthers(rootB)
  expect(background).toHaveAttribute("inert")
  releaseA()
  expect(background).toHaveAttribute("inert")
  releaseB()
  expect(background).not.toHaveAttribute("inert")
  expect(background).toHaveAttribute("aria-hidden", "false")
})

describe("hideOthers — P2 live DOM mutation isolation", () => {
  it("isolates late roots/descendants and restores moved content inside the modal", async () => {
    const root = addChild("modal")
    const background = addChild("background")
    const release = hideOthers(root)
    const late = document.createElement("button")
    late.setAttribute("aria-hidden", "false")
    background.appendChild(late)
    const bodyLate = addChild("late body")
    await Promise.resolve()
    expect(late).toHaveAttribute("inert")
    expect(bodyLate).toHaveAttribute("inert")
    root.appendChild(late)
    await Promise.resolve()
    expect(late).not.toHaveAttribute("inert")
    expect(late).toHaveAttribute("aria-hidden", "false")
    release()
    expect(bodyLate).not.toHaveAttribute("inert")
    const after = addChild("after release")
    await Promise.resolve()
    expect(after).not.toHaveAttribute("inert")
  })
  it("preserves every live owner's isolation on late nodes in either release order", async () => {
    for (const order of ["fifo", "lifo"]) {
      const a = addChild("a")
      const releaseA = hideOthers(a)
      const b = addChild("b")
      const releaseB = hideOthers(b)
      const late = addChild("late")
      await Promise.resolve()
      expect(late).toHaveAttribute("inert")
      ;(order === "fifo" ? releaseA : releaseB)()
      expect(late).toHaveAttribute("inert")
      ;(order === "fifo" ? releaseB : releaseA)()
      expect(late).not.toHaveAttribute("inert")
      a.remove()
      b.remove()
      late.remove()
    }
  })
})
