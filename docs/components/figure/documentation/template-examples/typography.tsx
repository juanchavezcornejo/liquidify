import { Figure } from "@liquidify/react/figure";
import "@liquidify/tokens/variables.css";
import { LayoutDiagram } from "./layout-diagram";
import "./examples.css";

export default function Example() {
  return (
    <div data-doc-example className="figure-example">
      <Figure
        caption="Choose a section in the left column to open its document."
        captionProps={{ variant: "body", weight: "semibold", color: "primary" }}
      >
        <LayoutDiagram label="A section list beside the open document" />
      </Figure>
    </div>
  );
}
