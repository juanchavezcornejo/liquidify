/**
 * SearchField unit suite — LQ-746 (Phase 5).
 *
 * Exercises spec.md's acceptance criteria against the public API: anatomy
 * (landmark/shell/glyph/input/clear/cancel/scope-bar), the state transition
 * matrix (idle/focused-empty/typing/scope-switched/cleared/disabled), the
 * shared §9 ten-case controlled/uncontrolled matrix for BOTH the query triad
 * and the scope triad, the scope collection-identity contract (audit §16.6),
 * callback truth (one onChange per edit + on clear, one onScopeChange per
 * accepted change, never while disabled), presentation (focus/blur drive
 * active when uncontrolled, controlled active never self-mutates, two-step
 * Escape), ref-truthfulness (ref resolves to the native input), and the
 * no-silently-discarded-props contract (charter §8).
 *
 * Pre-implementation status (component-agent-preamble §5, TDD red): this
 * suite runs against the `search-field.tsx` skeleton, which renders a bare
 * `<search>` landmark wrapping a plain `<input type="search">` and ignores
 * every behavioural prop — EVERY test below except the bare anatomy/ref/
 * accessible-name assertions is expected to fail until `/implement` lands.
 *
 * Mutation-Probe (documented for the /implement commit, not required here —
 * tests-only commit): dropping the in-field clear button's `onChange("")`
 * call turns "typing then clearing fires onChange('') exactly once" red.
 */
/// <reference types="@testing-library/jest-dom" />
import { cleanup, fireEvent, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { createRef } from "react"
import { afterEach, describe, expect, it, vi } from "vitest"
import { describeControlledStateContract } from "../../shared/use-controllable-state.matrix"
import { runAxeUnit } from "../../test-utils/axe-unit"
import { SearchField } from "./search-field"

afterEach(() => {
  cleanup()
})

const landmark = (): HTMLElement => {
  const el = document.querySelector(".lq-search-field")
  if (el === null) throw new Error("expected a .lq-search-field landmark")
  return el as HTMLElement
}

const input = (): HTMLInputElement => screen.getByRole("searchbox")

// ---------------------------------------------------------------------------
// 1. Anatomy (spec.md ## Anatomy, ## Acceptance)
// ---------------------------------------------------------------------------
describe("SearchField — anatomy", () => {
  it("renders a <search> landmark root", () => {
    render(<SearchField aria-label="Search components" />)
    expect(landmark().tagName.toLowerCase()).toBe("search")
  })

  it("renders a native <input type='search'> with the implicit searchbox role", () => {
    render(<SearchField aria-label="Search components" />)
    expect(input()).toHaveAttribute("type", "search")
  })

  it("renders the placeholder prompt", () => {
    render(<SearchField aria-label="Search components" placeholder="Search components" />)
    expect(input()).toHaveAttribute("placeholder", "Search components")
  })

  it("renders no in-field clear button when the query is empty", () => {
    render(<SearchField aria-label="Search components" />)
    expect(screen.queryByRole("button", { name: "Clear search" })).not.toBeInTheDocument()
  })

  it("renders the in-field clear button once the query is non-empty", () => {
    render(<SearchField aria-label="Search components" defaultValue="glass" />)
    expect(screen.getByRole("button", { name: "Clear search" })).toBeInTheDocument()
  })

  it("supports a consumer-overridden clear accessible name", () => {
    render(<SearchField aria-label="Search components" defaultValue="glass" clearLabel="Clear" />)
    expect(screen.getByRole("button", { name: "Clear" })).toBeInTheDocument()
  })

  it("renders no outer cancel button while inactive", () => {
    render(<SearchField aria-label="Search components" />)
    expect(screen.queryByRole("button", { name: "Cancel" })).not.toBeInTheDocument()
  })

  it("renders the outer cancel button while active", () => {
    render(<SearchField aria-label="Search components" defaultActive />)
    expect(screen.getByRole("button", { name: "Cancel" })).toBeInTheDocument()
  })

  it("supports a consumer-overridden cancel accessible name", () => {
    render(<SearchField aria-label="Search components" defaultActive cancelLabel="Dismiss search" />)
    expect(screen.getByRole("button", { name: "Dismiss search" })).toBeInTheDocument()
  })

  it("renders no scope bar when no Scope children are supplied", () => {
    render(<SearchField aria-label="Search components" defaultValue="glass" />)
    expect(screen.queryByRole("radiogroup")).not.toBeInTheDocument()
  })

  it("renders the scope bar as a role=radiogroup once scopes are supplied and revealed", () => {
    render(
      <SearchField
        aria-label="Search components"
        defaultValue="glass"
        scopeActivation="onSearchPresentation"
        defaultActive
      >
        <SearchField.Scope value="all">All</SearchField.Scope>
        <SearchField.Scope value="installed">Installed</SearchField.Scope>
      </SearchField>,
    )
    expect(screen.getByRole("radiogroup")).toBeInTheDocument()
    expect(screen.getAllByRole("radio")).toHaveLength(2)
  })

  it("stamps data-has-scopes on the landmark once Scope children are supplied", () => {
    render(
      <SearchField aria-label="Search components">
        <SearchField.Scope value="all">All</SearchField.Scope>
      </SearchField>,
    )
    expect(landmark()).toHaveAttribute("data-has-scopes", "true")
  })
})

// ---------------------------------------------------------------------------
// 2. States / state transition matrix (spec.md ## States)
// ---------------------------------------------------------------------------
describe("SearchField — states", () => {
  it("idle: data-active is false, no clear, no cancel, no scope bar", () => {
    render(
      <SearchField aria-label="Search components">
        <SearchField.Scope value="all">All</SearchField.Scope>
      </SearchField>,
    )
    expect(landmark()).toHaveAttribute("data-active", "false")
    expect(screen.queryByRole("button", { name: "Clear search" })).not.toBeInTheDocument()
    expect(screen.queryByRole("button", { name: "Cancel" })).not.toBeInTheDocument()
    expect(screen.queryByRole("radiogroup")).not.toBeInTheDocument()
  })

  it("focused-empty: focusing an empty field resolves active=true and shows the cancel button", () => {
    render(<SearchField aria-label="Search components" />)
    fireEvent.focus(input())
    expect(landmark()).toHaveAttribute("data-active", "true")
    expect(screen.getByRole("button", { name: "Cancel" })).toBeInTheDocument()
    expect(screen.queryByRole("button", { name: "Clear search" })).not.toBeInTheDocument()
  })

  it("focused-empty under onTextEntry (default): the scope bar is absent at bare focus", () => {
    render(
      <SearchField aria-label="Search components">
        <SearchField.Scope value="all">All</SearchField.Scope>
      </SearchField>,
    )
    fireEvent.focus(input())
    expect(screen.queryByRole("radiogroup")).not.toBeInTheDocument()
  })

  it("typing: a non-empty query reveals the clear glyph and (under onTextEntry) the scope bar", async () => {
    const user = userEvent.setup()
    render(
      <SearchField aria-label="Search components">
        <SearchField.Scope value="all">All</SearchField.Scope>
      </SearchField>,
    )
    await user.click(input())
    await user.type(input(), "glass")
    expect(screen.getByRole("button", { name: "Clear search" })).toBeInTheDocument()
    expect(screen.getByRole("radiogroup")).toBeInTheDocument()
  })

  it("cleared: tapping clear empties the query, retracts the clear glyph + scope bar, keeps focus", async () => {
    const user = userEvent.setup()
    render(
      <SearchField aria-label="Search components" defaultValue="glass" defaultActive>
        <SearchField.Scope value="all">All</SearchField.Scope>
      </SearchField>,
    )
    await user.click(screen.getByRole("button", { name: "Clear search" }))
    expect(input()).toHaveValue("")
    expect(screen.queryByRole("button", { name: "Clear search" })).not.toBeInTheDocument()
    expect(screen.queryByRole("radiogroup")).not.toBeInTheDocument()
    expect(input()).toHaveFocus()
  })

  it("disabled: sets data-disabled and native disabled on the input", () => {
    render(<SearchField aria-label="Search components" disabled />)
    expect(landmark()).toHaveAttribute("data-disabled", "true")
    expect(input()).toBeDisabled()
  })

  it("disabled: removes the clear/cancel affordances even with a non-empty active query", () => {
    render(<SearchField aria-label="Search components" defaultValue="glass" defaultActive disabled />)
    expect(screen.queryByRole("button", { name: "Clear search" })).not.toBeInTheDocument()
    expect(screen.queryByRole("button", { name: "Cancel" })).not.toBeInTheDocument()
  })
})

// ---------------------------------------------------------------------------
// 3. Callback truth (spec.md ## Interaction, Acceptance #7)
// ---------------------------------------------------------------------------
describe("SearchField — callback truth", () => {
  it("fires onChange with the next full string on every edit", async () => {
    const onChange = vi.fn()
    const user = userEvent.setup()
    render(<SearchField aria-label="Search components" onChange={onChange} />)
    await user.type(input(), "hi")
    expect(onChange).toHaveBeenCalledWith("h")
    expect(onChange).toHaveBeenCalledWith("hi")
  })

  it("clearing fires onChange('') then onClear() exactly once each, in order", async () => {
    const order: string[] = []
    const onChange = vi.fn((v: string) => order.push(`change:${v}`))
    const onClear = vi.fn(() => order.push("clear"))
    const user = userEvent.setup()
    render(<SearchField aria-label="Search components" defaultValue="glass" onChange={onChange} onClear={onClear} />)
    await user.click(screen.getByRole("button", { name: "Clear search" }))
    expect(onChange).toHaveBeenCalledWith("")
    expect(onClear).toHaveBeenCalledTimes(1)
    expect(order).toEqual(["change:", "clear"])
  })

  it("never fires onChange while disabled", () => {
    const onChange = vi.fn()
    render(<SearchField aria-label="Search components" disabled onChange={onChange} />)
    fireEvent.change(input(), { target: { value: "x" } })
    expect(onChange).not.toHaveBeenCalled()
  })

  it("selecting a scope fires onScopeChange with the next value exactly once", async () => {
    const onScopeChange = vi.fn()
    const user = userEvent.setup()
    render(
      <SearchField aria-label="Search components" defaultValue="glass" defaultActive onScopeChange={onScopeChange}>
        <SearchField.Scope value="all">All</SearchField.Scope>
        <SearchField.Scope value="installed">Installed</SearchField.Scope>
      </SearchField>,
    )
    await user.click(screen.getByRole("radio", { name: "Installed" }))
    expect(onScopeChange).toHaveBeenCalledTimes(1)
    expect(onScopeChange).toHaveBeenCalledWith("installed")
  })

  it("re-selecting the already-active scope emits nothing (no-op policy)", async () => {
    const onScopeChange = vi.fn()
    const user = userEvent.setup()
    render(
      <SearchField
        aria-label="Search components"
        defaultValue="glass"
        defaultActive
        defaultScope="all"
        onScopeChange={onScopeChange}
      >
        <SearchField.Scope value="all">All</SearchField.Scope>
        <SearchField.Scope value="installed">Installed</SearchField.Scope>
      </SearchField>,
    )
    await user.click(screen.getByRole("radio", { name: "All" }))
    expect(onScopeChange).not.toHaveBeenCalled()
  })

  it("cancelling fires onActiveChange(false) and onCancel() exactly once each", async () => {
    const onActiveChange = vi.fn()
    const onCancel = vi.fn()
    const user = userEvent.setup()
    render(
      <SearchField aria-label="Search components" defaultActive onActiveChange={onActiveChange} onCancel={onCancel} />,
    )
    await user.click(screen.getByRole("button", { name: "Cancel" }))
    expect(onActiveChange).toHaveBeenCalledTimes(1)
    expect(onActiveChange).toHaveBeenCalledWith(false)
    expect(onCancel).toHaveBeenCalledTimes(1)
  })
})

// ---------------------------------------------------------------------------
// 4. Scope collection identity (audit §16.6, spec.md Acceptance #7)
// ---------------------------------------------------------------------------
describe("SearchField — scope collection identity", () => {
  it("keys each scope by its consumer-supplied value, not its label", () => {
    render(
      <SearchField aria-label="Search components" defaultActive scopeActivation="onSearchPresentation">
        <SearchField.Scope value="s1">Recent</SearchField.Scope>
        <SearchField.Scope value="s2">Recent</SearchField.Scope>
      </SearchField>,
    )
    expect(screen.getAllByRole("radio", { name: "Recent" })).toHaveLength(2)
  })

  it("dev-warns on a duplicate scope value and keeps only the first occurrence", () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => {})
    try {
      render(
        <SearchField aria-label="Search components" defaultActive scopeActivation="onSearchPresentation">
          <SearchField.Scope value="dup">First</SearchField.Scope>
          <SearchField.Scope value="dup">Second</SearchField.Scope>
        </SearchField>,
      )
      expect(screen.getByRole("radio", { name: "First" })).toBeInTheDocument()
      expect(screen.queryByRole("radio", { name: "Second" })).not.toBeInTheDocument()
      const messages = error.mock.calls.map((call) => call.join(" ")).join("\n")
      expect(messages).toContain("SearchField")
    } finally {
      error.mockRestore()
    }
  })

  it("a missing/bogus controlled scope selects nothing", () => {
    render(
      <SearchField aria-label="Search components" defaultActive scopeActivation="onSearchPresentation" scope="ghost">
        <SearchField.Scope value="all">All</SearchField.Scope>
        <SearchField.Scope value="installed">Installed</SearchField.Scope>
      </SearchField>,
    )
    for (const radio of screen.getAllByRole("radio")) {
      expect(radio).toHaveAttribute("aria-checked", "false")
    }
  })

  it("dev-warns on a non-Scope child and filters it in production", () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => {})
    try {
      render(
        <SearchField aria-label="Search components" defaultActive scopeActivation="onSearchPresentation">
          <SearchField.Scope value="all">All</SearchField.Scope>
          <div>not a scope</div>
        </SearchField>,
      )
      expect(error).toHaveBeenCalled()
      expect(screen.queryByText("not a scope")).not.toBeInTheDocument()
    } finally {
      error.mockRestore()
    }
  })

  it("all-disabled scopes: no scope is checked and none is the roving tab stop", () => {
    render(
      <SearchField aria-label="Search components" defaultActive scopeActivation="onSearchPresentation">
        <SearchField.Scope value="all" disabled>
          All
        </SearchField.Scope>
        <SearchField.Scope value="installed" disabled>
          Installed
        </SearchField.Scope>
      </SearchField>,
    )
    for (const radio of screen.getAllByRole("radio")) {
      expect(radio).toHaveAttribute("aria-checked", "false")
    }
  })
})

// ---------------------------------------------------------------------------
// 5. Presentation / active triad (spec.md ## Interaction)
// ---------------------------------------------------------------------------
describe("SearchField — presentation (active triad)", () => {
  it("uncontrolled: blur with an empty query resolves active back to false", () => {
    render(<SearchField aria-label="Search components" />)
    fireEvent.focus(input())
    expect(landmark()).toHaveAttribute("data-active", "true")
    fireEvent.blur(input())
    expect(landmark()).toHaveAttribute("data-active", "false")
  })

  it("uncontrolled: blur with a non-empty query keeps active true", () => {
    render(<SearchField aria-label="Search components" defaultValue="glass" />)
    fireEvent.focus(input())
    fireEvent.blur(input())
    expect(landmark()).toHaveAttribute("data-active", "true")
  })

  it("controlled active never self-mutates on focus/blur — only onActiveChange fires", () => {
    const onActiveChange = vi.fn()
    render(<SearchField aria-label="Search components" active={false} onActiveChange={onActiveChange} />)
    fireEvent.focus(input())
    expect(landmark()).toHaveAttribute("data-active", "false")
    expect(onActiveChange).toHaveBeenCalledWith(true)
  })

  it("two-step Escape: first press clears a non-empty query without deactivating", () => {
    const onChange = vi.fn()
    const onCancel = vi.fn()
    render(
      <SearchField
        aria-label="Search components"
        defaultValue="glass"
        defaultActive
        onChange={onChange}
        onCancel={onCancel}
      />,
    )
    fireEvent.keyDown(input(), { key: "Escape" })
    expect(onChange).toHaveBeenCalledWith("")
    expect(onCancel).not.toHaveBeenCalled()
  })

  it("two-step Escape: a second press (or Escape on an already-empty field) cancels", () => {
    const onCancel = vi.fn()
    render(<SearchField aria-label="Search components" defaultActive onCancel={onCancel} />)
    fireEvent.keyDown(input(), { key: "Escape" })
    expect(onCancel).toHaveBeenCalledTimes(1)
  })
})

// ---------------------------------------------------------------------------
// 6. Ref truthfulness (charter §4) + no-silently-discarded props (charter §8)
// ---------------------------------------------------------------------------
describe("SearchField — ref forwarding (charter §4)", () => {
  it("forwards ref to the native <input> — never the <search> landmark", () => {
    const ref = createRef<HTMLInputElement>()
    render(<SearchField aria-label="Search components" ref={ref} />)
    expect(ref.current).toBeInstanceOf(HTMLInputElement)
    expect(ref.current).toBe(input())
  })

  it("ref.current.focus() focuses the field", () => {
    const ref = createRef<HTMLInputElement>()
    render(<SearchField aria-label="Search components" ref={ref} />)
    ref.current?.focus()
    expect(input()).toHaveFocus()
  })

  it("a callback ref nulls out on unmount", () => {
    const calls: (HTMLInputElement | null)[] = []
    const { unmount } = render(
      <SearchField
        aria-label="Search components"
        ref={(node) => {
          calls.push(node)
        }}
      />,
    )
    unmount()
    expect(calls.at(-1)).toBeNull()
  })
})

describe("SearchField — no silently-discarded inherited props (charter §8)", () => {
  it("forwards className onto the rendered landmark", () => {
    render(<SearchField aria-label="Search components" className="consumer-class" />)
    expect(landmark()).toHaveClass("consumer-class")
  })
})

// ---------------------------------------------------------------------------
// 7. Accessibility
// ---------------------------------------------------------------------------
describe("SearchField — accessibility", () => {
  it("has no blocking axe violations (unit, HIG-warn policy)", async () => {
    const { container } = render(
      <SearchField aria-label="Search components" defaultValue="glass" defaultActive>
        <SearchField.Scope value="all">All</SearchField.Scope>
        <SearchField.Scope value="installed">Installed</SearchField.Scope>
      </SearchField>,
    )
    expect(await runAxeUnit(container)).toEqual([])
  })
})

// ---------------------------------------------------------------------------
// 8. Shared §9 ten-case controlled/uncontrolled matrix — the query triad
// ---------------------------------------------------------------------------
describeControlledStateContract<string>({
  componentName: "SearchField",
  propName: "value",
  initial: "",
  other: "glass",
  expectedRequest: "g",
  element: ({ value, defaultValue, onChange }) => (
    <SearchField aria-label="Search components" value={value} defaultValue={defaultValue} onChange={onChange} />
  ),
  readValue: () => (screen.getByRole("searchbox") as HTMLInputElement).value,
  requestChange: () => fireEvent.change(screen.getByRole("searchbox"), { target: { value: "g" } }),
  ssrMarker: (value) => (value ? `value="${value}"` : 'type="search"'),
  silentInteractions: [
    {
      name: "an edit while disabled",
      element: (onChange) => <SearchField aria-label="Search components" disabled onChange={onChange} />,
      interact: () => fireEvent.change(screen.getByRole("searchbox"), { target: { value: "x" } }),
    },
  ],
})

// ---------------------------------------------------------------------------
// 9. Shared §9 ten-case controlled/uncontrolled matrix — the scope triad
// ---------------------------------------------------------------------------
describeControlledStateContract<string>({
  componentName: "SearchField",
  propName: "scope",
  initial: "all",
  other: "installed",
  expectedRequest: "installed",
  element: ({ value, defaultValue, onChange }) => (
    <SearchField
      aria-label="Search components"
      defaultValue="glass"
      defaultActive
      scopeActivation="onSearchPresentation"
      scope={value}
      defaultScope={defaultValue}
      onScopeChange={onChange}
    >
      <SearchField.Scope value="all">All</SearchField.Scope>
      <SearchField.Scope value="installed">Installed</SearchField.Scope>
    </SearchField>
  ),
  // Read the resolved scope *identity* off `data-value`, never the visible
  // label: the segment now renders its `.Scope` children ("All"/"Installed"),
  // which are decoupled from the `value` identity ("all"/"installed").
  readValue: () => (screen.getByRole("radio", { checked: true }) as HTMLElement).dataset.value ?? "",
  requestChange: () => fireEvent.click(screen.getByRole("radio", { name: "Installed" })),
  ssrMarker: (scope) => (scope === "all" ? "All" : "Installed"),
  silentInteractions: [
    {
      name: "re-selecting the already-active scope",
      element: (onChange) => (
        <SearchField
          aria-label="Search components"
          defaultValue="glass"
          defaultActive
          defaultScope="all"
          scopeActivation="onSearchPresentation"
          onScopeChange={onChange}
        >
          <SearchField.Scope value="all">All</SearchField.Scope>
          <SearchField.Scope value="installed">Installed</SearchField.Scope>
        </SearchField>
      ),
      interact: () => fireEvent.click(screen.getByRole("radio", { name: "All" })),
    },
  ],
})
