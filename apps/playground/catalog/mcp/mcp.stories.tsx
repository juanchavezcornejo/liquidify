"use client"
import recordings from "virtual:liquidify-mcp-recordings"
import { CatalogExample } from "../CatalogExample"
import { Walkthrough } from "./walkthrough"

export default { title: "MCP/Catalog tools", id: "mcp" }

function walkthrough(section: keyof typeof recordings, prompt: string) {
  const records = recordings[section]
  return () => (
    <CatalogExample guide="https://liquidify.dev/en/docs/getting-started/liquidify-mcp/overview" prompt={prompt}>
      <Walkthrough records={records} />
    </CatalogExample>
  )
}
export const Default = {
  name: "Find a component",
  render: walkthrough("components", "Choose dialog, then open the recorded response to see the matching component."),
}
export const Contract = {
  name: "Read a component contract",
  render: walkthrough("contracts", "Open the recorded response and switch components to compare their public props."),
}
export const Example = {
  name: "Retrieve an example",
  render: walkthrough(
    "examples",
    "Select form and open the recorded response to read its example, or open Run in Node to reproduce the request.",
  ),
}
export const Package = {
  name: "Inspect a package",
  render: walkthrough(
    "packages",
    "Open the recorded response and switch between Glass and Motion to inspect their published symbols.",
  ),
}
export const Tokens = {
  name: "Find tokens",
  render: walkthrough(
    "tokens",
    "Open the recorded response and switch from radius to space to inspect three matching tokens.",
  ),
}
export const Docs = {
  name: "Search and read docs",
  render: walkthrough(
    "docs",
    "Open the recorded response, then switch between the search result and the full getting-started document.",
  ),
}
