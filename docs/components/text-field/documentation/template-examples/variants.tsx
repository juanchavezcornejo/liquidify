import { Text } from "@liquidify/react/text";
import { TextField } from "@liquidify/react/text-field";
import "@liquidify/react/styles.css";
import "./styles.css";

export default function Example() {
  return (
    <div data-doc-example className="docs-text-field-example docs-text-field-example--grid">
      {(["automatic", "plain", "rounded", "prominent"] as const).map((variant) => (
        <div className="docs-text-field-group" key={variant}>
          <label htmlFor={`appearance-${variant}`}><Text variant="inherit" color="inherit">{variant}</Text></label>
          <TextField id={`appearance-${variant}`} variant={variant} defaultValue="Alex Morgan" />
        </div>
      ))}
    </div>
  );
}
