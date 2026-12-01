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
          <h2 className="divider-label">Departure</h2>
          <p className="divider-place">North Pier</p>
          <time dateTime="09:40">09:40</time>
        </div>
        <Divider orientation={sideBySide ? "vertical" : "horizontal"} />
        <div className="divider-stop">
          <h2 className="divider-label">Arrival</h2>
          <p className="divider-place">Harbor Gate</p>
          <time dateTime="10:15">10:15</time>
        </div>
      </div>
    </div>
  )
}
