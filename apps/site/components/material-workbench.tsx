"use client"

import { Backdrop, Material, Theme } from "@liquidify/glass"
import { Button, Toggle } from "@liquidify/react"
import { useState } from "react"

type ThemeType = "light" | "dark" | "system"
type MaterialType = "frosted" | "regular" | "clear"
type TintType = "blue" | "purple" | "green" | "orange"

export function MaterialWorkbench() {
  const [theme, setTheme] = useState<ThemeType>("light")
  const [material, setMaterial] = useState<MaterialType>("regular")
  const [tint, setTint] = useState<TintType>("blue")

  return (
    <div className="workbench-wrap">
      <div className="workbench">
        <div className="workbench-toolbar">
          <label>Theme
            <select value={theme} onChange={(event) => setTheme(event.target.value as ThemeType)}>
              <option value="light">Light</option><option value="dark">Dark</option><option value="system">System</option>
            </select>
          </label>
          <label>Material
            <select value={material} onChange={(event) => setMaterial(event.target.value as MaterialType)}>
              <option value="frosted">Frosted</option><option value="regular">Regular</option><option value="clear">Clear</option>
            </select>
          </label>
          <label>Tint
            <select value={tint} onChange={(event) => setTint(event.target.value as TintType)}>
              <option value="blue">Blue</option><option value="purple">Purple</option><option value="green">Green</option><option value="orange">Orange</option>
            </select>
          </label>
        </div>
        <Theme type={theme}>
          <Material default={material}>
            <Backdrop type="low">
              <div className="workbench-canvas">
                <div className="workbench-card lq-glass-surface">
                  <h2>Focus mode</h2>
                  <p>Quiet notifications while the work matters.</p>
                  <div className="workbench-actions">
                    <Toggle aria-label="Focus mode" defaultChecked tint={tint} />
                    <div>
                      <Button variant="glass" tint={tint}>Later</Button>
                      <Button variant="glassProminent" tint={tint}>Start</Button>
                    </div>
                  </div>
                </div>
              </div>
            </Backdrop>
          </Material>
        </Theme>
      </div>
    </div>
  )
}
