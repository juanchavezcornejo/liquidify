import { Theme } from "@liquidify/react"
import { LiquidTokenProvider } from "@liquidify/glass"
import "@liquidify/react/styles.css"
import "./layout.css"

export default function ThemeTokens() {
  return <div data-doc-example className="theme-example">
    <LiquidTokenProvider tokens={{ "--lq-color-label-primary-light": "#123456", "--lq-color-label-primary-dark": "#fedcba" }}>
      <div className="theme-columns"><Theme type="light"><section className="theme-panel"><strong>Custom light label</strong><p>The token provider wraps the scheme scope.</p></section></Theme>
      <Theme type="dark"><section className="theme-panel"><strong>Custom dark label</strong><p>Each appearance has a matching foreground.</p></section></Theme></div>
    </LiquidTokenProvider>
  </div>
}
