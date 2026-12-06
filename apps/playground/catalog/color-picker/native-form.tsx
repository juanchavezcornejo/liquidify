"use client"
import { Button, ColorPicker, Text } from "@liquidify/react"
import { useState } from "react"
import "@liquidify/react/styles.css"

export default function LabelColor() {
  const [saved, setSaved] = useState("")
  return (
    <form
      style={{ display: "grid", gap: "var(--lq-space-12)", minWidth: 0 }}
      onSubmit={(event) => {
        event.preventDefault()
        const value = new FormData(event.currentTarget).get("folderColor")
        if (typeof value === "string") setSaved(value)
      }}
    >
      <ColorPicker label="Folder color" name="folderColor" defaultValue="#22668c" supportsOpacity={false} />
      <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: "var(--lq-space-8)" }}>
        <Button variant="plain" type="submit" aria-label="Save color">
          Save color
        </Button>
        <Button variant="plain" type="reset" aria-label="Reset field">
          Reset field
        </Button>
      </div>
      <Text as="p" role="status">
        {saved ? (
          <>
            Last saved color <bdi dir="ltr">{saved}</bdi>
          </>
        ) : (
          "No color saved yet."
        )}
      </Text>
    </form>
  )
}
