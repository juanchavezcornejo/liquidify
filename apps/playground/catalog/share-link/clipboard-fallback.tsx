"use client"
import { Button, ShareLink, Text } from "@liquidify/react"
import { useState } from "react"
import "@liquidify/react/styles.css"

const directions = "Meet at the museum’s east entrance, beside the ticket desk."

export default function MeetingDirections() {
  const [showCopy, setShowCopy] = useState(false)
  const [notice, setNotice] = useState("")

  async function copyDirections() {
    try {
      await navigator.clipboard.writeText(directions)
      setNotice("Directions copied.")
    } catch {
      setNotice("Select the directions above and copy them manually.")
    }
  }

  return (
    <div style={{ display: "grid", gap: "var(--lq-space-12)", minWidth: 0 }}>
      <Text as="h2" variant="headline">
        Meeting directions
      </Text>
      <Text as="p">{directions}</Text>
      <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: "var(--lq-space-8)" }}>
        <ShareLink
          variant="plain"
          item={directions}
          subject="Meeting directions"
          message="Saturday’s visit"
          aria-label="Share meeting directions"
          onClick={(event) => {
            if (typeof navigator.share !== "function") {
              event.preventDefault()
              setShowCopy(true)
              setNotice("Sharing is unavailable here. You can copy the directions.")
            } else {
              setShowCopy(false)
              setNotice("")
            }
          }}
          onError={() => {
            setShowCopy(true)
            setNotice("Sharing failed. You can copy the directions.")
          }}
        >
          Share meeting directions
        </ShareLink>
        {showCopy && (
          <Button variant="plain" aria-label="Copy directions" onClick={copyDirections}>
            Copy directions
          </Button>
        )}
      </div>
      <Text as="p" role="status">
        {notice}
      </Text>
    </div>
  )
}
