import { TextField } from "@liquidify/react/text-field";
import "@liquidify/react/styles.css";
import "./styles.css";

export default function Example() {
  return (
    <div data-doc-example className="docs-text-field-example">
      <div className="docs-text-field-group">
        <label htmlFor="project-description">Project description</label>
        <TextField
          id="project-description"
          name="description"
          multiline
          sizing="relative"
          minLines={2} maxLines={4}
          defaultValue="Describe the project and what success looks like."
          aria-describedby="project-description-help"
        />
        <p id="project-description-help" className="docs-text-field-help">
          Enter starts a new line. In browsers with automatic field sizing, the field grows to four lines before it scrolls.
        </p>
      </div>
    </div>
  );
}
