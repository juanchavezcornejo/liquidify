import { Figure } from "@liquidify/react/figure";
import "@liquidify/tokens/variables.css";
import { LayoutDiagram } from "./layout-diagram";
import "./examples.css";

export default function Example() {
  return (
    <div data-doc-example className="figure-example">
      <Figure caption="The section list stays in view while you read.">
        <LayoutDiagram label="A narrow navigation column to the left of a wider document pane" />
      </Figure>
    </div>
  );
}
