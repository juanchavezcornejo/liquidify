"use client"

import { CatalogExample } from "../CatalogExample"
import Guide from "./guide"

export default { title: "Start here/Playground guide", id: "start-here" }
export const Default = {
  name: "Using the playground",
  render: () => (
    <CatalogExample
      guide="https://liquidify.dev/en/docs/quickstart/about-liquidify"
      prompt="Choose a package to open its first example."
    >
      <Guide />
    </CatalogExample>
  ),
}
