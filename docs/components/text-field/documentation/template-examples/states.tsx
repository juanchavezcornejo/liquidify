import { Text } from "@liquidify/react/text";
import { TextField } from "@liquidify/react/text-field";
import "@liquidify/react/styles.css";
import "./styles.css";

export default function Example() {
  return (
    <div data-doc-example className="docs-text-field-example docs-text-field-example--grid">
      <div className="docs-text-field-group">
        <label htmlFor="editable-name"><Text variant="inherit" color="inherit">Editable</Text></label>
        <TextField id="editable-name" defaultValue="Alex Morgan" clearable clearLabel="Clear text" />
      </div>
      <div className="docs-text-field-group">
        <label htmlFor="disabled-name"><Text variant="inherit" color="inherit">Disabled</Text></label>
        <TextField id="disabled-name" defaultValue="Alex Morgan" disabled clearable clearLabel="Clear text" aria-describedby="disabled-name-help" />
        <Text as="p" id="disabled-name-help" color="secondary">Editing is unavailable while the profile loads.</Text>
      </div>
      <div className="docs-text-field-group">
        <label htmlFor="readonly-name"><Text variant="inherit" color="inherit">Read-only</Text></label>
        <TextField id="readonly-name" defaultValue="Alex Morgan" readOnly clearable clearLabel="Clear text" aria-describedby="readonly-name-help" />
        <Text as="p" id="readonly-name-help" color="secondary">You can select the name, but cannot change it here.</Text>
      </div>
    </div>
  );
}
