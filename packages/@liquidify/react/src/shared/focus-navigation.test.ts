import { describe, expect, it } from "vitest"
import { focusableWithin } from "./focus-navigation"

function tabStops(markup: string) {
  const root = document.createElement("div")
  root.innerHTML = markup
  document.body.append(root)
  try {
    return focusableWithin(root).map((element) => element.id)
  } finally {
    root.remove()
  }
}

describe("modal keyboard order", () => {
  it("orders positive tab stops first and preserves document order within each priority", () => {
    expect(
      tabStops(`
        <input id="normal">
        <button id="second" tabindex="2"></button>
        <button id="first" tabindex="1"></button>
        <a id="also-second" href="#" tabindex="2"></a>
        <span id="explicit" tabindex="0"></span>
        <button tabindex="-1"></button>
      `),
    ).toEqual(["first", "second", "also-second", "normal", "explicit"])
  })

  it("only exposes the first summary and its controls when a disclosure is closed", () => {
    expect(
      tabStops(`
        <summary>Orphan</summary>
        <details>
          <summary id="closed">Title <a id="help" href="#">Help</a></summary>
          <button>Hidden</button>
        </details>
        <details open>
          <summary id="open">Title</summary>
          <summary>Extra</summary>
          <button id="visible">Body</button>
        </details>
        <details><button>Hidden without a summary</button></details>
      `),
    ).toEqual(["closed", "help", "open", "visible"])
  })

  it.each(["", "true", "plaintext-only"])("respects nested editing hosts with contenteditable=%s", (mode) => {
    expect(
      tabStops(`
        <div id="outer" contenteditable="${mode}">
          <div contenteditable="${mode}"></div>
          <div id="opt-in" contenteditable="${mode}" tabindex="0"></div>
        </div>
        <div contenteditable="false"><div id="independent" contenteditable="${mode}"></div></div>
        <div contenteditable="${mode}" tabindex="-1"></div>
      `),
    ).toEqual(["outer", "opt-in", "independent"])
  })

  it("groups eligible radios by form and name and keeps unnamed radios independent", () => {
    expect(
      tabStops(`
        <form>
          <input name="size" id="text">
          <input type="radio" name="size">
          <input type="radio" name="size" checked id="chosen">
          <input type="radio" name="color" id="first">
          <input type="radio" name="color">
        </form>
        <form>
          <input type="radio" name="size" checked disabled>
          <input type="radio" name="size" id="other-form">
          <input type="radio" id="one"><input type="radio" id="two">
        </form>
      `),
    ).toEqual(["text", "chosen", "first", "other-form", "one", "two"])
  })

  it("excludes hidden subtrees and honors explicit opt-out on media controls", () => {
    expect(
      tabStops(`
        <div style="display:none"><button>Hidden</button></div>
        <div style="visibility:collapse"><button>Collapsed</button></div>
        <div style="visibility:hidden"><button>Invisible</button></div>
        <div inert><a href="#">Inert</a></div>
        <div aria-hidden="true"><input></div>
        <video controls tabindex="-1"></video>
        <audio controls id="audio"></audio>
        <video controls id="video"></video>
      `),
    ).toEqual(["audio", "video"])
  })
})
