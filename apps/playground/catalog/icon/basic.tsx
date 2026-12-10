"use client"

import "@liquidify/react/styles.css"
import { Icon } from "@liquidify/react/icon"
import { Text } from "@liquidify/react/text"

export default function FavoriteArticle({ size = "regular" }: { size?: "regular" | "small" | "large" }) {
  return (
    <div style={{ display: "flex", alignItems: "center", flexWrap: "wrap", gap: "var(--lq-space-8)" }}>
      <Text>Night trains of Europe</Text>
      <Icon name="bookmark" aria-label="Favorite" size={size} />
    </div>
  )
}
