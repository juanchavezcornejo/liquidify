import { TextField } from "@liquidify/react/text-field";
import "@liquidify/react/styles.css";
import "./styles.css";

export default function Example() {
  return (
    <div data-doc-example className="docs-text-field-example">
      <div className="docs-text-field-group">
        <label htmlFor="account-password">Password</label>
        <TextField
          id="account-password"
          name="password"
          secure
          autoComplete="current-password"
          placeholder="Enter your password"
          aria-describedby="account-password-help"
        />
        <p id="account-password-help" className="docs-text-field-help">
          Masking hides the entered characters on screen.
        </p>
      </div>
    </div>
  );
}
