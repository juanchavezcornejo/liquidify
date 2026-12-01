import { useState } from "react"
import { Button } from "@liquidify/react/button"
import { Popover } from "@liquidify/react/popover"
import { Text } from "@liquidify/react/text"
import "@liquidify/tokens/variables.css"
import "@liquidify/glass/glass.css"
import "@liquidify/react/styles.css"
import "./layout.css"

export default function Example() {
  const [rtl, setRtl] = useState(true)
  const nextLayout = rtl ? "Use left-to-right layout" : "Use right-to-left layout"
  return (
    <div className="popover-stage" data-doc-example="popover" data-preview="overlay">
      <Button aria-label={nextLayout} variant="bordered" onClick={() => setRtl(!rtl)}>{nextLayout}</Button>
      <div className="popover-direction" dir={rtl ? "rtl" : "ltr"}>
        <Popover
          aria-label="Recording credits"
          placement="end"
          align="start"
          trigger={<Button aria-label="Show credits" variant="bordered">Show credits</Button>}
        >
          <div className="popover-body">
            <Text as="p" variant="headline">Recording credits</Text>
            <Text as="p">Sound · Noor Haddad</Text>
            <Text as="p">Editing · Sam Rivera</Text>
          </div>
        </Popover>
      </div>
    </div>
  )
}
