/** Compact generated facts, without exporting branch-detail payloads. */
export function compactProp(prop) {
  const forms = prop.branches?.length ? prop.branches : [prop]
  const requirement = prop.required ? "required" : forms.some((p) => p.required) ? "conditional" : "optional"
  const defaults = new Set(forms.map((p) => p.defaultValue))
  const defaultValue = defaults.size === 1 ? forms[0].defaultValue : undefined
  return {
    name: prop.name,
    type: prop.type,
    required: prop.required,
    requirement,
    description: prop.description,
    declaredIn: prop.declaredIn,
    ...(defaultValue === undefined ? {} : { defaultValue }),
  }
}
