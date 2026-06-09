/**
 * Fidelity board — background-keyed Apple-vs-engine side-by-side (LQ-514).
 *
 * Pixel-matching a different renderer (SwiftUI / Core Animation) is impossible,
 * so fidelity is a *visible, graded* checkpoint, not an automated diff. Pick a
 * Lab background from the toolbar; the board pins the real iOS capture for that
 * background — light and dark — beside the live {@link GlassPanelStack} engine
 * output over the *same* background, so you score it by eye against
 * `docs/fidelity-rubric.md`.
 *
 * Captures are served from `/screenshots/` (the repo-root `__screenshots__/` folder,
 * mapped via `staticDirs` in `.storybook/main.ts`); {@link screenshotUrl} derives
 * each URL. The real captures carry iOS OS chrome (status bar, header) the engine
 * stack deliberately omits — compare the panel region, not the chrome.
 */
import type { CSSProperties, ReactElement } from "react"
import type { LabBackgroundKind } from "../backgrounds"
import { GlassPanelStack, type PanelsParams } from "../GlassPanelStack"
import { screenshotUrl } from "./refs"

type Platform = PanelsParams["platform"]
type Scheme = "light" | "dark"
const SCHEMES: readonly Scheme[] = ["light", "dark"]

const BOARD: CSSProperties = {
  display: "flex",
  flexDirection: "column",
  gap: "40px",
  padding: "32px",
  fontFamily: "system-ui, -apple-system, BlinkMacSystemFont, sans-serif",
}

const ROW: CSSProperties = {
  display: "grid",
  gridTemplateColumns: "max-content max-content max-content",
  alignItems: "start",
  gap: "24px",
}

const COL_HEAD: CSSProperties = {
  fontSize: "12px",
  fontWeight: 700,
  textTransform: "uppercase",
  letterSpacing: "0.04em",
  opacity: 0.6,
  marginBottom: "8px",
}

// A strong black frame on BOTH columns (capture + engine) so a reviewer can
// instantly tell each backdrop's bounds apart and compare ref-vs-recreation
// 1:1 (LQ-515). Same width/aspect keeps the two columns' panel rows aligned.
const COLUMN_FRAME = "4px solid #000000"

// Display both columns at the same phone-screen width so the panel rows line up
// for eyeballing. The capture is shown at its natural aspect via object-fit.
const CAPTURE: CSSProperties = {
  width: "390px",
  height: "844px",
  objectFit: "cover",
  objectPosition: "top",
  borderRadius: "12px",
  display: "block",
  border: COLUMN_FRAME,
  boxSizing: "border-box",
}

// Wrapper around the live engine stack — matches the capture's black frame.
const ENGINE_FRAME: CSSProperties = {
  border: COLUMN_FRAME,
  borderRadius: "12px",
  boxSizing: "border-box",
  width: "390px",
  height: "844px",
  overflow: "hidden",
}

const SCHEME_LABEL: CSSProperties = {
  fontSize: "13px",
  fontWeight: 600,
  alignSelf: "center",
  writingMode: "vertical-rl",
  transform: "rotate(180deg)",
  opacity: 0.7,
}

export interface FidelityBoardProps {
  /** Lab background to grade (from the `labBackground` toolbar global). */
  readonly background: LabBackgroundKind
  /** Platform whose engine tokens drive the live stack. */
  readonly platform?: Platform
}

/** One scheme row: scheme label | Apple capture | live engine stack. */
const SchemeRow = ({
  background,
  platform,
  scheme,
}: {
  background: LabBackgroundKind
  platform: Platform
  scheme: Scheme
}): ReactElement => {
  const params: PanelsParams = {
    platform,
    scheme,
    bg: background,
    l4: false,
    motion: "static",
    tilt: false,
  }
  return (
    <div style={ROW} data-fidelity-row={scheme}>
      <span style={SCHEME_LABEL}>{scheme}</span>
      <div>
        <div style={COL_HEAD}>Apple reference</div>
        <img src={screenshotUrl(background, scheme)} alt={`Apple iOS ${scheme} ${background}`} style={CAPTURE} />
      </div>
      <div>
        <div style={COL_HEAD}>@liquidify engine</div>
        <div style={ENGINE_FRAME}>
          <GlassPanelStack params={params} />
        </div>
      </div>
    </div>
  )
}

/**
 * Background-keyed grading board: a light row and a dark row, each pinning the
 * real Apple capture beside the live engine for the selected background.
 */
export const FidelityBoard = ({ background, platform = "ios" }: FidelityBoardProps): ReactElement => {
  return (
    <div data-fidelity-board={background} style={BOARD}>
      {SCHEMES.map((scheme) => (
        <SchemeRow key={scheme} background={background} platform={platform} scheme={scheme} />
      ))}
    </div>
  )
}
