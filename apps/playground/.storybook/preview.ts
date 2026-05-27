import type { Preview } from "@storybook/react"
// Token custom properties (macOS variant) must load first so every
// var(--lq-*) reference downstream resolves. Then the glass engine surface
// styles. Component styles (styles.css) ride along with each component import.
import "@liquidify/tokens/variables.css"
import "@liquidify/glass/glass.css"

const preview: Preview = {
  parameters: {
    backgrounds: { disable: true },
    controls: { expanded: true },
  },
}

export default preview
