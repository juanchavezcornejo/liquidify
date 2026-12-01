"use client"

import { TextField, Theme, useThemeContext, type ThemeScheme } from "@liquidify/react"
import { useId, useState } from "react"
import { AppearancePicker } from "./appearance-picker"
import "@liquidify/react/styles.css"
import "./layout.css"

function MessagePreview() {
  const theme = useThemeContext()
  const id = useId()
  return (
    <section className="theme-panel" aria-label="Message preview">
      <p>Declared appearance: {theme?.type}</p>
      <label htmlFor={id}>Message draft</label>
      <TextField id={id} defaultValue="The first proof is ready." />
    </section>
  )
}

export default function DynamicTheme() {
  const [scheme, setScheme] = useState<ThemeScheme>("system")
  return (
    <div data-doc-example className="theme-example">
      <AppearancePicker value={scheme} onChange={setScheme} />
      <Theme type={scheme}><MessagePreview /></Theme>
    </div>
  )
}
