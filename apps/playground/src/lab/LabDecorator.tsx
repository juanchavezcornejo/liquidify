/**
 * Refraction Lab story decorator.
 *
 * Every story gets: a full-bleed toolbar background, the three engine root
 * providers (Theme / Material / Backdrop) wired to toolbar globals, and a
 * free-drag content wrapper so engineers can pull components across any
 * background region to verify glass refraction.
 *
 * Stories that set `parameters.labScrollable = true` render in normal document
 * flow with a fixed-position background instead — used for long-form pages
 * (Tokens) where the content exceeds one viewport height.
 */
import {
  Backdrop,
  type BackdropType,
  type ContrastLevel,
  type GlassMaterial,
  IncreaseContrast,
  Material,
  Theme,
  type ThemeScheme,
} from "@liquidify/glass"
import type { Decorator } from "@storybook/react"
import { type CSSProperties, type ReactElement, type ReactNode, useMemo, useRef, useState } from "react"
import { LAB_BACKGROUND_COMPONENTS, type LabBackgroundToolbarValue } from "./backgrounds"

/** Toolbar material — `default` sentinel keeps the engine's built-in default (regular). */
type LabMaterial = "default" | GlassMaterial
type LabGrid = "off" | "on"

interface LabGlobals {
  readonly labBackground?: LabBackgroundToolbarValue
  readonly labMaterial?: LabMaterial
  readonly labTheme?: ThemeScheme
  readonly labBackdrop?: BackdropType
  readonly labGrid?: LabGrid
  readonly labContrast?: ContrastLevel
}

const FULL_BLEED: CSSProperties = {
  position: "relative",
  width: "100%",
  height: "100vh",
  overflow: "hidden",
  background: "transparent",
}

const HANDLE: CSSProperties = {
  position: "absolute",
  top: -20,
  left: "50%",
  transform: "translateX(-50%)",
  width: 44,
  height: 4,
  borderRadius: 2,
  background: "rgba(120,120,128,0.4)",
  cursor: "grab",
  touchAction: "none",
  userSelect: "none",
}

const GRID_BASE: CSSProperties = {
  inset: 0,
  zIndex: 0,
  pointerEvents: "none",
  backgroundImage: [
    "linear-gradient(rgba(0,0,200,0.08) 1px, transparent 1px)",
    "linear-gradient(90deg, rgba(0,0,200,0.08) 1px, transparent 1px)",
  ].join(", "),
  backgroundSize: "20px 20px",
}

const GRID_ABS: CSSProperties = { ...GRID_BASE, position: "absolute" }
const GRID_FIXED: CSSProperties = { ...GRID_BASE, position: "fixed" }

interface PaneProps {
  readonly background: LabBackgroundToolbarValue
  readonly grid: LabGrid
  readonly scheme: string
  readonly children: ReactNode
}

const BackgroundLayer = ({ background }: { background: LabBackgroundToolbarValue }): ReactElement | null =>
  // Memo prevents the background subtree from rerendering on story-arg
  // changes; background component only remounts when toolbar selection changes.
  useMemo(() => {
    const Component = LAB_BACKGROUND_COMPONENTS[background]
    return <Component />
  }, [background])

const LabPane = ({ background, grid, scheme, children }: PaneProps): ReactElement => (
  <div data-lab-pane="solo" style={{ ...FULL_BLEED, colorScheme: scheme }}>
    <BackgroundLayer background={background} />
    {grid === "on" && <div style={GRID_ABS} />}
    {children}
  </div>
)

const DraggableContent = ({ children }: { readonly children: ReactNode }): ReactElement => {
  const [offset, setOffset] = useState({ x: 0, y: 0 })
  const drag = useRef({ active: false, startX: 0, startY: 0, ox: 0, oy: 0 })

  return (
    <div
      style={{
        position: "absolute",
        top: "50%",
        left: "50%",
        transform: `translate(calc(-50% + ${offset.x}px), calc(-50% + ${offset.y}px))`,
        zIndex: 1,
      }}
    >
      <div
        style={HANDLE}
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId)
          drag.current = { active: true, startX: e.clientX, startY: e.clientY, ox: offset.x, oy: offset.y }
        }}
        onPointerMove={(e) => {
          if (!drag.current.active) return
          setOffset({
            x: drag.current.ox + (e.clientX - drag.current.startX),
            y: drag.current.oy + (e.clientY - drag.current.startY),
          })
        }}
        onPointerUp={() => {
          drag.current.active = false
        }}
        onPointerCancel={() => {
          drag.current.active = false
        }}
      />
      {children}
    </div>
  )
}

export const labDecorator: Decorator = (Story, context) => {
  const globals = (context.globals ?? {}) as LabGlobals
  const background = globals.labBackground ?? "checker"
  const grid = globals.labGrid ?? "off"
  // This decorator renders OUTSIDE glassRootDecorator's <Theme>, so the
  // background pane never inherits the toolbar scheme — carry it here so a
  // background's light-dark() (e.g. NoneBackground white/black) resolves to the
  // active theme, not the OS. system → "light dark" (follow OS), else explicit.
  const labTheme = globals.labTheme ?? "light"
  const scheme = labTheme === "system" ? "light dark" : labTheme

  // Scrollable is the DEFAULT so every story's content can scroll; full-bleed
  // (centered, clipped) panes opt OUT with `parameters: { labScrollable: false }`.
  if (context.parameters?.labScrollable !== false) {
    return (
      <div
        data-lab-pane="scroll"
        style={{ position: "relative", width: "100%", minHeight: "100vh", colorScheme: scheme }}
      >
        <div style={{ position: "fixed", inset: 0, zIndex: -1, pointerEvents: "none" }}>
          <BackgroundLayer background={background} />
        </div>
        {grid === "on" && <div style={GRID_FIXED} />}
        <div style={{ position: "relative", padding: "var(--lq-space-24)" }}>
          <Story />
        </div>
      </div>
    )
  }

  return (
    <LabPane background={background} grid={grid} scheme={scheme}>
      <DraggableContent>
        <Story />
      </DraggableContent>
    </LabPane>
  )
}

/**
 * Mounts the three engine root providers once per iframe so every story
 * inherits the toolbar-selected Theme, Material default, and Backdrop
 * volatility scope without opt-in.
 */
export const glassRootDecorator: Decorator = (Story, context) => {
  const {
    labMaterial = "default",
    labTheme = "light",
    labBackdrop = "high",
    labContrast = "auto",
  } = (context.globals ?? {}) as LabGlobals
  const materialProps = labMaterial === "default" ? {} : { default: labMaterial as GlassMaterial }
  return (
    <Theme type={labTheme}>
      <Material {...materialProps}>
        <Backdrop type={labBackdrop}>
          <IncreaseContrast level={labContrast}>
            <Story />
          </IncreaseContrast>
        </Backdrop>
      </Material>
    </Theme>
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
  labGrid: {
    name: "Lab grid",
    description: "Toggle CSS layout grid overlay.",
    defaultValue: "off",
    toolbar: {
      icon: "grid",
      items: [
        { value: "off", title: "Grid off" },
        { value: "on", title: "Grid on" },
      ],
      dynamicTitle: false,
    },
  },
  labMaterial: {
    name: "Lab material",
    description: "Default glass material for surfaces that omit their own (§24.4).",
    defaultValue: "default",
    toolbar: {
      icon: "circlehollow",
      items: [
        { value: "default", title: "Default (regular)" },
        { value: "frosted", title: "Frosted" },
        { value: "regular", title: "Regular" },
        { value: "clear", title: "Clear" },
      ],
      dynamicTitle: true,
    },
  },
  labTheme: {
    name: "Lab theme",
    description: "Color scheme applied via <Theme> to the whole story.",
    defaultValue: "light",
    toolbar: {
      icon: "sun",
      items: [
        { value: "light", title: "Light", icon: "sun" },
        { value: "dark", title: "Dark", icon: "moon" },
        { value: "system", title: "System", icon: "mirror" },
      ],
      dynamicTitle: true,
    },
  },
  labBackdrop: {
    name: "Lab backdrop",
    description: "Backdrop volatility scope applied via <Backdrop> to the whole story.",
    defaultValue: "high",
    toolbar: {
      icon: "lightning",
      items: [
        { value: "static", title: "Static" },
        { value: "low", title: "Low" },
        { value: "high", title: "High" },
      ],
      dynamicTitle: true,
    },
  },
  labContrast: {
    name: "Lab contrast",
    description: "App-forced high contrast applied via <IncreaseContrast> (LQ-532).",
    defaultValue: "auto",
    toolbar: {
      icon: "accessibility",
      items: [
        { value: "auto", title: "Auto (OS)" },
        { value: "on", title: "On" },
        { value: "off", title: "Off" },
      ],
      dynamicTitle: true,
    },
  },
} as const
