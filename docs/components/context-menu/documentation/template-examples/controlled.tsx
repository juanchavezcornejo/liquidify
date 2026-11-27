import { useState } from "react"
import { ContextMenu } from "@liquidify/react/context-menu"
import "@liquidify/tokens/variables.css"
import "@liquidify/glass/glass.css"
import "@liquidify/react/styles.css"
import "./preview.css"
export default function Example(){
 const [open,setOpen]=useState(false)
 return <div className="context-example" data-doc-example data-preview="overlay">
  <ContextMenu open={open} onOpenChange={setOpen} aria-label="Document actions" items={[{id:"copy",label:"Copy document"},{id:"delete",label:"Delete document",role:"destructive"}]}><article className="context-card"><h3>Travel notes</h3><p>Changes remain in your application state.</p></article></ContextMenu>
  <button type="button" onClick={()=>setOpen(true)}>Show document actions</button>
  <p role="status">{open?"Actions open":"Actions closed"}</p>
 </div>
}
