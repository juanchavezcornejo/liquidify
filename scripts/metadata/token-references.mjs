/** Exact CSS declarations are the inventory; prose references are candidates. */
export function declaredTokenNames(stylesheets) {
  const names = new Set()
  for (const css of stylesheets) {
    const source = css.replace(/\/\*[\s\S]*?\*\//gu, "")
    for (const match of source.matchAll(/(?:^|[;{])\s*(--lq-[a-z0-9-]+)\s*:/giu)) {
      names.add(match[1])
    }
  }
  return names
}

export function tokensFromSpec(spec, declared) {
  const section = spec.match(/^##\s+Tokens\s*$([\s\S]*?)(?=^##\s|$(?![\s\S]))/imu)?.[1] ?? ""
  return [...new Set(section.match(/--lq-[a-z0-9-]+/giu) ?? [])]
    .filter((name) => !name.endsWith("-") && declared.has(name))
    .sort((a, b) => a.localeCompare(b, "en"))
}
