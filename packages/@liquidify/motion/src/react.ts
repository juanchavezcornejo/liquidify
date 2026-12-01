import { createElement } from "react"
import {
  GlassEffectContainerItem,
  type GlassEffectContainerProps,
  GlassEffectContainerRoot,
} from "./GlassEffectContainer"

/** Combines glass surfaces, corresponding to SwiftUI GlassEffectContainer. */
export const GlassEffectContainer = /* @__PURE__ */ Object.assign(
  function GlassEffectContainer(props: GlassEffectContainerProps): ReturnType<typeof GlassEffectContainerRoot> {
    return createElement(GlassEffectContainerRoot, props)
  },
  { displayName: "GlassEffectContainer", Item: GlassEffectContainerItem },
)
export type {
  GlassEffectContainerItemProps,
  GlassEffectContainerProps,
  MorphMaterialProps,
} from "./GlassEffectContainer"
export { GlassMorphBoundary, useGlassMorphSurface } from "./morph-context"
