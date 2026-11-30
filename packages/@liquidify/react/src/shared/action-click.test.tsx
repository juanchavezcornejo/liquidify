import { fireEvent, render, screen } from "@testing-library/react"
import type { MouseEvent } from "react"
import { describe, expect, expectTypeOf, it, vi } from "vitest"
import { ActionSheet } from "../components/action-sheet/action-sheet"
import { Alert } from "../components/alert/alert"
import { Banner } from "../components/banner/banner"
import { ContextMenu } from "../components/context-menu/context-menu"
import { Dialog } from "../components/dialog/dialog"
import { List } from "../components/list/list"

type Click = (event: MouseEvent<HTMLElement>) => void
const surfaces = [
  {
    name: "Alert",
    tag: "BUTTON",
    mount: (onClick: Click, onOpenChange: (open: boolean) => void) => (
      <Alert
        title="Action contract"
        defaultOpen
        onOpenChange={onOpenChange}
        actions={[{ id: "run", label: "Run action", onClick }]}
      />
    ),
  },
  {
    name: "ActionSheet",
    tag: "BUTTON",
    mount: (onClick: Click, onOpenChange: (open: boolean) => void) => (
      <ActionSheet
        aria-label="Action contract"
        title="Action contract"
        defaultOpen
        onOpenChange={onOpenChange}
        trigger={<button type="button">Open actions</button>}
        actions={[{ id: "run", label: "Run action", onClick }]}
      />
    ),
  },
  {
    name: "Banner",
    tag: "BUTTON",
    mount: (onClick: Click, onOpenChange: (open: boolean) => void) => (
      <Banner
        dismissLabel={"Dismiss"}
        title="Action contract"
        defaultOpen
        onOpenChange={onOpenChange}
        actions={[{ id: "run", label: "Run action", onClick, closesOnClick: true }]}
      />
    ),
  },
  {
    name: "Dialog",
    tag: "BUTTON",
    mount: (onClick: Click, onOpenChange: (open: boolean) => void) => (
      <Dialog
        title="Action contract"
        defaultOpen
        onOpenChange={onOpenChange}
        actions={[{ id: "run", label: "Run action", onClick }]}
      />
    ),
  },
  {
    name: "ContextMenu",
    tag: "DIV",
    mount: (onClick: Click, onOpenChange: (open: boolean) => void) => (
      <ContextMenu
        aria-label={"Context menu"}
        defaultOpen
        onOpenChange={onOpenChange}
        items={[{ id: "run", label: "Run action", onClick }]}
      >
        <button type="button">Source</button>
      </ContextMenu>
    ),
  },
]
for (const surface of surfaces)
  describe(`${surface.name} event-bearing action`, () => {
    for (const cancel of [false, true])
      it(`delivers one click event and ${cancel ? "cancels" : "performs"} dismissal`, () => {
        const observations: string[] = []
        const onClick = vi.fn((event: MouseEvent<HTMLElement>) => {
          observations.push(`${event.type}:${event.currentTarget.tagName}`)
          if (cancel) event.preventDefault()
        })
        const onOpenChange = vi.fn()
        render(surface.mount(onClick, onOpenChange))
        fireEvent.click(screen.getByText("Run action"))
        expect(onClick).toHaveBeenCalledTimes(1)
        expect(observations).toEqual([`click:${surface.tag}`])
        if (cancel) {
          expect(onOpenChange).not.toHaveBeenCalled()
          expect(screen.getByText("Run action")).toBeVisible()
        } else expect(onOpenChange).toHaveBeenCalledWith(false)
      })
  })
it("List action rows use a required event-bearing click handler", () => {
  const tags: string[] = []
  const onClick = vi.fn((event: MouseEvent<HTMLButtonElement>) => tags.push(event.currentTarget.tagName))
  render(
    <List aria-label="Actions">
      <List.Item label="Run action" onClick={onClick} />
    </List>,
  )
  fireEvent.click(screen.getByRole("button", { name: "Run action" }))
  expect(onClick).toHaveBeenCalledTimes(1)
  expect(tags).toEqual(["BUTTON"])
})

for (const key of ["Enter", " "])
  it(`ContextMenu ${key} activation delivers one cancellable click event`, () => {
    const observations: string[] = []
    const onClick = vi.fn((event: MouseEvent<HTMLDivElement>) => {
      observations.push(`${event.type}:${event.currentTarget.tagName}:${event.detail}`)
      event.preventDefault()
    })
    const onOpenChange = vi.fn()
    render(
      <ContextMenu
        aria-label={"Context menu"}
        defaultOpen
        onOpenChange={onOpenChange}
        items={[{ id: "run", label: "Run action", onClick }]}
      >
        <button type="button">Source</button>
      </ContextMenu>,
    )
    fireEvent.keyDown(screen.getByRole("menuitem", { name: "Run action" }), { key })
    expect(onClick).toHaveBeenCalledTimes(1)
    expect(observations).toEqual(["click:DIV:0"])
    expect(onOpenChange).not.toHaveBeenCalled()
  })

// Keep contextual event inference concrete for dynamic navigation URLs and action rows.
it("List callback types follow the rendered native element", () => {
  const destination: string = "/docs"
  const navigation = (
    <List.Item
      label="Docs"
      href={destination}
      onClick={(event) => {
        expectTypeOf(event.currentTarget).toEqualTypeOf<EventTarget & HTMLAnchorElement>()
      }}
    />
  )
  const action = (
    <List.Item
      label="Action"
      onClick={(event) => {
        expectTypeOf(event.currentTarget).toEqualTypeOf<EventTarget & HTMLButtonElement>()
      }}
    />
  )
  expect(navigation).toBeDefined()
  expect(action).toBeDefined()
})
