import { useState } from "react"
import { ContextMenu } from "@liquidify/react/context-menu"
import "@liquidify/tokens/variables.css"
import "@liquidify/glass/glass.css"
import "@liquidify/react/styles.css"
import "./preview.css"
export default function Example(){
 const [message,setMessage]=useState("No action selected.")
 const copy=()=>setMessage("Itinerary copied.")
 const share=()=>setMessage("Sharing options opened.")
 return <div className="context-example" data-doc-example data-preview="overlay">
  <ContextMenu aria-label="Itinerary actions" items={[{id:"copy",label:"Copy itinerary",onClick:copy},{id:"share",label:"Share itinerary",onClick:share}]}>
   <article className="context-card"><h3>Weekend itinerary</h3><p>Coastal walk · Saturday morning</p></article>
  </ContextMenu>
  <div className="context-actions"><button type="button" onClick={copy}>Copy itinerary</button><button type="button" onClick={share}>Share itinerary</button></div>
  <p role="status">{message}</p>
 </div>
}
