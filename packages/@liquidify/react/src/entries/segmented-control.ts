// `@liquidify/react/segmented-control` — per-component subpath entry (LQ-audit Phase 4 · §6.7).
//
// Ships only segmented-control's CSS module (the shared-primitive layer + its own rules,
// composed by scripts/build/compose_react_styles.py) and its JS — a segmented-control-only
// consumer pays for no other component. The aggregate `@liquidify/react` entry
// remains available as a convenience. Client implementations keep their source
// "use client" boundaries; this re-export entry stays server-safe.
import "../styles/components/segmented-control.css"

export type {
  SegmentedControlItemProps,
  SegmentedControlProps,
  SegmentedControlSize,
} from "../components/segmented-control/segmented-control"
export { SegmentedControl } from "../families/segmented-control"
