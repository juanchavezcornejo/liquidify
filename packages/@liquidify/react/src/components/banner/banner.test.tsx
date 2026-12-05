/**
 * Banner unit suite — LQ-751 (Phase 5).
 *
 * Exercises spec.md's acceptance criteria against the public API: anatomy
 * (glyph/title/message/actions/dismiss), the resolved a11y `role` (severity →
 * `alert`/`status`/`region`), the open (presentation) triad — including the
 * shared §9 ten-case controlled/uncontrolled matrix — the actions collection
 * identity contract (duplicate `id` dev-warning + first-wins), the
 * closesOnClick / disabled interaction contract, ref forwarding, and the
 * no-silently-discarded-props contract (charter §8).
 *
 * Pre-implementation status (component-agent-preamble §5, TDD red): this
 * suite runs against the `banner.tsx` skeleton, which renders the title only
 * and ignores every other prop — EVERY test below except the bare title
 * render is expected to fail until `/implement` lands.
 *
 * Mutation-Probe (documented for the /implement commit, not required here —
 * tests-only commit): deleting the `onOpenChange(false)` call from the
 * dismiss handler turns "dismiss: pressing the dismiss control fires
 * onOpenChange(false) exactly once" red.
 */
import { cleanup, fireEvent, render, screen } from "@testing-library/react"
import { createRef } from "react"
import { afterEach, describe, expect, it, vi } from "vitest"
import { Icon } from "../../icon"
import { describeControlledStateContract } from "../../shared/use-controllable-state.matrix"
import { runAxeUnit } from "../../test-utils/axe-unit"
import { Banner, type BannerAction } from "./banner"

afterEach(() => {
  cleanup()
})

const bar = (): HTMLElement => {
  const el = document.querySelector(".lq-banner")
  if (el === null) throw new Error("expected a .lq-banner root")
  return el as HTMLElement
}

// ---------------------------------------------------------------------------
// 1. Anatomy (spec.md ## Anatomy, ## Acceptance)
// ---------------------------------------------------------------------------
describe("Banner — anatomy", () => {
  it("renders the title", () => {
    render(<Banner dismissLabel={"Dismiss"} title="Update available" />)
    expect(bar()).toHaveTextContent("Update available")
  })

  it("renders the optional message alongside the title", () => {
    render(<Banner dismissLabel={"Dismiss"} title="Update available" message="A new version is ready to install." />)
    expect(bar()).toHaveTextContent("A new version is ready to install.")
  })

  it("renders supporting items as an accessible list, with a description when no message is present", () => {
    const { rerender } = render(
      <Banner
        dismissLabel={"Dismiss"}
        title="Update available"
        items={["Restart required", <strong key="backup">Back up first</strong>]}
      />,
    )
    expect(screen.getAllByRole("listitem").map((item) => item.textContent)).toEqual([
      "Restart required",
      "Back up first",
    ])
    expect(bar()).toHaveAccessibleDescription("Restart required Back up first")
    rerender(
      <Banner
        dismissLabel={"Dismiss"}
        title="Update available"
        message="Ready to install"
        items={["Restart required"]}
      />,
    )
    expect(bar()).toHaveAccessibleDescription("Ready to install")
    expect(screen.getByRole("listitem")).toHaveTextContent("Restart required")
    rerender(<Banner dismissLabel={"Dismiss"} title="Update available" items={[]} />)
    expect(screen.queryByRole("list")).not.toBeInTheDocument()
    expect(bar()).not.toHaveAttribute("aria-describedby")
  })

  it("does not render a message when none is supplied", () => {
    render(<Banner dismissLabel={"Dismiss"} title="Update available" />)
    expect(screen.queryByText(/ready to install/)).not.toBeInTheDocument()
  })

  it("renders the trailing action row when actions are supplied", () => {
    render(<Banner dismissLabel={"Dismiss"} title="Upload failed" actions={[{ id: "retry", label: "Retry" }]} />)
    expect(screen.getByRole("button", { name: "Retry" })).toBeInTheDocument()
  })

  it("renders no action buttons when actions is omitted", () => {
    // `dismissible={false}` isolates the actions concern: the default dismiss
    // control is itself a role="button" (asserted below and per the locked
    // spec's `dismissible: true` default), so it is removed here to leave the
    // count measuring only the action row.
    render(<Banner title="Upload failed" dismissible={false} />)
    expect(screen.queryAllByRole("button")).toHaveLength(0)
  })

  it("renders the dismiss control when dismissible is true (the default)", () => {
    render(<Banner dismissLabel={"Dismiss"} title="Update available" />)
    expect(screen.getByRole("button", { name: "Dismiss" })).toBeInTheDocument()
  })

  it("does not render a dismiss control when dismissible is false", () => {
    render(<Banner title="Update available" dismissible={false} />)
    expect(screen.queryByRole("button", { name: "Dismiss" })).not.toBeInTheDocument()
  })

  it("supports a consumer-overridden dismiss accessible name", () => {
    render(<Banner title="Update available" dismissLabel="Close notification" />)
    expect(screen.getByRole("button", { name: "Close notification" })).toBeInTheDocument()
  })

  it("renders a consumer-supplied dismissIcon inside the dismiss control", () => {
    render(
      <Banner dismissLabel={"Dismiss"} title="Update available" dismissIcon={<span data-testid="custom-dismiss" />} />,
    )
    const dismiss = screen.getByRole("button", { name: "Dismiss" })
    expect(dismiss).toContainElement(screen.getByTestId("custom-dismiss"))
  })

  it("stamps data-status on the bar root, defaulting to info", () => {
    render(<Banner dismissLabel={"Dismiss"} title="Update available" />)
    expect(bar()).toHaveAttribute("data-status", "info")
  })

  it("stamps the consumer-supplied status", () => {
    render(<Banner dismissLabel={"Dismiss"} title="Low storage" status="warning" />)
    expect(bar()).toHaveAttribute("data-status", "warning")
  })
})

// ---------------------------------------------------------------------------
// 2. Accessibility — role derivation (spec.md ## Accessibility, Acceptance #5)
// ---------------------------------------------------------------------------
describe("Banner — role derivation by severity", () => {
  it.each([
    ["warning", "alert"],
    ["error", "alert"],
    ["info", "status"],
    ["success", "status"],
    ["neutral", "status"],
  ] as const)("status=%s resolves role=%s", (status, role) => {
    render(<Banner dismissLabel={"Dismiss"} title="Notice" status={status} />)
    expect(bar()).toHaveAttribute("role", role)
  })

  it("live=false resolves role=region regardless of status", () => {
    render(<Banner dismissLabel={"Dismiss"} title="Notice" status="error" live={false} />)
    expect(bar()).toHaveAttribute("role", "region")
  })

  it("the accessible name is the title (aria-labelledby)", () => {
    render(<Banner dismissLabel={"Dismiss"} title="Update available" />)
    const labelledby = bar().getAttribute("aria-labelledby")
    expect(labelledby).not.toBeNull()
    expect(document.getElementById(labelledby as string)).toHaveTextContent("Update available")
  })

  it("the message is associated via aria-describedby", () => {
    render(<Banner dismissLabel={"Dismiss"} title="Update available" message="A new version is ready." />)
    const describedby = bar().getAttribute("aria-describedby")
    expect(describedby).not.toBeNull()
    expect(document.getElementById(describedby as string)).toHaveTextContent("A new version is ready.")
  })

  it("never sets tabIndex on the bar root (APG: an alert must not trap focus)", () => {
    render(<Banner dismissLabel={"Dismiss"} title="Update available" />)
    expect(bar()).not.toHaveAttribute("tabindex")
  })

  it("the dismiss control has an accessible name by default", () => {
    render(<Banner dismissLabel={"Dismiss"} title="Update available" />)
    expect(screen.getByRole("button", { name: "Dismiss" })).toHaveAccessibleName("Dismiss")
  })

  it("has no blocking axe violations (unit, HIG-warn policy)", async () => {
    const { container } = render(
      <Banner
        dismissLabel={"Dismiss"}
        title="Upload failed"
        message="Check your connection."
        actions={[{ id: "retry", label: "Retry" }]}
      />,
    )
    expect(await runAxeUnit(container)).toEqual([])
  })
})

// ---------------------------------------------------------------------------
// 3. Actions — collection identity (audit §16.6, spec.md Acceptance #7)
// ---------------------------------------------------------------------------
describe("Banner — actions collection identity", () => {
  it("keys each rendered action by its consumer-supplied id, not role+label", () => {
    const actions: BannerAction[] = [
      { id: "a1", label: "Retry" },
      { id: "a2", label: "Retry" }, // duplicate label, distinct id — must both render
    ]
    render(<Banner dismissLabel={"Dismiss"} title="Upload failed" actions={actions} />)
    expect(screen.getAllByRole("button", { name: "Retry" })).toHaveLength(2)
  })

  it("dev-warns on a duplicate action id and keeps only the first occurrence", () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => {})
    try {
      const onFirst = vi.fn()
      const onSecond = vi.fn()
      render(
        <Banner
          dismissLabel={"Dismiss"}
          title="Upload failed"
          actions={[
            { id: "dup", label: "First", onClick: onFirst },
            { id: "dup", label: "Second", onClick: onSecond },
          ]}
        />,
      )
      expect(screen.getByRole("button", { name: "First" })).toBeInTheDocument()
      expect(screen.queryByRole("button", { name: "Second" })).not.toBeInTheDocument()
      const messages = error.mock.calls.map((call) => call.join(" ")).join("\n")
      expect(messages).toContain("duplicate collection id")
      expect(messages).toContain("Banner")
    } finally {
      error.mockRestore()
    }
  })

  it("renders a disabled action as a native disabled <button> (Shape N)", () => {
    render(
      <Banner
        dismissLabel={"Dismiss"}
        title="Upload failed"
        actions={[{ id: "retry", label: "Retry", disabled: true }]}
      />,
    )
    const button = screen.getByRole("button", { name: "Retry" })
    expect(button).toBeDisabled()
    expect(button).not.toHaveAttribute("aria-disabled")
  })

  it("a disabled action's onClick never fires", () => {
    const actionClick = vi.fn()
    render(
      <Banner
        dismissLabel={"Dismiss"}
        title="Upload failed"
        actions={[{ id: "retry", label: "Retry", onClick: actionClick, disabled: true }]}
      />,
    )
    fireEvent.click(screen.getByRole("button", { name: "Retry" }))
    expect(actionClick).not.toHaveBeenCalled()
  })
})

// ---------------------------------------------------------------------------
// 4. Interaction (spec.md ## Interaction, ## States transition matrix)
// ---------------------------------------------------------------------------
describe("Banner — interaction", () => {
  it("an action press runs onClick exactly once", () => {
    const actionClick = vi.fn()
    render(
      <Banner
        dismissLabel={"Dismiss"}
        title="Upload failed"
        actions={[{ id: "retry", label: "Retry", onClick: actionClick }]}
      />,
    )
    fireEvent.click(screen.getByRole("button", { name: "Retry" }))
    expect(actionClick).toHaveBeenCalledTimes(1)
  })

  it("a plain action press (closesOnClick unset) does not fire onOpenChange", () => {
    const onOpenChange = vi.fn()
    render(
      <Banner
        dismissLabel={"Dismiss"}
        title="Upload failed"
        defaultOpen
        onOpenChange={onOpenChange}
        actions={[{ id: "retry", label: "Retry", onClick: () => {} }]}
      />,
    )
    fireEvent.click(screen.getByRole("button", { name: "Retry" }))
    expect(onOpenChange).not.toHaveBeenCalled()
    expect(screen.queryByRole("button", { name: "Retry" })).toBeInTheDocument()
  })

  it("closesOnClick=true runs onClick then fires onOpenChange(false), once each, in order", () => {
    const order: string[] = []
    const actionClick = vi.fn(() => order.push("press"))
    const onOpenChange = vi.fn((next: boolean) => order.push(`open:${next}`))
    render(
      <Banner
        dismissLabel={"Dismiss"}
        title="Undo delete"
        defaultOpen
        onOpenChange={onOpenChange}
        actions={[{ id: "undo", label: "Undo", onClick: actionClick, closesOnClick: true }]}
      />,
    )
    fireEvent.click(screen.getByRole("button", { name: "Undo" }))
    expect(actionClick).toHaveBeenCalledTimes(1)
    expect(onOpenChange).toHaveBeenCalledTimes(1)
    expect(onOpenChange).toHaveBeenCalledWith(false)
    expect(order).toEqual(["press", "open:false"])
  })

  it("dismiss: pressing the dismiss control fires onOpenChange(false) exactly once", () => {
    const onOpenChange = vi.fn()
    render(<Banner dismissLabel={"Dismiss"} title="Update available" defaultOpen onOpenChange={onOpenChange} />)
    fireEvent.click(screen.getByRole("button", { name: "Dismiss" }))
    expect(onOpenChange).toHaveBeenCalledTimes(1)
    expect(onOpenChange).toHaveBeenCalledWith(false)
  })

  it("dismissed: dismiss control fires onOpenChange(false) and the bar unmounts", () => {
    const onOpenChange = vi.fn()
    render(<Banner dismissLabel={"Dismiss"} title="Update available" defaultOpen onOpenChange={onOpenChange} />)
    expect(document.querySelector(".lq-banner")).toBeInTheDocument()
    fireEvent.click(screen.getByRole("button", { name: "Dismiss" }))
    expect(onOpenChange).toHaveBeenCalledTimes(1)
    expect(onOpenChange).toHaveBeenCalledWith(false)
    expect(document.querySelector(".lq-banner")).not.toBeInTheDocument()
  })

  it("uncontrolled: dismiss removes the bar from the DOM", () => {
    render(<Banner dismissLabel={"Dismiss"} title="Update available" defaultOpen />)
    expect(document.querySelector(".lq-banner")).toBeInTheDocument()
    fireEvent.click(screen.getByRole("button", { name: "Dismiss" }))
    expect(document.querySelector(".lq-banner")).not.toBeInTheDocument()
  })

  it("open=false renders nothing", () => {
    render(<Banner dismissLabel={"Dismiss"} title="Update available" open={false} />)
    expect(document.querySelector(".lq-banner")).not.toBeInTheDocument()
  })

  it("a banner passed no open prop renders visible by default (defaultOpen=true)", () => {
    render(<Banner dismissLabel={"Dismiss"} title="Update available" />)
    expect(document.querySelector(".lq-banner")).toBeInTheDocument()
  })
})

// ---------------------------------------------------------------------------
// 5. Truthful prop base (charter §4/§8) — ref + no-silently-discarded props
// ---------------------------------------------------------------------------
describe("Banner — ref forwarding (charter §4)", () => {
  it("forwards ref to the rendered bar — an HTMLDivElement carrying the a11y role", () => {
    const ref = createRef<HTMLDivElement>()
    render(<Banner dismissLabel={"Dismiss"} title="Update available" defaultOpen ref={ref} />)
    expect(ref.current).toBeInstanceOf(HTMLDivElement)
    expect(document.body.contains(ref.current)).toBe(true)
  })

  it("leaves ref null while closed", () => {
    const ref = createRef<HTMLDivElement>()
    render(<Banner dismissLabel={"Dismiss"} title="Update available" open={false} ref={ref} />)
    expect(ref.current).toBeNull()
  })
})

describe("Banner — no silently-discarded inherited props (charter §8)", () => {
  it("forwards className onto the bar root", () => {
    render(<Banner dismissLabel={"Dismiss"} title="Update available" className="consumer-class" />)
    expect(bar()).toHaveClass("consumer-class")
  })

  it("forwards id onto the bar root", () => {
    render(<Banner dismissLabel={"Dismiss"} title="Update available" id="my-banner" />)
    expect(bar()).toHaveAttribute("id", "my-banner")
  })
})

// ---------------------------------------------------------------------------
// 6. Shared §9 ten-case controlled/uncontrolled matrix — the open triad
// ---------------------------------------------------------------------------
const matrixDismiss = (): HTMLElement => screen.getByRole("button", { name: "Dismiss" })

describeControlledStateContract<boolean>({
  componentName: "Banner",
  propName: "open",
  initial: true,
  other: false,
  expectedRequest: false,
  element: ({ value, defaultValue, onChange }) => (
    <Banner
      dismissLabel={"Dismiss"}
      title="Update available"
      open={value}
      defaultOpen={defaultValue}
      onOpenChange={onChange}
    />
  ),
  readValue: () => document.querySelector(".lq-banner") !== null,
  requestChange: () => fireEvent.click(matrixDismiss()),
  ssrMarker: (open) => (open ? 'class="lq-banner' : ""),
  silentInteractions: [
    {
      name: "a plain action press (closesOnClick unset)",
      element: (onChange) => (
        <Banner
          dismissLabel={"Dismiss"}
          title="Upload failed"
          defaultOpen
          onOpenChange={onChange}
          actions={[{ id: "retry", label: "Retry", onClick: () => {} }]}
        />
      ),
      interact: () => fireEvent.click(screen.getByRole("button", { name: "Retry" })),
    },
  ],
})

describe("Banner — P2 literal string and explicit glyph contract", () => {
  it("preserves literal string content and the dismiss name", () => {
    render(<Banner title="Status" icon="info-circle" dismissIcon="xmark" dismissLabel="Close status" />)
    const glyph = bar().querySelector(".lq-banner-glyph")
    expect(glyph).toHaveTextContent("info-circle")
    expect(glyph?.querySelector("svg")).toBeNull()
    expect(screen.getByRole("button", { name: "Close status" })).toHaveTextContent("xmark")
    expect(screen.getByRole("status")).toHaveAccessibleName("Status")
  })
  it("renders explicit registry Icon elements without default duplication", () => {
    render(
      <Banner
        dismissLabel={"Dismiss"}
        title="Status"
        icon={<Icon name="info-circle" />}
        dismissIcon={<Icon name="xmark" />}
      />,
    )
    expect(bar().querySelector(".lq-banner-glyph")?.querySelectorAll("svg")).toHaveLength(1)
    expect(screen.getByRole("button", { name: "Dismiss" }).querySelectorAll("svg")).toHaveLength(1)
  })
})
