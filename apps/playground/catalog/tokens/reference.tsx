"use client"

import { Text, TextField } from "@liquidify/react"
import manifest from "@liquidify/tokens/tokens.json"
import { useEffect, useMemo, useRef, useState } from "react"
import "@liquidify/tokens/variables.css"
import "@liquidify/react/styles.css"

const groups = {
  "Spacing & sizing": ["space", "hit-target"],
  Typography: ["font-family", "font-size", "font-weight", "line-height", "letter-spacing"],
  "Shape & elevation": ["radius", "shadow", "opacity"],
  "Motion values": ["duration", "easing", "motion"],
  Layout: ["bp", "z"],
} as const
export default function Reference({ group = "Spacing & sizing" }: { group?: keyof typeof groups }) {
  const host = useRef<HTMLDivElement>(null)
  const [query, setQuery] = useState("")
  const defaults = useMemo(
    () =>
      groups[group].flatMap((category) =>
        Object.entries(manifest[category]).map(([key, value]) => ({
          name: `--lq-${category}-${key}`,
          value: Array.isArray(value) ? value.join(", ") : String(value),
        })),
      ),
    [group],
  )
  const [tokens, setTokens] = useState(defaults)
  useEffect(() => {
    if (!host.current) return
    const style = getComputedStyle(host.current)
    const read = () =>
      setTokens(
        defaults.map((token) => ({
          name: token.name,
          value: style.getPropertyValue(token.name).trim() || token.value,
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
  }, [defaults])

  const words = query.toLowerCase().trim().split(/\s+/)
  const matches = tokens.filter(({ name, value }) => {
    const searchable = `${name} ${value.toLowerCase()}`
    return words.every((word) => searchable.includes(word))
  })
  return (
    <div ref={host} style={{ display: "grid", gap: "var(--lq-space-8)", minInlineSize: 0 }}>
      <TextField
        type="search"
        aria-label="Search tokens"
        placeholder="Search by token name or value"
        value={query}
        onChange={setQuery}
        clearable
        clearLabel="Clear search"
      />
      <Text role="status" variant="footnote">
        {matches.length ? `${matches.length} ${matches.length === 1 ? "token" : "tokens"}` : "No matching tokens"}
      </Text>
      {matches.length > 0 && (
        // biome-ignore lint/a11y/noRedundantRoles: Safari omits the list role when list-style is none.
        <ul role="list" aria-label="Matching tokens" data-token-results="">
          {matches.map(({ name, value }) => (
            <li
              key={name}
              style={{
                display: "grid",
                gridTemplateColumns: "minmax(0,1fr) minmax(0,1fr)",
                alignItems: "baseline",
                gap: "var(--lq-space-8)",
                padding: "var(--lq-space-4)",
                borderBottom: "1px solid var(--lq-color-separator)",
                overflowWrap: "anywhere",
              }}
            >
              <Text variant="footnote">{name}</Text>
              <span style={{ textAlign: "end" }}>
                <Text variant="footnote">{value}</Text>
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
