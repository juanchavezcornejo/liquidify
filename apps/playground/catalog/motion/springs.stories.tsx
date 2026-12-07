"use client"
import { packageExample } from "../package-example"
import SpringExample from "./spring"
import SpringExampleSource from "./spring.tsx?raw"
export default { title: "Motion/Springs", id: "motion-springs" }
export const Default = {
  name: "Default",
  render: packageExample(
    SpringExample,
    SpringExampleSource,
    "https://liquidify.dev/en/docs/getting-started/developing/packages/motion",
    "Replay the spring. The marker travels down the track and settles.",
    {},
  ),
}
export const Tuning = {
  name: "Spring tuning",
  render: packageExample(
    SpringExample,
    SpringExampleSource,
    "https://liquidify.dev/en/docs/getting-started/developing/packages/motion",
    "Adjust damping in Controls, then replay. Lower damping produces more overshoot.",
    { damping: 10 },
  ),
  args: { damping: 10, stiffness: 180 },
  argTypes: {
    damping: { control: { type: "range", min: 5, max: 40 } },
    stiffness: { control: { type: "range", min: 80, max: 280 } },
  },
}
export const ReducedMotion = {
  name: "Reduced motion",
  render: packageExample(
    SpringExample,
    SpringExampleSource,
    "https://liquidify.dev/en/docs/getting-started/developing/packages/motion",
    "Enable reduced motion on your device and replay. The marker settles immediately.",
    {},
  ),
}
