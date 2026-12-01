import { createElement } from "react"
import { renderToStaticMarkup } from "react-dom/server"
import { expect, it } from "vitest"
import * as api from "./react"

it("exposes the SwiftUI-named container and its actual item", () => {
  expect("GlassMorphGroup" in api).toBe(false)
  expect("GlassMorphItem" in api).toBe(false)
  expect(api.GlassEffectContainer.Item).toBeTypeOf("function")
  const html = renderToStaticMarkup(
    createElement(
      api.GlassEffectContainer,
      null,
      createElement(api.GlassEffectContainer.Item, { morphId: "one" }, "One"),
    ),
  )
  expect(html).toContain('data-glass-morph-item="one"')
  expect(html).toContain("One")
})
