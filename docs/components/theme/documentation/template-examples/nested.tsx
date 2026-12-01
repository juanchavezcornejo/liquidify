import { Theme } from "@liquidify/react"
import "@liquidify/react/styles.css"
import "./layout.css"

export default function NestedThemes() {
  return (
    <div data-doc-example className="theme-example theme-columns">
      <Theme type="light">
        <section className="theme-panel" aria-label="Light scope">
          <strong>Print proof · Light</strong>
          <p>Station guide, first edition</p>
          <Theme type="dark">
            <section className="theme-panel" aria-label="Nested dark scope">
              <strong>Cover · Dark</strong>
              <p>Night trains of Europe</p>
            </section>
          </Theme>
        </section>
      </Theme>
      <Theme type="dark">
        <section className="theme-panel" aria-label="Dark sibling scope">
          <strong>Screen proof · Dark</strong>
          <p>Station guide, first edition</p>
          <Theme type="system">
            <section className="theme-panel" aria-label="Nested system scope">
              <strong>Reader preview · System</strong>
              <p>Night trains of Europe</p>
            </section>
          </Theme>
        </section>
      </Theme>
    </div>
  )
}
