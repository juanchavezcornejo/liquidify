"use client"

import { Button, Theme, useThemeContext, type ThemeScheme } from "@liquidify/react"
import { useState } from "react"
import { createPortal } from "react-dom"
import { AppearancePicker } from "./appearance-picker"
import "@liquidify/react/styles.css"
import "./layout.css"

function PortalNotice() {
  const [open, setOpen] = useState(false)
  const [direction, setDirection] = useState("ltr")
  const theme = useThemeContext()
  const notice = (
    <aside dir={direction} className="theme-example theme-portal" aria-label="Portalled appearance notice">
      <div className="theme-panel">
        <strong>Proof ready</strong>
        <p>The station guide is ready to review.</p>
      </div>
    </aside>
  )
  return (
    <>
      <Button
        variant="plain"
        aria-label="Toggle portalled notice"
        aria-expanded={open}
        onClick={event => {
          setDirection(getComputedStyle(event.currentTarget).direction)
          setOpen(value => !value)
        }}
      >
        Toggle portalled notice
      </Button>
      {open && createPortal(
        theme ? <Theme type={theme.type}>{notice}</Theme> : notice,
        document.body,
      )}
    </>
  )
}

export default function ThemePortals() {
  const [scheme, setScheme] = useState<ThemeScheme>("dark")
  return (
    <div data-doc-example className="theme-example" data-preview="overlay">
      <AppearancePicker value={scheme} onChange={setScheme} />
      <Theme type={scheme}>
        <section className="theme-panel">
          <p>The notice opens at the document body.</p>
          <PortalNotice />
        </section>
      </Theme>
    </div>
  )
}
