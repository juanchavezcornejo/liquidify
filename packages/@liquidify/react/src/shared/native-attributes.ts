/** Preserve native attributes while excluding unsupported content/style escape hatches. */
export function nativeAttributes<T extends object>(props: T): Omit<T, "style" | "dangerouslySetInnerHTML"> {
  const attributes = { ...props }
  Reflect.deleteProperty(attributes, "style")
  Reflect.deleteProperty(attributes, "dangerouslySetInnerHTML")
  return attributes
}
