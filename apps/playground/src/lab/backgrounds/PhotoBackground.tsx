/**
 * PhotoBackground — CSS-only deterministic photographic stand-in (LQ-424).
 *
 * Four radial-gradient hue blooms + two linear-gradient overlays
 * approximate a saturated outdoor scene (sky → horizon → ground). No
 * raster asset ships under apps/playground/public/ (ADR-style no-raster
 * rule), keeping the lab byte-identical across hosts.
 */
import type { ReactElement } from "react"
import { labBackgroundStyle } from "./style"

const LAYERS = [
  // Top-down sky → horizon overlay.
  "linear-gradient(180deg, #4ea8ff 0%, #ffd28a 60%, #b46d3a 100%)",
  // Horizon glow band (across the centre).
  "linear-gradient(180deg, transparent 45%, rgba(255, 200, 120, 0.45) 55%, transparent 70%)",
  // Four saturated blooms (deterministic — fixed positions, no random).
  "radial-gradient(circle at 18% 22%, rgba(255, 120, 80, 0.85), transparent 35%)",
  "radial-gradient(circle at 82% 28%, rgba(255, 220, 100, 0.85), transparent 32%)",
  "radial-gradient(circle at 30% 78%, rgba(80, 180, 120, 0.75), transparent 38%)",
  "radial-gradient(circle at 78% 82%, rgba(140, 90, 220, 0.7), transparent 40%)",
].join(", ")

export const PhotoBackground = (): ReactElement => {
  return (
    <div
      data-lab-background="photo"
      style={{
        ...labBackgroundStyle,
        backgroundColor: "#1a1a2e",
        backgroundImage: LAYERS,
      }}
    />
  )
}
