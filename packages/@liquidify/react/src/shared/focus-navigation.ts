/** Tab-stop selector for the modal focus trap (visible, enabled focusables). */
const FOCUSABLE_SELECTOR =
  'a[href], area[href], button, input:not([type="hidden"]), select, textarea, summary, iframe, object, embed, audio[controls], video[controls], [contenteditable], [tabindex]'

/** Eligible tab stops in keyboard order, independent of browser tabbing preferences. */
export const focusableWithin = (root: HTMLElement): HTMLElement[] => {
  const candidates = Array.from(root.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)).filter((element) => {
    if (element.matches(":disabled") || element.closest('[inert], [hidden], [aria-hidden="true"]')) return false
    // Explicit negative tabindex always opts out. A few native tab stops expose
    // a negative default IDL value, so recognize their semantics separately.
    if (element.hasAttribute("tabindex") && element.tabIndex < 0) return false
    const editable = ["", "true", "plaintext-only"].includes(element.getAttribute("contenteditable") ?? "false")
    const editableParent = element.parentElement?.closest<HTMLElement>("[contenteditable]")
    const nestedEditable =
      editableParent &&
      ["", "true", "plaintext-only"].includes(editableParent.getAttribute("contenteditable") ?? "false")
    const summary =
      element.tagName === "SUMMARY" &&
      element.parentElement?.tagName === "DETAILS" &&
      element.parentElement.querySelector(":scope > summary") === element
    if (element.tagName === "SUMMARY" && !summary && !element.hasAttribute("tabindex")) return false
    const nativeHost = element.matches("iframe, object, embed, audio[controls], video[controls]")
    if (element.tabIndex < 0 && !summary && !nativeHost && !(editable && !nestedEditable)) return false
    if (editable && nestedEditable && !element.hasAttribute("tabindex")) return false
    for (let ancestor: HTMLElement | null = element; ancestor && ancestor !== root; ancestor = ancestor.parentElement) {
      const style = getComputedStyle(ancestor)
      if (style.display === "none" || style.visibility === "hidden" || style.visibility === "collapse") return false
      if (ancestor.tagName === "DETAILS" && !ancestor.hasAttribute("open")) {
        const disclosure = ancestor.querySelector(":scope > summary")
        if (!disclosure?.contains(element)) return false
      }
    }
    return true
  })
  return candidates
    .filter((element) => {
      if (!(element instanceof HTMLInputElement) || element.type !== "radio" || !element.name) return true
      const group = candidates.filter(
        (candidate): candidate is HTMLInputElement =>
          candidate instanceof HTMLInputElement &&
          candidate.type === "radio" &&
          candidate.name === element.name &&
          candidate.form === element.form,
      )
      return element === (group.find((candidate) => candidate.checked) ?? group[0])
    })
    .sort((a, b) => {
      const aOrder = a.tabIndex > 0 ? a.tabIndex : Number.MAX_SAFE_INTEGER
      const bOrder = b.tabIndex > 0 ? b.tabIndex : Number.MAX_SAFE_INTEGER
      return aOrder - bOrder
    })
}
