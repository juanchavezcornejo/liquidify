/// <reference types="@testing-library/jest-dom" />
import { cleanup, render, screen } from "@testing-library/react"
import { afterEach, describe, expect, it } from "vitest"
import { STORY_SECTION_VOCAB, StorySection } from "."

afterEach(cleanup)

describe("StorySection", () => {
  it("renders the title as visible text", () => {
    render(
      <StorySection title="Styles">
        <span>x</span>
      </StorySection>,
    )
    expect(screen.getByText("Styles")).toBeInTheDocument()
  })

  it("renders children inside the section", () => {
    render(
      <StorySection title="Sizes">
        <button type="button">sm</button>
      </StorySection>,
    )
    expect(screen.getByRole("button", { name: "sm" })).toBeInTheDocument()
  })

  it("renders a <section> root element", () => {
    const { container } = render(
      <StorySection title="Roles">
        <span>child</span>
      </StorySection>,
    )
    expect(container.querySelector("section")).not.toBeNull()
  })
})

describe("STORY_SECTION_VOCAB", () => {
  it("is a non-empty array of strings", () => {
    expect(STORY_SECTION_VOCAB.length).toBeGreaterThan(0)
    expect(typeof STORY_SECTION_VOCAB[0]).toBe("string")
  })

  it("contains Styles and Sizes", () => {
    expect(STORY_SECTION_VOCAB).toContain("Styles")
    expect(STORY_SECTION_VOCAB).toContain("Sizes")
  })
})
