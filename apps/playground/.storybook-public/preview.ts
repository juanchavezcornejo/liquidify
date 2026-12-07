import type { Preview } from "@storybook/react"
import { useLayoutEffect } from "react"
import shared from "../.storybook/preview"
import { withCatalogPageTitle } from "../catalog/CatalogExample"

const preview: Preview = {
  ...shared,
  parameters: {
    ...shared.parameters,
    options: {
      storySort: {
        order: [
          "Start here",
          "Components",
          [
            "Actions & menus",
            "Forms & inputs",
            "Navigation",
            "Layout & bars",
            "Content & data",
            "Feedback & status",
            "Overlays",
            "Appearance",
          ],
          "Glass",
          ["Surfaces", "Lens"],
          "Motion",
          ["Springs", "Morphs"],
          "Tokens",
          "MCP",
        ],
      },
    },
  },
  initialGlobals: { labBackground: "none", direction: "ltr" },
  globalTypes: {
    ...shared.globalTypes,
    direction: {
      description: "Reading direction",
      toolbar: {
        icon: "transfer",
        items: [
          { value: "ltr", title: "Left to right" },
          { value: "rtl", title: "Right to left" },
        ],
        dynamicTitle: true,
      },
    },
  },
  decorators: [
    ...(shared.decorators ?? []),
    withCatalogPageTitle,
    (Story, { globals }) => {
      useLayoutEffect(() => {
        const root = document.documentElement
        const previous = root.dir
        root.dir = globals.direction === "rtl" ? "rtl" : "ltr"
        return () => {
          root.dir = previous
        }
      }, [globals.direction])
      return Story()
    },
  ],
}

export default preview
