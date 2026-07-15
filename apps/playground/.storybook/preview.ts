import type { Preview } from "@storybook/react"
// LQ-534 — load the library brand font (Inter) so the dev showcase renders
// --lq-font-family-sans's first choice instead of falling back to the system
// font. Storybook-only: the shipped library bundles no webfont by design
// (LQ-530). Weights 400/500/600/700 cover every weight the components use.
import "@fontsource/inter/400.css"
import "@fontsource/inter/500.css"
import "@fontsource/inter/600.css"
import "@fontsource/inter/700.css"
// Token custom properties (macOS variant) must load first so every
// var(--lq-*) reference downstream resolves. Then the glass engine surface
// styles.
import "@liquidify/tokens/variables.css"
import "@liquidify/tokens/system-color-classes.css"
import "@liquidify/glass/glass.css"
// The full react component stylesheet. Component `.tsx` files no longer
// side-effect-import styles.css (LQ-audit Phase 4 · §6.7 — per-component subpath
// CSS modules); the preview loads the aggregate so every story renders with the
// complete cascade, keeping the committed visual baselines byte-for-byte stable.
import "../../../packages/@liquidify/react/src/styles.css"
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
// Platform-scoped shadow tokens (glass-edge rim, ambient elevation, inset rim).
// variables.css ships only the macOS shadows at :root; this layers the active
// platform's shadow.json over them so an iOS surface renders iOS shadows.
// Generated from packages/@liquidify/tokens/src/raw/<platform>/shadow.json by
// scripts/codegen/shadow-tokens.mjs; do not edit by hand.
import "../src/lab/generated/shadow-tokens.generated.css"
import { glassRootDecorator, labDecorator, labGlobalTypes } from "../src/lab/LabDecorator"

const preview: Preview = {
  parameters: {
    // Disable the native background switcher entirely — we use labBackground
    // (custom toolbar global) for backgrounds and labGrid for the grid overlay.
    backgrounds: { disable: true },
    controls: { expanded: true },
    // fullscreen removes Storybook's default story padding so the decorator's
    // full-bleed background reaches the iframe edges.
    layout: "fullscreen",
    viewport: {
      viewports: {
        iPhoneSE: { name: "iPhone SE", styles: { width: "375px", height: "667px" } },
        iPhone14: { name: "iPhone 14", styles: { width: "390px", height: "844px" } },
        iPadMini: { name: "iPad Mini", styles: { width: "768px", height: "1024px" } },
      },
      defaultViewport: "responsive",
    },
  },
  globalTypes: labGlobalTypes,
  // glassRootDecorator first → outermost: Theme / Material / Backdrop providers
  // mounted once for the whole iframe, driven by toolbar globals.
  decorators: [glassRootDecorator, labDecorator],
}

export default preview
