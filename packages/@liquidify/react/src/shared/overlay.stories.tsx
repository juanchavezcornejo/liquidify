"use client"

import type { Meta, StoryObj } from "@storybook/react"
import { useState } from "react"
import { Button } from "../components/button/button"
import { Overlay } from "./overlay"

/**
 * Overlay isolation fixture — the browser surface behind the
 * `nested_overlay_isolation` gate (audit §12 / P0.B5 / §16.10).
 *
 * Not a catalog story: it exists so `overlay.e2e.spec.ts` can drive the shared
 * Overlay's hide-others contract in a REAL browser (jsdom treats `inert` as a
 * bare attribute — only Chromium proves the background is actually
 * non-interactive and that focus restores). Two overlays nest in JSX (B's
 * portal mounts from inside A's children); the e2e spec injects pre-`inert` /
 * pre-`aria-hidden` `<body>` siblings before opening and asserts the exact
 * snapshot comes back after the final close.
 *
 * Overlay A is `dismissible={false}` so interacting with B (whose portalled
 * panel is OUTSIDE A's panel) cannot outside-dismiss A — each overlay closes
 * only through its own button, keeping the release order deterministic.
 */
const OverlayIsolationFixture = (): React.ReactElement => {
  const [aOpen, setAOpen] = useState(false)
  const [bOpen, setBOpen] = useState(false)

  return (
    <>
      <Button aria-label="Open A" variant="bordered" onClick={() => setAOpen(true)}>
        Open A
      </Button>
      <Overlay className="fixture-overlay-a" open={aOpen} onOpenChange={setAOpen} dismissible={false}>
        <div>
          <Button aria-label="Open B" variant="bordered" onClick={() => setBOpen(true)}>
            Open B
          </Button>
          <Button aria-label="Close A" variant="bordered" onClick={() => setAOpen(false)}>
            Close A
          </Button>
          <Overlay className="fixture-overlay-b" open={bOpen} onOpenChange={setBOpen}>
            <Button aria-label="Close B" variant="bordered" onClick={() => setBOpen(false)}>
              Close B
            </Button>
          </Overlay>
        </div>
      </Overlay>
    </>
  )
}

const meta = {
  title: "Internal/Overlay",
  component: OverlayIsolationFixture,
} satisfies Meta<typeof OverlayIsolationFixture>

export default meta

type Story = StoryObj<typeof meta>

export const Isolation: Story = {}
