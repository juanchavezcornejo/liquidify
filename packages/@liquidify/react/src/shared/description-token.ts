/** Own one aria-describedby token while preserving current consumer references. */
export const ownDescriptionToken = (trigger: HTMLElement, id: string): (() => void) => {
  const update = (include: boolean): void => {
    const current = trigger.getAttribute("aria-describedby")
    let tokens = [...new Set((current ?? "").split(/\s+/).filter(Boolean))]
    if (include) {
      // Preserve token order: two owners may observe the same element, and
      // moving each owned token to the end would make their observers loop.
      if (!tokens.includes(id)) tokens.push(id)
    } else tokens = tokens.filter((token) => token !== id)
    const next = tokens.join(" ")
    if (next === (current ?? "")) return
    if (next) trigger.setAttribute("aria-describedby", next)
    else trigger.removeAttribute("aria-describedby")
  }
  update(true)
  const observer = new MutationObserver(() => update(true))
  observer.observe(trigger, { attributes: true, attributeFilter: ["aria-describedby"] })
  return () => {
    observer.disconnect()
    update(false)
  }
}
