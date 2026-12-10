import { Text } from "@liquidify/react/text";
import { TextField } from "@liquidify/react/text-field";
import "@liquidify/react/text-field/styles.css";
import "./styles.css";

export default function Example() {
  return (
    <div data-doc-example className="docs-text-field-example">
      <div className="docs-text-field-group">
        <label htmlFor="profile-name"><Text variant="inherit" color="inherit">Display name</Text></label>
        <TextField
          id="profile-name"
          name="displayName"
          defaultValue="Alex Morgan"
          aria-describedby="profile-name-help"
        />
        <Text as="p" id="profile-name-help" color="secondary">
          This name appears on your profile.
        </Text>
      </div>
    </div>
  );
}
