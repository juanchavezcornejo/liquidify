import { useState } from "react"
import { ContextMenu } from "@liquidify/react/context-menu"
import "@liquidify/tokens/variables.css"
import "@liquidify/glass/glass.css"
import "@liquidify/react/styles.css"
import "./preview.css"
export default function Example(){
 const [direction,setDirection]=useState<"rtl"|"ltr">("rtl")
 return <div className="context-example" data-doc-example data-preview="overlay">
  <label>Text direction<select value={direction} onChange={event=>setDirection(event.target.value as "rtl"|"ltr")}><option value="rtl">Right to left</option><option value="ltr">Left to right</option></select></label>
  <div dir={direction}><ContextMenu aria-label="إجراءات المستند" placement="start" items={[{id:"copy",label:"نسخ المستند"},{id:"share",label:"مشاركة — Project 123"}]}><article className="context-card"><h3>ملاحظات السفر</h3><p>Project 123</p></article></ContextMenu></div>
 </div>
}
