"use client"

import { Sidebar, Toggle } from "@liquidify/react"
import { useState } from "react"
import "@liquidify/react/styles.css"

export default function ReadingList() {
  const [offlineOnly, setOfflineOnly] = useState(false)
  return (
    <Sidebar aria-label="Reading list" defaultValue="atlas">
      <Sidebar.Section key="books" label="Books">
        <Sidebar.Item key="atlas" value="atlas" aria-label="Local atlas">
          Local atlas
        </Sidebar.Item>
        {!offlineOnly && (
          <Sidebar.Item key="catalog" value="catalog" aria-label="Online catalog">
            Online catalog
          </Sidebar.Item>
        )}
      </Sidebar.Section>
      <Sidebar.Footer key="footer">
        <Toggle aria-label="Offline only" variant="button" checked={offlineOnly} onChange={setOfflineOnly}>
          Offline only
        </Toggle>
      </Sidebar.Footer>
    </Sidebar>
  )
}
