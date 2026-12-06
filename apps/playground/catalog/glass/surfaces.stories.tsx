"use client"
import { packageExample } from "../package-example"
import SurfaceExample from "./surface"
import SurfaceExampleSource from "./surface.tsx?raw"
export default { title: "Glass/Surfaces", id: "engine" }
export const Default = {
  name: "Default",
  render: packageExample(
    SurfaceExample,
    SurfaceExampleSource,
    "https://liquidify.dev/en/docs/getting-started/developing/packages/glass",
    "Change the backdrop. The material stays regular while the colors beneath it change.",
    {},
  ),
  args: { material: "regular" },
  argTypes: { material: { control: "select", options: ["regular", "clear", "frosted"] } },
}
export const Materials = {
  name: "Material tiers",
  render: packageExample(
    SurfaceExample,
    SurfaceExampleSource,
    "https://liquidify.dev/en/docs/getting-started/developing/packages/glass",
    "Compare the three materials over the same striped backdrop.",
    { compare: "materials" },
  ),
}
export const Shapes = {
  name: "Surface shapes",
  render: packageExample(
    SurfaceExample,
    SurfaceExampleSource,
    "https://liquidify.dev/en/docs/getting-started/developing/packages/glass",
    "Compare the edges of the rectangular, pill, circular, and squircle surfaces.",
    { compare: "shapes" },
  ),
}
export const Backdrops = {
  name: "Backdrop changes",
  render: packageExample(
    SurfaceExample,
    SurfaceExampleSource,
    "https://liquidify.dev/en/docs/getting-started/developing/packages/glass",
    "Change the backdrop twice and compare how its colors show through the surface.",
    { compare: "backdrops" },
  ),
}
