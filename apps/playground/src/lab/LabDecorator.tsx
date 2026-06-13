/**
 * Refraction Lab story decorator (LQ-424).
 *
 * Wraps every Storybook story in a relatively-positioned host and
 * paints the selected Lab background behind it via absolute inset:0
 * + z-index:-1. The decorator only rerenders the background tree when
 * the toolbar selection changes (memoised on `labBackground`); story
 * content and side-by-side colour-scheme panes remain mounted, so a
 * background switch does not remount the subject — required by
 * acceptance criterion #2 of LQ-424.
 *
 * `labLayout=split` renders the wrapped story twice side-by-side under
 * independent `color-scheme: light` / `color-scheme: dark` panes, the
 * minimum surface needed to grade glass tint against both modes in a
 * single screenshot baseline.
 */
import { Backdrop, type GlassMaterial, Material } from "@liquidify/glass"
import type { Decorator } from "@storybook/react"
import { type CSSProperties, type ReactElement, type ReactNode, useMemo } from "react"
import { LAB_BACKGROUND_COMPONENTS, type LabBackgroundToolbarValue } from "./backgrounds"

type LabMotion = "static" | "animated"
type LabLayout = "solo" | "split"
/** Toolbar material: the `default` sentinel keeps the engine's built-in default. */
type LabMaterial = "default" | GlassMaterial

interface LabGlobals {
  readonly labBackground?: LabBackgroundToolbarValue
  readonly labMotion?: LabMotion
  readonly labLayout?: LabLayout
  readonly labMaterial?: LabMaterial
}

const FULL_BLEED: CSSProperties = {
  position: "relative",
  width: "100%",
  minHeight: "100vh",
  // Backgrounds paint via inset:0; the surface itself stays transparent
  // so the absolute background layer governs the visible host colour.
  background: "transparent",
}

const SPLIT_PANE: CSSProperties = {
  position: "relative",
  flex: "1 1 0",
  minWidth: 0,
  minHeight: "100vh",
}

const SPLIT_ROW: CSSProperties = {
  display: "flex",
  flexDirection: "row",
  width: "100%",
  minHeight: "100vh",
}

const STORY_BLEED: CSSProperties = {
  position: "relative",
  width: "100%",
  minHeight: "100vh",
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  padding: "24px",
  boxSizing: "border-box",
}

interface PaneProps {
  readonly background: LabBackgroundToolbarValue
  readonly motion: LabMotion
  readonly children: ReactNode
  readonly scheme?: "light" | "dark"
}

const BackgroundLayer = ({ background }: { background: LabBackgroundToolbarValue }): ReactElement | null => {
  // Memo prevents the background subtree from rerendering on story-arg
  // changes; the wrapper key is stable per toolbar selection. `none` is now a
  // real component (the plain system backdrop), not a paint-nothing sentinel.
  return useMemo(() => {
    const Component = LAB_BACKGROUND_COMPONENTS[background]
    return <Component />
  }, [background])
}

const LabPane = ({ background, motion, children, scheme }: PaneProps): ReactElement => {
  const style: CSSProperties = scheme
    ? { ...SPLIT_PANE, colorScheme: scheme, background: scheme === "dark" ? "#000000" : "#ffffff" }
    : FULL_BLEED
  return (
    <div data-lab-pane={scheme ?? "solo"} data-lab-motion={motion} style={style}>
      <BackgroundLayer background={background} />
      <div style={STORY_BLEED}>{children}</div>
    </div>
  )
}

export const labDecorator: Decorator = (Story, context) => {
  const globals = (context.globals ?? {}) as LabGlobals
  const background = globals.labBackground ?? "checker"
  const motion = globals.labMotion ?? "static"
  const layout = globals.labLayout ?? "solo"

  // A story can opt out of the decorator-painted background when it owns its own
  // backdrop (LQ-515 — the Panels page renders the toolbar background *inside* its
  // phone frame via GlassPanelStack; a second full-bleed copy here would
  // double-paint and fight the frame). Such stories still drive their in-frame bg
  // from the same `labBackground` toolbar global.
  if (context.parameters?.labOwnsBackground === true) {
    return (
      <div data-lab-layout="solo" style={FULL_BLEED}>
        <div style={STORY_BLEED}>
          <Story />
        </div>
      </div>
    )
  }

  if (layout === "split") {
    return (
      <div data-lab-layout="split" style={SPLIT_ROW}>
        <LabPane background={background} motion={motion} scheme="light">
          <Story />
        </LabPane>
        <LabPane background={background} motion={motion} scheme="dark">
          <Story />
        </LabPane>
      </div>
    )
  }

  return (
    <div data-lab-layout="solo" style={FULL_BLEED}>
      <LabPane background={background} motion={motion}>
        <Story />
      </LabPane>
    </div>
  )
}

/**
 * LQ-509 — mount the glass engine once for the whole iframe. `Material`
 * injects the 6 material × perf SVG refraction filters into a hidden host;
 * without it every surface's `.lq-glass::before` references a `url(#…)` filter
 * that does not exist, so the lens layer renders nothing. Placed outermost
 * (first in the `decorators` array) so a single host serves every story —
 * including both panes of the split light/dark layout. A nested high-volatility
 * `Backdrop` scope matches the Refraction Lab default and opts surfaces into
 * the edge-lensing subgraph (§24.6).
 */
export const glassRootDecorator: Decorator = (Story, context) => {
  const { labMaterial = "default" } = (context.globals ?? {}) as LabGlobals
  // The `default` sentinel keeps `<Material>`'s built-in default (regular);
  // any concrete tier re-scopes the default for every surface that omits its
  // own `material` prop (§24.4 — prop ?? context ?? regular).
  const materialProps = labMaterial === "default" ? {} : { default: labMaterial }
  return (
    <Material {...materialProps}>
      <Backdrop type="high">
        <Story />
      </Backdrop>
    </Material>
  )
}

export const labGlobalTypes = {
  labBackground: {
    name: "Lab background",
    description: "Refraction Lab background harness (LQ-424).",
    defaultValue: "checker",
    toolbar: {
      icon: "photo",
      items: [
        { value: "none", title: "None" },
        { value: "checker", title: "Checker" },
        { value: "stripes", title: "Stripes" },
        { value: "diagonal", title: "Diagonal" },
        { value: "photo", title: "Photo" },
        { value: "gradient", title: "Gradient" },
        { value: "text", title: "Text" },
      ],
      dynamicTitle: true,
    },
  },
  labMaterial: {
    name: "Lab material",
    description: "Default glass material for surfaces that don't set their own (§24.4).",
    defaultValue: "default",
    toolbar: {
      icon: "contrast",
      items: [
        { value: "default", title: "Default (regular)" },
        { value: "frosted", title: "Frosted" },
        { value: "regular", title: "Regular" },
        { value: "clear", title: "Clear" },
      ],
      dynamicTitle: true,
    },
  },
  labMotion: {
    name: "Lab motion",
    description: "Animate select backgrounds (honours prefers-reduced-motion).",
    defaultValue: "static",
    toolbar: {
      icon: "play",
      items: [
        { value: "static", title: "Static" },
        { value: "animated", title: "Animated" },
      ],
      dynamicTitle: true,
    },
  },
  labLayout: {
    name: "Lab layout",
    description: "Solo story or split light/dark side-by-side.",
    defaultValue: "solo",
    toolbar: {
      icon: "sidebyside",
      items: [
        { value: "solo", title: "Solo" },
        { value: "split", title: "Split light/dark" },
      ],
      dynamicTitle: true,
    },
  },
} as const
