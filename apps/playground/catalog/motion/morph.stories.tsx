"use client"
import { packageExample } from "../package-example"
import MorphExample from "./morph"
import MorphExampleSource from "./morph.tsx?raw"
export default { title: "Motion/Morphs", id: "motion-mitosis" }
export const ExpandableActions = {
  name: "Expanding actions",
  render: packageExample(
    MorphExample,
    MorphExampleSource,
    "https://liquidify.dev/en/docs/getting-started/developing/packages/motion",
    "Expand the draft actions, then choose Approve. The draft status changes.",
    {},
  ),
}
export const Surfaces = {
  name: "Surface morphs",
  render: packageExample(
    MorphExample,
    MorphExampleSource,
    "https://liquidify.dev/en/docs/getting-started/developing/packages/motion",
    "Expand to reveal the Outline and Notes surfaces, then collapse them.",
    { panels: true },
  ),
}
