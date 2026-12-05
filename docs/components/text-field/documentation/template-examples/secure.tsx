import { Text } from "@liquidify/react/text";
import { TextField } from "@liquidify/react/text-field";
import "@liquidify/react/styles.css";
import "./styles.css";

export default function Example() {
  return (
    <div data-doc-example className="docs-text-field-example">
      <div className="docs-text-field-group">
        <label htmlFor="account-password"><Text variant="inherit" color="inherit">Password</Text></label>
        <TextField
          id="account-password"
          name="password"
          secure
          autoComplete="current-password"
          placeholder="Enter your password"
          aria-describedby="account-password-help"
        />
        <Text as="p" id="account-password-help" color="secondary">
          Masking hides the entered characters on screen.
        </Text>
      </div>
    </div>
  );
}
