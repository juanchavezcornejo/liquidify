import { Text } from "@liquidify/react/text"
import { LiquidTokenProvider } from "@liquidify/glass"
import { Theme } from "@liquidify/react"
import "@liquidify/react/styles.css"
import "./layout.css"

export default function ThemeTokens() {
  return (
    <div data-doc-example className="theme-example">
      <LiquidTokenProvider tokens={{
        "--lq-color-label-primary-light": "#123456",
        "--lq-color-label-primary-dark": "#fedcba",
      }}>
        <div className="theme-columns">
          <Theme type="light">
            <section className="theme-panel">
              <Text as="strong" variant="inherit" color="inherit" weight="bold">Custom light label</Text>
              <Text as="p">Station guide · First edition</Text>
            </section>
          </Theme>
          <Theme type="dark">
            <section className="theme-panel">
              <Text as="strong" variant="inherit" color="inherit" weight="bold">Custom dark label</Text>
              <Text as="p">Station guide · First edition</Text>
            </section>
          </Theme>
        </div>
      </LiquidTokenProvider>
    </div>
  )
}
