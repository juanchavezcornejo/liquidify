"use client"
import { useState } from "react"
import { createPortal } from "react-dom"
import { Theme, useThemeContext, type ThemeScheme } from "@liquidify/react"
import "@liquidify/react/styles.css"
import "./layout.css"

function PortalNotice() {
  const [open, setOpen] = useState(false)
  const theme = useThemeContext()
  return <><button type="button" onClick={() => setOpen(value => !value)} aria-expanded={open}>Toggle portalled notice</button>
    {open && createPortal(<Theme type={theme?.type ?? "system"}>
      <aside className="theme-example theme-portal" aria-label="Portalled appearance notice"><div className="theme-panel"><strong>A scope at the destination</strong><p>This nonmodal notice follows the declared scheme of its React owner.</p></div></aside>
    </Theme>, document.body)}
  </>
}
export default function ThemePortals() {
  const [scheme, setScheme] = useState<ThemeScheme>("dark")
  return <div data-doc-example className="theme-example" data-preview="overlay">
    <label>Preview appearance<select value={scheme} onChange={event => setScheme(event.target.value as ThemeScheme)}><option value="light">Light</option><option value="dark">Dark</option><option value="system">System</option></select></label>
    <Theme type={scheme}><section className="theme-panel"><p>The notice is placed in the document body, outside this DOM scope.</p><PortalNotice /></section></Theme>
  </div>
}
