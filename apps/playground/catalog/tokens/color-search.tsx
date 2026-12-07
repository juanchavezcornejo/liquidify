"use client"

import { Text, TextField } from "@liquidify/react"
import manifest from "@liquidify/tokens/tokens.json"
import { useEffect, useRef, useState } from "react"
import "@liquidify/tokens/variables.css"
import "@liquidify/react/styles.css"

function expandHex(digits: string) {
  return digits.length === 3 || digits.length === 4 ? [...digits].map((digit) => digit + digit).join("") : digits
}

// The token stylesheet exports hex and rgb(a) colors. Preserve alpha in the hex readout.
function toHex(color: string) {
  if (color.startsWith("#")) return `#${expandHex(color.slice(1)).toUpperCase()}`
  const channels = color.match(/[\d.]+/g)?.map(Number)
  if (!channels || !/^rgba?\(/i.test(color)) return color
  const [red, green, blue, alpha = 1] = channels
  if (red === undefined || green === undefined || blue === undefined) return color
  const bytes = alpha === 1 ? [red, green, blue] : [red, green, blue, alpha * 255]
  const hex = bytes
    .map((byte) => Math.round(byte).toString(16).padStart(2, "0"))
    .join("")
    .toUpperCase()
  return `#${hex}`
}

const defaults = Object.entries(manifest.color).map(([name, value]) => ({
  name: `--lq-color-${name}`,
  hex: toHex(value),
}))

export default function ColorSearch() {
  const [query, setQuery] = useState("")
  const [colors, setColors] = useState(defaults)
  const host = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!host.current) return
    const style = getComputedStyle(host.current)
    const read = () =>
      setColors(
        defaults.map((color) => ({
          ...color,
          hex: toHex(style.getPropertyValue(color.name).trim()) || color.hex,
        })),
      )
    read()
    const observer = new MutationObserver(read)
    for (let node: HTMLElement | null = host.current; node; node = node.parentElement) {
      observer.observe(node, {
        attributes: true,
        attributeFilter: ["class", "style", "data-platform", "data-lq-theme", "data-lq-contrast"],
      })
    }
    const scheme = matchMedia("(prefers-color-scheme: dark)")
    scheme.addEventListener("change", read)
    return () => {
      observer.disconnect()
      scheme.removeEventListener("change", read)
    }
  }, [])
  const term = query.trim().toLowerCase()
  const digits = term.replace(/^#/, "")
  const hex = /^[\da-f]+$/.test(digits) ? `#${expandHex(digits).toUpperCase()}` : ""
  const words = term.split(/\s+/)
  const matches = colors.filter(
    (color) =>
      words.every((word) => color.name.includes(word)) ||
      (hex && (color.hex === hex || (![3, 4, 6, 8].includes(digits.length) && color.hex.startsWith(hex)))),
  )
  return (
    <div ref={host} style={{ display: "grid", gap: "var(--lq-space-8)" }}>
      <TextField
        type="search"
        aria-label="Search colors"
        placeholder="Search by name or hex"
        value={query}
        onChange={setQuery}
        clearable
        clearLabel="Clear search"
      />
      <Text role="status" variant="footnote">
        {matches.length ? `${matches.length} ${matches.length === 1 ? "color" : "colors"}` : "No matching colors"}
      </Text>
      {matches.length > 0 && (
        // biome-ignore lint/a11y/noRedundantRoles: Safari omits the list role when list-style is none.
        <ul role="list" aria-label="Matching colors" data-token-results="">
          {matches.map(({ name, hex }) => (
            <li
              key={name}
              style={{
                display: "grid",
                gridTemplateColumns: "1.125rem minmax(0,1fr) auto",
                alignItems: "center",
                gap: "var(--lq-space-8)",
                paddingBlock: "var(--lq-space-4)",
                paddingInline: "var(--lq-space-4)",
                borderBottom: "1px solid var(--lq-color-separator)",
              }}
            >
              <span
                aria-hidden="true"
                style={{
                  inlineSize: "1rem",
                  blockSize: "1rem",
                  backgroundColor: `var(${name})`,
                  borderRadius: 4,
                  border: "1px solid var(--lq-color-separator)",
                }}
              />
              <span style={{ overflowWrap: "anywhere" }}>
                <Text variant="footnote">{name}</Text>
              </span>
              <Text variant="footnote">{hex}</Text>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
