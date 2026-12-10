import { useId, useState } from "react"
import { Button, Sheet, Text } from "@liquidify/react"
import "@liquidify/react/styles.css"
import "./layout.css"

const stops = [
  { time: "10:00", place: "North entrance", detail: "Collect your museum pass at the ticket desk and pick up a gallery map." },
  { time: "10:15", place: "Print room", detail: "Meet the guide beside the display of woodblocks. Keep your pass for the workshop." },
  { time: "11:00", place: "Paper studio", detail: "Take the east stairs or the lift to the first floor for the paper-making workshop." },
  { time: "12:00", place: "Courtyard", detail: "Bring your lunch to the covered tables beside the garden." },
  { time: "13:00", place: "Map gallery", detail: "Follow the blue route to the relief map. Audio guides are available at the door." },
  { time: "14:00", place: "South exit", detail: "Return your audio guide to the desk next to the cloakroom before leaving." },
]

export default function VisitItinerary() {
  const titleId = useId()
  const [open, setOpen] = useState(false)

  return (
    <div className="sheet-example" data-doc-example="sheet" data-preview="overlay">
      <Button aria-label="View visit itinerary" variant="plain" onClick={() => setOpen(true)}>
        View visit itinerary
      </Button>
      <Sheet
        open={open}
        onOpenChange={setOpen}
        aria-labelledby={titleId}
        detents={[{ fraction: 0.25 }, "large"]}
        resizeLabel="Resize itinerary"
        getResizeValueText={height => height === 100 ? "Full height" : "Quarter height"}
      >
        <div className="sheet-detail">
          <Text as="h2" id={titleId} variant="title3">Visit itinerary</Text>
          <ol className="sheet-itinerary">
            {stops.map(stop => (
              <li key={stop.time}>
                <Text as="strong" variant="inherit" color="inherit" weight="bold"><time><Text variant="inherit" color="inherit">{stop.time}</Text></time> · {stop.place}</Text>
                <Text as="p">{stop.detail}</Text>
              </li>
            ))}
          </ol>
          <Button aria-label="Close itinerary" variant="plain" onClick={() => setOpen(false)}>
            Close itinerary
          </Button>
        </div>
      </Sheet>
    </div>
  )
}
