import { useState } from "react"
import { ContextMenu } from "@liquidify/react/context-menu"
import "@liquidify/tokens/variables.css"
import "@liquidify/glass/glass.css"
import "@liquidify/react/styles.css"
import "./preview.css"
export default function Example(){
 const [draft,setDraft]=useState("Travel notes"),[saved,setSaved]=useState("No draft saved yet.")
 return <div className="context-example" data-doc-example data-preview="overlay">
  <form onSubmit={event=>{event.preventDefault();setSaved(`Saved: ${draft}`)}}>
   <ContextMenu aria-label="Draft actions" items={[{id:"duplicate",label:"Duplicate draft",onClick:()=>setDraft(value=>`${value} (copy)`)}]}>
    <div className="context-card"><label>Draft title<input name="title" value={draft} onChange={event=>setDraft(event.target.value)}/></label><button type="submit">Save draft</button></div>
   </ContextMenu>
  </form>
  <p role="status">{saved}</p>
 </div>
}
