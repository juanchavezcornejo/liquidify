import { Icon } from "@liquidify/react/icon";
import { TextField } from "@liquidify/react/text-field";
import "@liquidify/react/styles.css";
import "./styles.css";

export default function Example() {
  return (
    <div data-doc-example className="docs-text-field-example docs-text-field-anatomy">
      <div className="docs-text-field-group">
        <p className="docs-text-field-stage">Before entry</p>
        <label htmlFor="anatomy-empty">Search notes</label>
        <TextField id="anatomy-empty" type="search" icon={<Icon name="search" />} placeholder="A title or keyword" clearable clearLabel="Clear empty search" aria-describedby="anatomy-empty-help" />
        <p id="anatomy-empty-help" className="docs-text-field-help">Search by a note’s title or content.</p>
      </div>
      <div className="docs-text-field-group">
        <p className="docs-text-field-stage">After entry</p>
        <label htmlFor="anatomy-filled">Search notes</label>
        <TextField id="anatomy-filled" type="search" icon={<Icon name="search" />} defaultValue="Meeting notes" placeholder="A title or keyword" clearable clearLabel="Clear entered search" aria-describedby="anatomy-filled-help" />
        <p id="anatomy-filled-help" className="docs-text-field-help">Search by a note’s title or content.</p>
      </div>
    </div>
  );
}
