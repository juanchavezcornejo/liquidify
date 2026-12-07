import { Text } from "@liquidify/react/text"
import { Theme } from "@liquidify/react"
import "@liquidify/react/styles.css"
import "./layout.css"

export default function NestedThemes() {
  return (
    <div data-doc-example className="theme-example theme-columns">
      <Theme type="light">
        <section className="theme-panel" aria-label="Light scope">
          <Text as="strong" variant="inherit" color="inherit" weight="bold">Print proof · Light</Text>
          <Text as="p">Station guide, first edition</Text>
          <Theme type="dark">
            <section className="theme-panel" aria-label="Nested dark scope">
              <Text as="strong" variant="inherit" color="inherit" weight="bold">Cover · Dark</Text>
              <Text as="p">Night trains of Europe</Text>
            </section>
          </Theme>
        </section>
      </Theme>
      <Theme type="dark">
        <section className="theme-panel" aria-label="Dark sibling scope">
          <Text as="strong" variant="inherit" color="inherit" weight="bold">Screen proof · Dark</Text>
          <Text as="p">Station guide, first edition</Text>
          <Theme type="system">
            <section className="theme-panel" aria-label="Nested system scope">
              <Text as="strong" variant="inherit" color="inherit" weight="bold">Reader preview · System</Text>
              <Text as="p">Night trains of Europe</Text>
            </section>
          </Theme>
        </section>
      </Theme>
    </div>
  )
}
