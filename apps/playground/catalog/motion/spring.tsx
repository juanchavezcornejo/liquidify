"use client"

import { isSettled, stepSpring } from "@liquidify/motion"
import { Button, Text } from "@liquidify/react"
import { useEffect, useRef, useState } from "react"
import "@liquidify/react/styles.css"

export default function Spring({ stiffness = 180, damping = 18 }: { stiffness?: number; damping?: number }) {
  const frame = useRef(0)
  const [position, setPosition] = useState(0)
  const [status, setStatus] = useState("Ready")
  useEffect(() => () => cancelAnimationFrame(frame.current), [])
  function replay() {
    cancelAnimationFrame(frame.current)
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setPosition(1)
      setStatus("Settled immediately")
      return
    }
    setPosition(0)
    setStatus("Moving")
    let state = { value: 0, velocity: 0 }
    let last = performance.now()
    function advance(now: number) {
      state = stepSpring(state, 1, (now - last) / 1000, { stiffness, damping })
      last = now
      if (isSettled(state, 1)) {
        setPosition(1)
        setStatus("Settled")
        return
      }
      setPosition(state.value)
      frame.current = requestAnimationFrame(advance)
    }
    frame.current = requestAnimationFrame(advance)
  }
  return (
    <div style={{ display: "grid", gap: "var(--lq-space-12)", justifyItems: "start" }}>
      <div
        style={{
          width: "min(100%, 26rem)",
          height: 48,
          background: "var(--lq-color-action-tinted)",
          borderRadius: 24,
          position: "relative",
        }}
      >
        <div
          style={{
            position: "absolute",
            insetBlockStart: 8,
            insetInlineStart: `${5 + position * 65}%`,
            width: 32,
            height: 32,
            borderRadius: "50%",
            background: "var(--lq-color-accent)",
          }}
        />
      </div>
      <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: "var(--lq-space-12)" }}>
        <Button aria-label="Replay spring" onClick={replay}>
          Replay spring
        </Button>
        <Text role="status">{status}</Text>
      </div>
    </div>
  )
}
