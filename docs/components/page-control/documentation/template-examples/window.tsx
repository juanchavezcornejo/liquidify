import { useId, useState } from "react"
import { Button } from "@liquidify/react/button"
import { PageControl } from "@liquidify/react/page-control"
import { Text } from "@liquidify/react/text"
import "@liquidify/react/styles.css"
import "./layout.css"

const count = 24
const label = (index: number, total: number) => `Exposure ${index + 1} of ${total}`

export default function FilmRoll() {
  const [index, setIndex] = useState(11)
  const [narrow, setNarrow] = useState(false)
  const base = useId()
  return (
    <div data-doc-example="page-control" className="tour-example">
      <div role="tabpanel" aria-labelledby={`${base}-tab-${index}`} tabIndex={0} className="tour-panel">
        <Text as="p" variant="caption">
          Contact sheet
        </Text>
        <Text as="h3" variant="title2">
          {label(index, count)}
        </Text>
      </div>
      <div className={narrow ? "film-window film-window-narrow" : "film-window"}>
        <PageControl
          id={base}
          aria-label="Film roll"
          count={count}
          value={index}
          onChange={setIndex}
          getPageLabel={label}
          backgroundDisplay="always"
          size="large"
        />
      </div>
      <Button aria-label="Narrow the indicator row" aria-pressed={narrow} onClick={() => setNarrow(!narrow)}>
        <Text as="span" color="inherit" wrap="breakWord">Narrow the indicator row</Text>
      </Button>
    </div>
  )
}
