import { Figure } from "@liquidify/react/figure";
import { Link } from "@liquidify/react/link";
import { Text } from "@liquidify/react/text";
import "@liquidify/tokens/variables.css";
import { LayoutDiagram } from "./layout-diagram";
import "./examples.css";

export default function Example() {
  return (
    <div data-doc-example className="figure-example">
      <Figure
        aria-label="Document layout"
        caption={
          <Text as="span" variant="footnote" color="primary" wrap="breakWord">
            <Text as="strong" variant="inherit" color="inherit" weight="bold">Document layout.</Text>{" "}
            <Link href="#figure-description" variant="inline" tint="indigo" aria-label="Read the layout description">
              Read the layout description
            </Link>
          </Text>
        }
      >
        <LayoutDiagram label="A narrow navigation column to the left of a wider document pane" />
      </Figure>
      <Text as="p" id="figure-description" tabIndex={-1} variant="body" color="primary" wrap="breakWord">
        The left column lists sections in reading order. Choosing one replaces the document on the right
        and keeps the list in view.
      </Text>
    </div>
  );
}
