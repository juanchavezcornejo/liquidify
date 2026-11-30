/// <reference types="@testing-library/jest-dom" />
import { cleanup, fireEvent, render, screen } from "@testing-library/react"
import { createRef, Fragment, type ReactElement, type Ref } from "react"
import { afterEach, describe, expect, it, vi } from "vitest"
import { ActionSheet } from "../components/action-sheet/action-sheet"
import { Button } from "../components/button/button"
import { Link } from "../components/link/link"
import { Popover } from "../components/popover/popover"
import { Tabs } from "../components/tabs/tabs"
import { Tooltip } from "../components/tooltip/tooltip"

afterEach(() => {
  cleanup()
  vi.unstubAllEnvs()
  vi.restoreAllMocks()
})

it("P2 O-10/O-14 checks actual callable compiler contracts", () => {
  const valid = [
    <Tabs key="horizontal" aria-label="Tabs" orientation="horizontal">
      {null}
    </Tabs>,
    <Tooltip key="tooltip" trigger={<button type="button">Open</button>} label="Help" />,
    <Popover aria-label="Popover" key="popover" trigger={<Button aria-label="Open">Open</Button>}>
      Body
    </Popover>,
    <ActionSheet
      aria-label="Open"
      key="action-sheet"
      trigger={
        <Link aria-label="Open" href="#">
          Open
        </Link>
      }
      actions={[]}
    />,
  ]
  const arrayTrigger = [
    <button type="button" key="open">
      Open
    </button>,
  ]
  const invalid = [
    // @ts-expect-error Vertical never implemented layout or axis-aware interaction.
    <Tabs key="vertical" aria-label="Tabs" orientation="vertical">
      {null}
    </Tabs>,
    // @ts-expect-error Text was admitted but cannot be used by Slot.
    <Tooltip key="text" trigger="Open" label="Help" />,
    // @ts-expect-error Null cannot expose an interactive DOM trigger.
    <Popover aria-label="Popover" key="null" trigger={null}>
      Body
    </Popover>,
    // @ts-expect-error Arrays, even of one element, are not an asChild element.
    <ActionSheet aria-label="Actions" key="array" trigger={arrayTrigger} actions={[]} />,
    // @ts-expect-error Arrays are not single-element tooltip triggers.
    <Tooltip key="array" trigger={arrayTrigger} label="Help" />,
    // @ts-expect-error Text cannot expose a popover trigger.
    <Popover aria-label="Popover" key="text" trigger="Open">
      Body
    </Popover>,
    // @ts-expect-error Null cannot expose an action sheet trigger.
    <ActionSheet aria-label="Actions" key="null" trigger={null} actions={[]} />,
  ]
  expect(valid).toHaveLength(4)
  expect(invalid).toHaveLength(7)
})

describe("P2 O-14 trigger runtime composition", () => {
  const wrappers = [
    { name: "Tooltip", wrap: (trigger: ReactElement) => <Tooltip trigger={trigger} label="Help" /> },
    {
      name: "Popover",
      wrap: (trigger: ReactElement) => (
        <Popover aria-label="Popover" trigger={trigger}>
          Body
        </Popover>
      ),
    },
    {
      name: "ActionSheet",
      wrap: (trigger: ReactElement) => <ActionSheet aria-label="Actions" trigger={trigger} actions={[]} />,
    },
  ]
  for (const { name, wrap } of wrappers) {
    it(`${name} preserves native/curated/custom ref and event composition`, () => {
      // biome-ignore lint/correctness/noComponentHookFactories: Test-local fixture is defined once before render, never during component rendering.
      const Custom = ({
        ref,
        ...props
      }: React.ComponentProps<"button"> & { ref?: Ref<HTMLButtonElement> }): ReactElement => (
        <button {...props} ref={ref} />
      )
      for (const make of [
        (ref: Ref<HTMLButtonElement>, onClick: () => void) => (
          <button type="button" ref={ref} onClick={onClick}>
            Open
          </button>
        ),
        (ref: Ref<HTMLButtonElement>, onClick: () => void) => (
          <Button aria-label="Open" ref={ref} onClick={onClick}>
            Open
          </Button>
        ),
        (ref: Ref<HTMLButtonElement>, onClick: () => void) => (
          <Custom ref={ref} onClick={onClick}>
            Open
          </Custom>
        ),
      ]) {
        const ref = createRef<HTMLButtonElement>()
        const onClick = vi.fn()
        const view = render(wrap(make(ref, onClick)))
        expect(ref.current).toBe(screen.getByRole("button", { name: "Open" }))
        fireEvent.click(ref.current as HTMLButtonElement)
        expect(onClick).toHaveBeenCalledTimes(1)
        view.unmount()
        expect(ref.current).toBeNull()
      }
    })
    it.each(["development", "production"])(
      `${name} clearly rejects invalid untyped and Fragment triggers in %s`,
      (environment) => {
        vi.stubEnv("NODE_ENV", environment)
        vi.spyOn(console, "error").mockImplementation(() => {})
        for (const trigger of [
          "Open",
          null,
          [
            <button type="button" key="open">
              Open
            </button>,
          ],
          <Fragment key="fragment">
            <button type="button">Open</button>
          </Fragment>,
        ]) {
          expect(() => render(wrap(trigger as ReactElement))).toThrow(/Slot expects a single React element child/)
        }
      },
    )
  }
})
