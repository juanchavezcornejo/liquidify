"use client"

import "@liquidify/react/styles.css"
import { Button } from "@liquidify/react/button"
import { Icon } from "@liquidify/react/icon"
import { Text } from "@liquidify/react/text"
import { useState } from "react"

export default function FavoriteControl() {
  const [favorite, setFavorite] = useState(false)

  return (
    <div style={{ display: "grid", gap: "var(--lq-space-12)", minInlineSize: 0 }}>
      <Text>Night trains of Europe</Text>
      <div style={{ display: "flex", alignItems: "center", flexWrap: "wrap", gap: "var(--lq-space-8)" }}>
        <Button
          type="button"
          variant="bordered"
          aria-label="Favorite Night trains of Europe"
          aria-pressed={favorite}
          onClick={() => setFavorite((previous) => !previous)}
          leadingIcon={<Icon name="bookmark" />}
        />
        <Text>{favorite ? "In favorites" : "Outside favorites"}</Text>
      </div>
    </div>
  )
}
