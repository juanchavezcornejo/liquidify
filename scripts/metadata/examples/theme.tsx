import { Theme } from "@liquidify/react"
import { Button } from "@liquidify/react/button"
import "@liquidify/react/styles.css"
export function ThemedAction() {
  return (
    <Theme type="dark">
      <Button variant="borderedProminent" tint="indigo">
        Save changes
      </Button>
    </Theme>
  )
}
