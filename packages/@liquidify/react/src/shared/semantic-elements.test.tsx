/** Compile-only API contract. Included by package typecheck, never rendered. */

import "../test-utils/adaptive-browser"
import { cleanup, render, screen } from "@testing-library/react"
import { createRef } from "react"
import { afterEach, expect, it } from "vitest"
import { AppBar } from "../components/app-bar/app-bar"
import { Button } from "../components/button/button"
import { Code } from "../components/code/code"
import { CodeBlock } from "../components/code-block/code-block"
import { Figure } from "../components/figure/figure"
import { Heading } from "../components/heading/heading"
import { Link } from "../components/link/link"
import { Text } from "../components/text/text"

function semanticElementTypeContracts() {
  const anchor = createRef<HTMLAnchorElement>()
  const button = createRef<HTMLButtonElement>()
  const heading = createRef<HTMLHeadingElement>()
  ;<Text as="h2" ref={heading} id="section">
    Section
  </Text>
  ;<Button
    aria-label="Docs"
    as="a"
    href="/docs"
    ref={anchor}
    onClick={(event) => {
      event.currentTarget.href
    }}
  >
    Docs
  </Button>
  ;<Button
    aria-label="Save"
    as="button"
    ref={button}
    onClick={(event) => {
      event.currentTarget.disabled
    }}
  >
    Save
  </Button>
  ;<Link aria-label="Docs" as="a" href="/docs" ref={anchor}>
    Docs
  </Link>
  ;<Link aria-label="Action" as="button" ref={button}>
    Action
  </Link>
  // @ts-expect-error An anchor requires a destination.
  ;<Button aria-label="Docs" as="a">
    Docs
  </Button>
  // @ts-expect-error Slot composition and explicit root selection are exclusive.
  ;<Button aria-label="Save" asChild as="button">
    <button type="button">Save</button>
  </Button>
  // @ts-expect-error Native button semantics cannot carry a destination.
  ;<Button aria-label="Save" as="button" href="/docs">
    Save
  </Button>
  // @ts-expect-error Ref follows the selected root.
  ;<Button aria-label="Docs" as="a" href="/docs" ref={button}>
    Docs
  </Button>
  // @ts-expect-error Explicit link navigation needs a destination.
  ;<Link aria-label="Docs" as="a">
    Docs
  </Link>
  // @ts-expect-error An action has no destination.
  ;<Link aria-label="Action" as="button" href="/docs">
    Action
  </Link>
  ;<AppBar
    placement="top"
    slots={{ start: "Start" }}
    ref={createRef<HTMLElement>()}
    id="bar"
    onClick={(event) => event.currentTarget.focus()}
  />
  // @ts-expect-error AppBar owns its slot composition and cannot accept raw HTML.
  AppBar({ placement: "top", slots: {}, dangerouslySetInnerHTML: { __html: "raw" } })
  // @ts-expect-error AppBar owns its children; compose content with named slots.
  ;<AppBar placement="top" slots={{}}>
    Discarded child
  </AppBar>
  ;<Code ref={createRef<HTMLElement>()} onClick={(event) => event.currentTarget.focus()}>
    const value = 1
  </Code>
  ;<Heading ref={heading} lang="en" aria-label="Section">
    Section
  </Heading>
  ;<Figure ref={createRef<HTMLElement>()} caption="Caption">
    <img alt="Sample" />
  </Figure>
  ;<CodeBlock
    labels={{ copy: "Copy", copied: "Copied", copyFailed: "Copy failed", code: "Code" }}
    ref={createRef<HTMLDivElement>()}
    source="const value = 1"
    onClick={(event) => event.currentTarget.focus()}
  />
  // @ts-expect-error Code renders safe children; it does not accept raw HTML.
  Code({ dangerouslySetInnerHTML: { __html: "raw" } })
  // @ts-expect-error Heading renders safe children; it does not accept raw HTML.
  Heading({ dangerouslySetInnerHTML: { __html: "raw" } })
  // @ts-expect-error Figure owns its caption and child tree.
  Figure({ dangerouslySetInnerHTML: { __html: "raw" } })
  // @ts-expect-error CodeBlock preserves source and owns its child tree.
  CodeBlock({ source: "safe", dangerouslySetInnerHTML: { __html: "raw" } })
  // @ts-expect-error Typography is token-owned; no font-family override exists.
  ;<Text fontFamily="monospace">Code</Text>
}

it("keeps semantic API contracts typechecked", () => {
  expect(semanticElementTypeContracts).toBeTypeOf("function")
})

afterEach(cleanup)

it("rejects runtime style and HTML injection without removing the engine surface", () => {
  // Object spreads can carry excess properties even in otherwise typed callers.
  const unsupported = { style: { color: "red" }, dangerouslySetInnerHTML: { __html: "injected" } }
  render(
    <>
      <Text {...unsupported}>Safe text</Text>
      <Button loadingLabel="Loading" {...unsupported} aria-label="Safe button">
        Safe button
      </Button>
      <Link {...unsupported} aria-label="Safe link" href="#safe">
        Safe link
      </Link>
    </>,
  )
  for (const label of ["Safe text", "Safe button", "Safe link"]) {
    expect(screen.getByText(label).style.color).toBe("")
  }
  expect(screen.queryByText("injected")).toBeNull()
  expect(screen.getByRole("button").style.getPropertyValue("--lq-glass-elevation")).toBe(
    "var(--lq-shadow-interactive-idle)",
  )
})

it("preserves safe composed content and source for untyped raw HTML callers", () => {
  const unsupported = { dangerouslySetInnerHTML: { __html: "<b>Injected markup</b>" } }
  // @ts-expect-error Deliberately exercise the defensive JavaScript caller path.
  const unsafeBar = <AppBar {...unsupported} placement="top" slots={{ start: "Safe bar slot" }} />
  render(
    <>
      {unsafeBar}
      <Code {...unsupported}>Safe code</Code>
      <Heading {...unsupported}>Safe heading</Heading>
      <Figure {...unsupported} caption="Safe caption">
        <span>Safe figure</span>
      </Figure>
      <CodeBlock
        labels={{ copy: "Copy", copied: "Copied", copyFailed: "Copy failed", code: "Code" }}
        {...unsupported}
        source={"<b>Preserved source</b>\n"}
        showCopyButton={false}
      />
    </>,
  )
  expect(screen.getByRole("banner")).toContainElement(screen.getByText("Safe bar slot"))
  expect(screen.getByText("Safe code").tagName).toBe("CODE")
  expect(screen.getByRole("heading", { name: "Safe heading" })).toBeInTheDocument()
  expect(screen.getByRole("figure", { name: "Safe caption" })).toContainElement(screen.getByText("Safe figure"))
  expect(screen.getByRole("region", { name: "Code" }).textContent).toBe("<b>Preserved source</b>\n")
  expect(screen.queryByText("Injected markup")).toBeNull()
})
