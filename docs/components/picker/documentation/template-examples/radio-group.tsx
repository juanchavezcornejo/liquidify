import { useId, useState } from "react"
import { Button } from "@liquidify/react/button"
import { LabeledContent } from "@liquidify/react/labeled-content"
import { Picker } from "@liquidify/react/picker"
import { Text } from "@liquidify/react/text"
import "@liquidify/react/styles.css"
import "./layout.css"

const channels = [
  { value: "inbox", label: "Inbox only" },
  { value: "sms", label: "Text (unavailable)", disabled: true },
  { value: "email", label: "Email and inbox" },
]
export default function DispatchUpdates() {
  const label = useId()
  const [channel, setChannel] = useState("sms")
  const [saved, setSaved] = useState("Text messages")
  const available = channels.some((item) => item.value === channel && !item.disabled)
  return (
    <form
      data-doc-example="picker"
      className="picker-demo"
      onSubmit={(event) => {
        event.preventDefault()
        const field = new FormData(event.currentTarget).get("dispatchChannel")
        const chosen = channels.find((item) => item.value === field && !item.disabled)
        if (chosen) setSaved(chosen.label)
      }}
    >
      <Text as="h3" variant="title2">
        Dispatch updates
      </Text>
      <Text as="p">Text delivery has ended. Choose where to receive future updates.</Text>
      <LabeledContent label={<Text id={label}>Delivery channel</Text>}>
        <Picker variant="radioGroup" aria-labelledby={label} items={channels} value={channel} onChange={setChannel} />
      </LabeledContent>
      <input type="hidden" name="dispatchChannel" value={channel} disabled={!available} />
      <div className="picker-actions">
        <Button aria-label="Save preference" type="submit" disabled={!available}>
          Save preference
        </Button>
      </div>
      <Text as="p">Saved preference · {saved}</Text>
    </form>
  )
}
