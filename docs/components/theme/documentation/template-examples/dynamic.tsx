"use client"
import { useId, useState } from "react"
import { Theme, type ThemeScheme } from "@liquidify/react"
import "@liquidify/react/styles.css"
import "./layout.css"

export default function DynamicTheme() {
  const [scheme, setScheme] = useState<ThemeScheme>("system")
  const id = useId()
  return <div data-doc-example className="theme-example">
    <label htmlFor={`${id}-scheme`}>Preview appearance
      <select id={`${id}-scheme`} value={scheme} onChange={event => setScheme(event.target.value as ThemeScheme)}>
        <option value="system">System</option><option value="light">Light</option><option value="dark">Dark</option>
      </select>
    </label>
    <Theme type={scheme}><section className="theme-panel" aria-label="Message preview">
      <p>This preview follows the selected appearance.</p>
      <label htmlFor={`${id}-draft`}>Message draft<input id={`${id}-draft`} defaultValue="Your draft stays here when appearance changes." /></label>
    </section></Theme>
  </div>
}
