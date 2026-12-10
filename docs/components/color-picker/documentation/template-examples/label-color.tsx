import { Text } from "@liquidify/react/text"
import { useState } from "react"
import { Button } from "@liquidify/react/button"
import { ColorPicker } from "@liquidify/react/color-picker"
import "@liquidify/react/styles.css"
import "./example.css"

export default function LabelColor() {
  const [saved, setSaved] = useState("")
  return (
    <form
      data-doc-example
      data-preview="overlay"
      className="color-picker-example"
      onSubmit={(event) => {
        event.preventDefault()
        const value = new FormData(event.currentTarget).get("folderColor")
        if (typeof value === "string") setSaved(value)
      }}
    >
      <ColorPicker label="Folder color" name="folderColor" defaultValue="#22668c" supportsOpacity={false} />
      <div className="color-picker-actions">
        <Button variant="plain" type="submit" aria-label="Save color">Save color</Button>
        <Button variant="plain" type="reset" aria-label="Reset field">Reset field</Button>
      </div>
      <output><Text variant="inherit" color="inherit">{saved ? <>Last saved color <bdi dir="ltr">{saved}</bdi></> : "No color saved yet."}</Text></output>
    </form>
  )
}
