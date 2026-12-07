import { Heading } from "@liquidify/react/heading"
import { Text } from "@liquidify/react/text"
import { useEffect, useRef, useState } from "react"
import { Divider } from "@liquidify/react/divider"
import "@liquidify/tokens/variables.css"
import "@liquidify/glass/glass.css"
import "@liquidify/react/styles.css"
import "./preview.css"

export default function Crossing() {
  const container = useRef<HTMLDivElement>(null)
  const [sideBySide, setSideBySide] = useState(false)

  useEffect(() => {
    const element = container.current
    if (!element) return
    const observer = new ResizeObserver(([entry]) => {
      if (!entry) return
      setSideBySide(entry.contentRect.width >= 384)
    })
    observer.observe(element)
    return () => observer.disconnect()
  }, [])

  return (
    <div ref={container} className="divider-example" data-doc-example>
      <div className={sideBySide ? "divider-crossing divider-row" : "divider-crossing"}>
        <div className="divider-stop">
          <Heading as="h2" variant="subsection">Departure</Heading>
          <Text as="p" variant="title3" weight="semibold">North Pier</Text>
          <time dateTime="09:40"><Text variant="inherit" color="inherit">09:40</Text></time>
        </div>
        <Divider orientation={sideBySide ? "vertical" : "horizontal"} />
        <div className="divider-stop">
          <Heading as="h2" variant="subsection">Arrival</Heading>
          <Text as="p" variant="title3" weight="semibold">Harbor Gate</Text>
          <time dateTime="10:15"><Text variant="inherit" color="inherit">10:15</Text></time>
        </div>
      </div>
    </div>
  )
}
