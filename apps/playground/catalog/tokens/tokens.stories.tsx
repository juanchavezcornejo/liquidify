"use client"
import type { ComponentType } from "react"
import { CatalogExample } from "../CatalogExample"
import ColorSearch from "./color-search"
import ColorsExample from "./colors"
import ReferenceExample from "./reference"
export default { title: "Tokens/Design tokens", id: "tokens" }
function tokenReference<Props extends object>(Example: ComponentType<Props>, prompt: string, props: Props) {
  return () => (
    <CatalogExample guide="https://liquidify.dev/en/docs/getting-started/developing/packages/tokens" prompt={prompt}>
      <Example {...props} />
    </CatalogExample>
  )
}

export const Default = {
  name: "Default",
  render: tokenReference(
    ColorsExample,
    "Switch on Dark proof. The card changes its foreground and background together.",
    {},
  ),
}
export const Colors = {
  name: "Colors",
  render: tokenReference(ColorSearch, "Search for accent or #007AFF to find matching color tokens.", {}),
}
export const Spacing = {
  name: "Spacing & sizing",
  render: tokenReference(ReferenceExample, "Search for hit-target or 2.75rem to find matching tokens.", {
    group: "Spacing & sizing",
  }),
}
export const Typography = {
  name: "Typography",
  render: tokenReference(ReferenceExample, "Search for font-weight or Roboto to find matching tokens.", {
    group: "Typography",
  }),
}
export const Elevation = {
  name: "Shape & elevation",
  render: tokenReference(ReferenceExample, "Search for shadow or rgba to find matching tokens.", {
    group: "Shape & elevation",
  }),
}
export const Motion = {
  name: "Motion values",
  render: tokenReference(ReferenceExample, "Search for duration or 80ms to find matching tokens.", {
    group: "Motion values",
  }),
}
export const Layout = {
  name: "Layout",
  render: tokenReference(ReferenceExample, "Search for bp or 40rem to find matching tokens.", { group: "Layout" }),
}
