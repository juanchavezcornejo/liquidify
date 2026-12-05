import { useId, useState } from "react"
import { Slider, Text } from "@liquidify/react"
import "@liquidify/react/styles.css"
import "./layout.css"

export default function PreviewSize() {
  const labelId = useId()
  const [size, setSize] = useState(50)

  return (
    <div data-doc-example="preview-size" className="slider-example">
      <div className="slider-readout">
        <Text id={labelId} variant="headline">Preview size</Text>
        <Text>{size}%</Text>
      </div>
      <Slider
        aria-labelledby={labelId}
        aria-valuetext={`${size} percent`}
        variant="bounds"
        min={0}
        max={100}
        step={5}
        minLabel="Small"
        maxLabel="Large"
        labelProps={{ color: "primary" }}
        value={size}
        onChange={setSize}
      />
      <div className="stamp-preview" aria-hidden="true">
        <svg className="stamp-artwork" viewBox="0 0 160 80" width="160" height="80" fill="none">
          <g transform={`translate(80 40) scale(${size / 100})`}>
            <rect x="-68" y="-32" width="136" height="64" rx="3" stroke="currentColor" strokeWidth="3" />
            <circle cx="40" cy="-15" r="7" fill="currentColor" />
            <path d="M-65 22 -24 -18 2 8 20 -10 64 29H-65Z" fill="currentColor" />
          </g>
        </svg>
      </div>
    </div>
  )
}
