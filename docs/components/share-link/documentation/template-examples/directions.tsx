import { useState } from "react"
import { Button, ShareLink, Text } from "@liquidify/react"
import "@liquidify/react/styles.css"
import "./layout.css"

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
    <div data-doc-example="meeting-directions" className="share-example">
      <Text as="h3" variant="headline">Meeting directions</Text>
      <Text as="p">{directions}</Text>
      <div className="share-actions">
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
        />
        {showCopy && (
          <Button variant="plain" aria-label="Copy directions" onClick={copyDirections}>
            Copy directions
          </Button>
        )}
      </div>
      <Text as="p" role="status">{notice}</Text>
    </div>
  )
}
