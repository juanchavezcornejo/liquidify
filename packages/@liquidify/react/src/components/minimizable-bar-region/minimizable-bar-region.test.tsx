import { runAxeUnit } from "../../test-utils/axe-unit"
import "../../test-utils/adaptive-browser"
import { fireEvent, render, screen } from "@testing-library/react"
import { expect, it } from "vitest"
import { describeControlledStateContract } from "../../shared/use-controllable-state.matrix"
import { AdaptiveAppLayout } from "../adaptive-app-layout/adaptive-app-layout"
import { Button } from "../button/button"
import { MinimizableBarRegion } from "./minimizable-bar-region"

const items = [{ id: "action", content: <Button>Action</Button> }]
describeControlledStateContract<boolean>({
  componentName: "MinimizableBarRegion",
  propName: "minimized",
  initial: true,
  other: false,
  expectedRequest: false,
  element: ({ value, defaultValue, onChange }) => (
    <MinimizableBarRegion
      mode="independent"
      minimized={value}
      defaultMinimized={defaultValue}
      onMinimizedChange={onChange}
      items={items}
      expandLabel="Expand"
      animated={false}
    />
  ),
  readValue: () => document.querySelector("[data-minimized]")?.getAttribute("data-minimized") === "true",
  requestChange: () => fireEvent.click(screen.getByRole("button", { name: "Expand" })),
  ssrMarker: (value) => `data-minimized="${value}"`,
  silentInteractions: [
    {
      name: "cancelled expansion",
      element: (onChange) => (
        <MinimizableBarRegion
          mode="independent"
          defaultMinimized
          onMinimizedChange={onChange}
          items={items}
          expandLabel="Expand"
          animated={false}
          trigger={(props) => <Button {...props} onClick={(event) => event.preventDefault()} />}
        />
      ),
      interact: () => fireEvent.click(screen.getByRole("button", { name: "Expand" })),
    },
  ],
})

it("can stay expanded inside a minimized bar and retains the same field node", () => {
  const content = (
    <MinimizableBarRegion
      mode="independent"
      items={[{ id: "draft", content: <input aria-label="Draft" defaultValue="seed" /> }]}
      expandLabel="Expand"
    />
  )
  const { rerender } = render(
    <AdaptiveAppLayout bottomBar={{ state: "expanded", center: content }}>{null}</AdaptiveAppLayout>,
  )
  const field = screen.getByLabelText("Draft")
  fireEvent.change(field, { target: { value: "edited" } })
  rerender(<AdaptiveAppLayout bottomBar={{ state: "minimized", center: content }}>{null}</AdaptiveAppLayout>)
  expect(screen.getByLabelText("Draft")).toBe(field)
  expect(field).toHaveValue("edited")
  expect(document.querySelector("[data-minimized]")).toHaveAttribute("data-minimized", "false")
})

it("provides accessible semantics for composed content", async () => {
  const { container } = render(
    <MinimizableBarRegion
      mode="independent"
      defaultMinimized
      expandLabel="Expand actions"
      items={[{ id: "action", content: <Button>Action</Button> }]}
      animated={false}
    />,
  )
  expect(await runAxeUnit(container)).toEqual([])
})
