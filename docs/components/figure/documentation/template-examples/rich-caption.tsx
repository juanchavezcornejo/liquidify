import { Figure } from "@liquidify/react/figure"
import "@liquidify/react/styles.css"
import "./examples.css"
export default function Example() {
  return <div className="figure-example"><Figure aria-label="Document layout" caption={<><strong>Document layout.</strong> <a href="#figure-description">Read the description</a>.</>}><svg viewBox="0 0 240 100" role="img" aria-label="A narrow sidebar beside a larger content region"><rect x="4" y="4" width="52" height="92" rx="8" fill="currentColor" /><rect x="64" y="4" width="172" height="92" rx="8" fill="currentColor" /></svg></Figure><p id="figure-description">The smaller leading region contains navigation. The larger region holds the document.</p></div>
}
