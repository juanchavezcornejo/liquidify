"use client"

import { type GlassMaterial, GlassPrimitive, type GlassShape } from "@liquidify/glass"
import { Button, Text } from "@liquidify/react"
import { useState } from "react"
import "@liquidify/react/styles.css"
import "@liquidify/glass/glass.css"

export default function Surface({
  material = "regular",
  compare = "none",
}: {
  material?: GlassMaterial
  compare?: "none" | "materials" | "shapes" | "backdrops"
}) {
  const [evening, setEvening] = useState(false)
  const materials: GlassMaterial[] = compare === "materials" ? ["clear", "regular", "frosted"] : [material]
  const shapes: GlassShape[] = compare === "shapes" ? ["rect", "pill", "circle", "squircle"] : ["rect"]
  return (
    <div style={{ display: "grid", gap: "var(--lq-space-12)", justifyItems: "start" }}>
      <section
        aria-label="Material samples"
        style={{
          display: "flex",
          flexWrap: "wrap",
          alignItems: "center",
          gap: "var(--lq-space-16)",
          padding: "clamp(var(--lq-space-12), 4vw, var(--lq-space-24))",
          borderRadius: "var(--lq-radius-12)",
          width: "100%",
          boxSizing: "border-box",
          background: evening
            ? "repeating-linear-gradient(115deg,#39355d,#855584 64px,#edab90 120px)"
            : "repeating-linear-gradient(115deg,#77c5c1,#477fae 64px,#e4c797 120px)",
        }}
      >
        {materials.flatMap((tier) =>
          shapes.map((shape) => (
            <div key={tier + shape} style={{ display: "grid", gap: "var(--lq-space-8)" }}>
              <GlassPrimitive
                material={tier}
                shape={shape}
                style={{
                  width: shape === "circle" ? 72 : 104,
                  height: 72,
                  borderRadius: shape === "circle" || shape === "pill" ? 99 : 16,
                }}
              />
              <div
                style={{
                  background: "#fff",
                  color: "#222",
                  colorScheme: "light",
                  padding: "2px 8px",
                  borderRadius: 8,
                  justifySelf: "start",
                }}
              >
                <Text color="primary">{compare === "shapes" ? shape : tier}</Text>
              </div>
            </div>
          )),
        )}
      </section>
      {(compare === "backdrops" || compare === "none") && (
        <Button aria-label="Change backdrop" onClick={() => setEvening(!evening)}>
          Change backdrop
        </Button>
      )}
    </div>
  )
}
