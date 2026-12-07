// React declares these native attributes without a documentation comment.
const nativeDescriptions = new Map([
  ["children", "Provides the content rendered inside the element."],
  ["dir", "Sets the text direction for this element and its descendants."],
  ["hidden", "Hides the element while keeping it in the document."],
  ["id", "Sets the element identifier for links and accessibility relationships."],
  ["lang", "Sets the language of the element’s content."],
  ["role", "Sets the accessibility role of the rendered element."],
  ["translate", "Indicates whether the element’s text should be translated."],
])

/** Compact generated facts, without exporting branch-detail payloads. */
export function compactProp(prop) {
  const forms = prop.branches?.length ? prop.branches : [prop]
  const requirement = prop.required ? "required" : forms.some((p) => p.required) ? "conditional" : "optional"
  // A required discriminant has no omission default of its own. Retain
  // explicitly documented differences between forms instead of picking one.
  const defaults = new Set(
    forms.filter((form) => !form.required || form.defaultValue !== undefined).map((form) => form.defaultValue),
  )
  const native = prop.declaredIn?.includes("/@types/react/")
  const [common] = defaults
  const known = defaults.size === 1 && common !== "undefined" && common !== "`undefined`" ? common : undefined
  const defaultValue = known ?? (native && prop.name === "hidden" && !prop.required ? "false" : undefined)
  return {
    name: prop.name,
    type: prop.type,
    required: prop.required,
    requirement,
    description: prop.description || (native ? (nativeDescriptions.get(prop.name) ?? "") : ""),
    declaredIn: prop.declaredIn,
    ...(prop.typeReference ? { typeReference: prop.typeReference } : {}),
    ...(defaultValue === undefined ? {} : { defaultValue }),
  }
}
