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
import { GlassRoot } from "@liquidify/glass"
import type { Decorator } from "@storybook/react"
import { type CSSProperties, type ReactElement, type ReactNode, useEffect, useMemo } from "react"
import { LAB_BACKGROUND_COMPONENTS, type LabBackgroundToolbarValue } from "./backgrounds"

type LabMotion = "static" | "animated"
type LabLayout = "solo" | "split"
type LabPlatform = "macos" | "ipados" | "ios"

interface LabGlobals {
  readonly labBackground?: LabBackgroundToolbarValue
  readonly labMotion?: LabMotion
  readonly labLayout?: LabLayout
  readonly labPlatform?: LabPlatform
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
 * LQ-425 — mirror the Lab platform toolbar onto `<html data-platform>`. The
 * L1 refraction filter reads `--lq-glass-engine-*` from the root element and
 * re-emits its turbulence / displacement attrs on mutation, so a platform
 * swap repaints refraction without remounting stories.
 */
export const labPlatformDecorator: Decorator = (Story, context) => {
  // A story can own `<html data-platform>` itself (the Panels page stamps it from
  // its `platform` query param via GlassPanelStack so the deterministic e2e can
  // sweep platforms). When it does, this decorator must NOT stamp — its toolbar
  // default (macOS) would race and overwrite the per-cell platform, silently
  // rendering every platform cell as macOS (LQ-517). The effect still runs
  // (hook order stays stable) but no-ops, leaving GlassPanelStack's stamp.
  const owns = context.parameters?.labOwnsPlatform === true
  const globals = (context.globals ?? {}) as LabGlobals
  const platform = globals.labPlatform ?? "macos"
  useEffect(() => {
    if (owns) return
    if (typeof document === "undefined") return
    const root = document.documentElement
    const previous = root.getAttribute("data-platform")
    root.setAttribute("data-platform", platform)
    return () => {
      if (previous === null) {
        root.removeAttribute("data-platform")
      } else {
        root.setAttribute("data-platform", previous)
      }
    }
  }, [platform, owns])
  return <Story />
}

/**
 * LQ-509 — mount the glass engine once for the whole iframe. `GlassRoot`
 * injects the 6 material × perf SVG refraction filters into a hidden host;
 * without it every surface's `.lq-glass::before` references a `url(#…)` filter
 * that does not exist, so the lens layer renders nothing. Placed outermost
 * (first in the `decorators` array) so a single host serves every story —
 * including both panes of the split light/dark layout. `perf="high"` matches
 * the Refraction Lab default and opts surfaces into the edge-lensing subgraph.
 */
export const glassRootDecorator: Decorator = (Story) => (
  <GlassRoot perf="high">
    <Story />
  </GlassRoot>
)

export const labGlobalTypes = {
  labPlatform: {
    name: "Lab platform",
    description: "Stamp <html data-platform> so refraction tokens swap per Apple platform (LQ-425).",
    defaultValue: "macos",
    toolbar: {
      icon: "globe",
      items: [
        { value: "macos", title: "macOS" },
        { value: "ipados", title: "iPadOS" },
        { value: "ios", title: "iOS" },
      ],
      dynamicTitle: true,
    },
  },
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
