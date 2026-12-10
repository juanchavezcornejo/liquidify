"use client"

import { Theme } from "@liquidify/react"
import { Text } from "@liquidify/react/text"
import "@liquidify/react/styles.css"

export default function NestedThemes() {
  return (
    <div
      style={{
        display: "grid",
        justifyItems: "start",
        alignContent: "start",
        gap: "var(--lq-space-12)",
        gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 14rem), 1fr))",
      }}
    >
      <Theme type="light">
        <section
          style={{
            display: "grid",
            justifyItems: "start",
            alignContent: "start",
            gap: "var(--lq-space-12)",
            padding: "var(--lq-space-16)",
            borderRadius: "var(--lq-radius-14)",
            background: "Canvas",
            color: "CanvasText",
            border: "1px solid currentColor",
          }}
          aria-label="Light scope"
        >
          <Text weight="semibold">Print proof · Light</Text>
          <Text as="p">Station guide, first edition</Text>
          <Theme type="dark">
            <section
              style={{
                display: "grid",
                justifyItems: "start",
                alignContent: "start",
                gap: "var(--lq-space-12)",
                padding: "var(--lq-space-16)",
                borderRadius: "var(--lq-radius-14)",
                background: "Canvas",
                color: "CanvasText",
                border: "1px solid currentColor",
              }}
              aria-label="Nested dark scope"
            >
              <Text weight="semibold">Cover · Dark</Text>
              <Text as="p">Night trains of Europe</Text>
            </section>
          </Theme>
        </section>
      </Theme>
      <Theme type="dark">
        <section
          style={{
            display: "grid",
            justifyItems: "start",
            alignContent: "start",
            gap: "var(--lq-space-12)",
            padding: "var(--lq-space-16)",
            borderRadius: "var(--lq-radius-14)",
            background: "Canvas",
            color: "CanvasText",
            border: "1px solid currentColor",
          }}
          aria-label="Dark sibling scope"
        >
          <Text weight="semibold">Screen proof · Dark</Text>
          <Text as="p">Station guide, first edition</Text>
          <Theme type="system">
            <section
              style={{
                display: "grid",
                justifyItems: "start",
                alignContent: "start",
                gap: "var(--lq-space-12)",
                padding: "var(--lq-space-16)",
                borderRadius: "var(--lq-radius-14)",
                background: "Canvas",
                color: "CanvasText",
                border: "1px solid currentColor",
              }}
              aria-label="Nested system scope"
            >
              <Text weight="semibold">Reader preview · System</Text>
              <Text as="p">Night trains of Europe</Text>
            </section>
          </Theme>
        </section>
      </Theme>
    </div>
  )
}
