import { render } from "@testing-library/react"
import { createRef } from "react"
import { expect, it } from "vitest"
import { runAxeUnit } from "../../test-utils/axe-unit"
import { Code } from "./code"

it("preserves the Code public semantic contract", () => {
  const ref = createRef<HTMLElement>()
  render(
    <Code ref={ref} lang="fr" data-name="literal">
      &lt;tag&gt;
    </Code>,
  )
  expect(ref.current).toHaveTextContent("<tag>")
  expect(ref.current).toHaveAttribute("lang", "fr")
  expect(ref.current?.tagName).toBe("CODE")
  expect(ref.current).toHaveClass("lq-text")
  expect(ref.current).toHaveAttribute("data-font-design", "monospaced")
  expect(ref.current).toHaveAttribute("data-variant", "inherit")
  expect(ref.current).toHaveAttribute("data-color", "primary")
})

it("exposes accessible native content and labels", async () => {
  const { container } = render(<Code>const answer = 42</Code>)
  expect(await runAxeUnit(container)).toEqual([])
})
