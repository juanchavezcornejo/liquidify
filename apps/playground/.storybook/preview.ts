import type { Preview } from "@storybook/react"
// Token custom properties (macOS variant) must load first so every
// var(--lq-*) reference downstream resolves. Then the glass engine surface
// styles. Component styles (styles.css) ride along with each component import.
import "@liquidify/tokens/variables.css"
import "@liquidify/glass/glass.css"
// LQ-425 — scopes the four --lq-glass-engine-* tokens under
// :root[data-platform="…"] so the platform toolbar swap repaints refraction
// without remounting stories. Generated from the canonical JSON sources at
// packages/@liquidify/tokens/src/raw/<platform>/glass-engine.json by
// scripts/codegen/glass-engine.mjs; do not edit by hand.
import "../src/lab/generated/platform-tokens.generated.css"
// Material fill + blur + vibrant CSS vars per platform × material tier.
// Generated from packages/@liquidify/tokens/src/raw/<platform>/material.json
// by scripts/codegen/material-tokens.mjs; do not edit by hand.
import "../src/lab/generated/material-tokens.generated.css"
import { labDecorator, labGlobalTypes, labPlatformDecorator } from "../src/lab/LabDecorator"

const preview: Preview = {
  parameters: {
    backgrounds: { disable: true },
    controls: { expanded: true },
  },
  globalTypes: labGlobalTypes,
  decorators: [labPlatformDecorator, labDecorator],
}

export default preview
