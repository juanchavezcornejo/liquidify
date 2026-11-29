import { TextField } from "@liquidify/react/text-field";
import "@liquidify/react/text-field/styles.css";
import "./styles.css";

export default function Example() {
  return (
    <div data-doc-example className="docs-text-field-example">
      <div className="docs-text-field-group">
        <label htmlFor="profile-name">Display name</label>
        <TextField
          id="profile-name"
          name="displayName"
          defaultValue="Alex Morgan"
          aria-describedby="profile-name-help"
        />
        <p id="profile-name-help" className="docs-text-field-help">
          This name appears on your profile.
        </p>
      </div>
    </div>
  );
}
