import { Text } from "@liquidify/react/text"
import { Button } from "@liquidify/react/button"
import { ControlGroup } from "@liquidify/react/control-group"
import { useState } from "react"
import "@liquidify/tokens/variables.css"
import "@liquidify/glass/glass.css"
import "@liquidify/react/styles.css"
import "./preview.css"

export default function ImageControls() {
  const [zoom, setZoom] = useState(100)
  const [angle, setAngle] = useState(0)
  return (
    <div className="control-example" data-doc-example>
      <div className="image-actions">
        <ControlGroup label="Magnification">
          <Button
            type="button"
            aria-label="Zoom out"
            disabled={zoom === 50}
            onClick={() => setZoom((current) => Math.max(50, current - 25))}
          >
            Zoom out
          </Button>
          <Button
            type="button"
            aria-label="Zoom in"
            disabled={zoom === 200}
            onClick={() => setZoom((current) => Math.min(200, current + 25))}
          >
            Zoom in
          </Button>
        </ControlGroup>
        <ControlGroup label="Rotation">
          <Button type="button" aria-label="Turn left" onClick={() => setAngle((current) => (current + 270) % 360)}>
            Turn left
          </Button>
          <Button type="button" aria-label="Turn right" onClick={() => setAngle((current) => (current + 90) % 360)}>
            Turn right
          </Button>
        </ControlGroup>
      </div>
      <Text as="p" role="status">Zoom {zoom}% · Rotation {angle}°</Text>
    </div>
  )
}
