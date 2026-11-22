import { TextField } from "@liquidify/react/text-field";
import "@liquidify/react/styles.css";
import "./styles.css";

export default function Example() {
  return (
    <div data-doc-example className="docs-text-field-example docs-text-field-example--grid">
      <div className="docs-text-field-group">
        <label htmlFor="editable-name">Editable</label>
        <TextField id="editable-name" defaultValue="Alex Morgan" clearable clearLabel="Clear text" />
      </div>
      <div className="docs-text-field-group">
        <label htmlFor="disabled-name">Disabled</label>
        <TextField id="disabled-name" defaultValue="Alex Morgan" disabled clearable clearLabel="Clear text" aria-describedby="disabled-name-help" />
        <p id="disabled-name-help" className="docs-text-field-help">Editing is unavailable while the profile loads.</p>
      </div>
      <div className="docs-text-field-group">
        <label htmlFor="readonly-name">Read-only</label>
        <TextField id="readonly-name" defaultValue="Alex Morgan" readOnly clearable clearLabel="Clear text" aria-describedby="readonly-name-help" />
        <p id="readonly-name-help" className="docs-text-field-help">You can select the name, but cannot change it here.</p>
      </div>
    </div>
  );
}
