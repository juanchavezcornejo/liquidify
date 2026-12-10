"use client"

import { GlassPrimitive, useLiquidLens } from "@liquidify/glass"
import { Button } from "@liquidify/react"
import { useRef, useState } from "react"
import "@liquidify/react/styles.css"
import "@liquidify/glass/glass.css"

export default function Lens() {
  const track = useRef<HTMLDivElement>(null)
  const thumb = useRef<HTMLDivElement>(null)
  const lens = useLiquidLens(thumb, { shape: "pill" })
  const [end, setEnd] = useState(false)
  return (
    <div style={{ display: "grid", gap: "var(--lq-space-16)", justifyItems: "start" }}>
      <div
        ref={track}
        style={{
          inlineSize: "min(100%, 13rem)",
          blockSize: 48,
          position: "relative",
          boxSizing: "border-box",
          padding: 8,
          background: "linear-gradient(115deg,#69a8b6,#ecd09a,#ad81af)",
          borderRadius: 24,
        }}
      >
        <GlassPrimitive
          ref={thumb}
          shape="pill"
          style={{
            width: 48,
            height: 32,
            borderRadius: 32,
            position: "absolute",
            top: 8,
            left: "clamp(8px, calc(8px + var(--lq-lens-x, 0px)), max(8px, calc(100% - 56px)))",
          }}
        />
      </div>
      <Button
        aria-label="Move lens"
        onClick={() => {
          const travel = Math.max(0, (track.current?.clientWidth ?? 0) - 64)
          lens?.moveTo(end ? 0 : travel, { immediate: matchMedia("(prefers-reduced-motion: reduce)").matches })
          setEnd(!end)
        }}
      >
        Move lens
      </Button>
    </div>
  )
}
