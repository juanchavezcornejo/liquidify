"use client"

import { Sidebar, type SidebarProps, Text } from "@liquidify/react"
import { useState } from "react"
import "@liquidify/react/styles.css"

export default function LibrarySidebar({ tint = "blue" }: Pick<SidebarProps, "tint"> = {}) {
  const [shelf, setShelf] = useState<string | null>("all")
  return (
    <div style={{ display: "grid", gap: "var(--lq-space-16)", justifyItems: "start" }}>
      <Sidebar aria-label="Book library" tint={tint} value={shelf} onChange={setShelf}>
        <Sidebar.Item key="all" value="all" aria-label="All books">
          All books
        </Sidebar.Item>
        <Sidebar.Item key="favorites" value="favorites" aria-label="Favorites">
          Favorites
        </Sidebar.Item>
      </Sidebar>
      <Text as="p">{shelf === "favorites" ? "Favorites: Tide tables" : "All books: Tide tables, Birdsong atlas"}</Text>
    </div>
  )
}
