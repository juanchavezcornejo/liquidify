"use client"
import { packageExample } from "../package-example"
import LensExample from "./lens"
import LensExampleSource from "./lens.tsx?raw"
export default { title: "Glass/Lens", id: "motion" }
export const Default = {
  name: "Interactive lens",
  render: packageExample(
    LensExample,
    LensExampleSource,
    "https://liquidify.dev/en/docs/getting-started/developing/packages/glass",
    "Choose Move lens. The glass thumb travels to the opposite end of the track.",
    {},
  ),
}
