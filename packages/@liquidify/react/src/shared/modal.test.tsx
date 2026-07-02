/**
 * Unit suite for the Modal primitive (LQ-721).
 *
 * Modal is the shared dialog card composed inside {@link Overlay}: a glass
 * surface carrying the WAI-ARIA dialog contract (`role="dialog"`,
 * `aria-modal`), with `Modal.Header` / `Modal.Body` / `Modal.Footer` layout
 * slots. Modal auto-wires `aria-labelledby` → the rendered `Modal.Header` and
 * `aria-describedby` → the rendered `Modal.Body`, so consumers stop threading
 * ids by hand.
 *
 * Coverage target (ADR-0002): 100% line.
 *
 * Mutation probe (ADR-0002): drop the header-presence guard on
 * `aria-labelledby` (always wire it) — the "no Header → no aria-labelledby"
 * test goes red.
 */

/// <reference types="@testing-library/jest-dom" />
import { cleanup, render, screen } from "@testing-library/react"
import { afterEach, describe, expect, it } from "vitest"
import { Modal } from "./modal"

afterEach(() => {
  cleanup()
})

// ---------------------------------------------------------------------------
// 1. Dialog semantics
// ---------------------------------------------------------------------------
describe("Modal — dialog semantics", () => {
  it("is a modal dialog with tabindex -1", () => {
    render(
      <Modal>
        <p>body</p>
      </Modal>,
    )
    const dialog = screen.getByRole("dialog")
    expect(dialog).toHaveAttribute("aria-modal", "true")
    expect(dialog).toHaveAttribute("tabindex", "-1")
  })

  it("forwards an aria-label fallback", () => {
    render(
      <Modal aria-label="Saved">
        <p>body</p>
      </Modal>,
    )
    expect(screen.getByRole("dialog")).toHaveAttribute("aria-label", "Saved")
  })
})

// ---------------------------------------------------------------------------
// 2. Glass surface
// ---------------------------------------------------------------------------
describe("Modal — glass surface", () => {
  it("renders a glass card and forwards material + className", () => {
    render(
      <Modal material="frosted" className="extra">
        <p>body</p>
      </Modal>,
    )
    const card = screen.getByRole("dialog")
    expect(card).toHaveClass("lq-modal")
    expect(card).toHaveClass("lq-glass")
    expect(card).toHaveClass("extra")
    expect(card).toHaveAttribute("data-glass-material", "frosted")
  })

  it("renders its children", () => {
    render(
      <Modal>
        <p>hello body</p>
      </Modal>,
    )
    expect(screen.getByRole("dialog")).toHaveTextContent("hello body")
  })
})

// ---------------------------------------------------------------------------
// 2b. Size axis
// ---------------------------------------------------------------------------
describe("Modal — size", () => {
  it("stamps data-size='dynamic' by default", () => {
    render(
      <Modal>
        <p>body</p>
      </Modal>,
    )
    expect(screen.getByRole("dialog")).toHaveAttribute("data-size", "dynamic")
  })

  it("stamps the requested size", () => {
    render(
      <Modal size="fullscreen">
        <p>body</p>
      </Modal>,
    )
    expect(screen.getByRole("dialog")).toHaveAttribute("data-size", "fullscreen")
  })
})

// ---------------------------------------------------------------------------
// 3. Slots
// ---------------------------------------------------------------------------
describe("Modal — slots", () => {
  it("renders Header / Body / Footer with their classes", () => {
    render(
      <Modal>
        <Modal.Header>Title</Modal.Header>
        <Modal.Body>Message</Modal.Body>
        <Modal.Footer>Actions</Modal.Footer>
      </Modal>,
    )
    expect(document.querySelector(".lq-modal-header")).toHaveTextContent("Title")
    expect(document.querySelector(".lq-modal-body")).toHaveTextContent("Message")
    expect(document.querySelector(".lq-modal-footer")).toHaveTextContent("Actions")
  })

  it("slots merge a custom className and forward rest props", () => {
    render(
      <Modal>
        <Modal.Footer className="lq-alert-actions" data-layout="row">
          Actions
        </Modal.Footer>
      </Modal>,
    )
    const footer = document.querySelector(".lq-modal-footer")
    expect(footer).toHaveClass("lq-alert-actions")
    expect(footer).toHaveAttribute("data-layout", "row")
  })
})

// ---------------------------------------------------------------------------
// 4. aria auto-wiring
// ---------------------------------------------------------------------------
describe("Modal — aria auto-wiring", () => {
  it("labels the dialog with the Header", () => {
    render(
      <Modal>
        <Modal.Header>Delete file?</Modal.Header>
      </Modal>,
    )
    const dialog = screen.getByRole("dialog")
    const labelledby = dialog.getAttribute("aria-labelledby")
    expect(labelledby).toBeTruthy()
    expect(document.getElementById(labelledby as string)).toHaveTextContent("Delete file?")
  })

  it("describes the dialog with the Body", () => {
    render(
      <Modal>
        <Modal.Header>Delete file?</Modal.Header>
        <Modal.Body>This can’t be undone.</Modal.Body>
      </Modal>,
    )
    const dialog = screen.getByRole("dialog")
    const describedby = dialog.getAttribute("aria-describedby")
    expect(describedby).toBeTruthy()
    expect(document.getElementById(describedby as string)).toHaveTextContent("This can’t be undone.")
  })

  it("omits aria-describedby when there is no Body", () => {
    render(
      <Modal>
        <Modal.Header>Bookmarked</Modal.Header>
      </Modal>,
    )
    expect(screen.getByRole("dialog")).not.toHaveAttribute("aria-describedby")
  })

  it("omits aria-labelledby when there is no Header (uses aria-label instead)", () => {
    render(
      <Modal aria-label="Saved">
        <Modal.Body>All set.</Modal.Body>
      </Modal>,
    )
    expect(screen.getByRole("dialog")).not.toHaveAttribute("aria-labelledby")
  })

  it("ignores non-element children when scanning for slots", () => {
    render(
      <Modal aria-label="Saved">
        bare text
        <Modal.Header>Titled</Modal.Header>
      </Modal>,
    )
    const dialog = screen.getByRole("dialog")
    expect(dialog).toHaveTextContent("bare text")
    // The stray text node is skipped; the Header still wires the label.
    expect(dialog.getAttribute("aria-labelledby")).toBeTruthy()
  })
})
