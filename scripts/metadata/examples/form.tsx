import { Form, Section } from "@liquidify/react/form"
import { TextField } from "@liquidify/react/text-field"
import { Button } from "@liquidify/react/button"
import "@liquidify/react/styles.css"
export function ProfileForm() {
  return (
    <form onSubmit={(event) => event.preventDefault()}>
      <Form>
        <Section header={<h2>Profile</h2>}>
          <TextField aria-label="Name" defaultValue="" />
        </Section>
        <Form.Footer>
          <Button aria-label="Save profile" variant="borderedProminent" tint="indigo" type="submit">
            Save profile
          </Button>
        </Form.Footer>
      </Form>
    </form>
  )
}
