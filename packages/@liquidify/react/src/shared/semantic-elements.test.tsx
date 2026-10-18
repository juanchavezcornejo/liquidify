/** Compile-only API contract. Included by package typecheck, never rendered. */

import { cleanup, render, screen } from "@testing-library/react"
import { createRef } from "react"
import { afterEach, expect, it } from "vitest"
import { Button } from "../components/button/button"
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
    as="button"
    ref={button}
    onClick={(event) => {
      event.currentTarget.disabled
    }}
  >
    Save
  </Button>
  ;<Link as="a" href="/docs" ref={anchor}>
    Docs
  </Link>
  ;<Link as="button" ref={button}>
    Action
  </Link>
  // @ts-expect-error An anchor requires a destination.
  ;<Button as="a">Docs</Button>
  // @ts-expect-error Slot composition and explicit root selection are exclusive.
  ;<Button asChild as="button">
    <button type="button">Save</button>
  </Button>
  // @ts-expect-error Native button semantics cannot carry a destination.
  ;<Button as="button" href="/docs">
    Save
  </Button>
  // @ts-expect-error Ref follows the selected root.
  ;<Button as="a" href="/docs" ref={button}>
    Docs
  </Button>
  // @ts-expect-error Explicit link navigation needs a destination.
  ;<Link as="a">Docs</Link>
  // @ts-expect-error An action has no destination.
  ;<Link as="button" href="/docs">
    Action
  </Link>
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
      <Button {...unsupported}>Safe button</Button>
      <Link {...unsupported} href="#safe">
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
