import { Icon, TextField } from "@liquidify/react"
import type { ComponentProps } from "react"

/** The same search composition as Controls/TextField, reusable in either bar slot. */
export function BarSearchField(props: Extract<ComponentProps<typeof TextField>, { multiline?: false }>) {
  return (
    <TextField
      variant="rounded"
      type="search"
      icon={<Icon name="search" />}
      clearable
      clearLabel="Clear search"
      placeholder="Search collection"
      {...props}
      aria-label="Search collection"
    />
  )
}
