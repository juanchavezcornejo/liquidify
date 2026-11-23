import { useState } from "react";
import { Icon } from "@liquidify/react/icon";
import { TextField } from "@liquidify/react/text-field";
import "@liquidify/react/styles.css";
import "./styles.css";

export default function Example() {
  const [query, setQuery] = useState("Project notes");
  const [status, setStatus] = useState("Press Enter to search.");

  return (
    <div data-doc-example className="docs-text-field-example">
      <div className="docs-text-field-group">
        <label htmlFor="search-notes">Search notes</label>
        <TextField
          id="search-notes"
          type="search"
          icon={<Icon name="search" />}
          clearable
          clearLabel="Clear search"
          value={query}
          onChange={setQuery}
          onClear={() => setStatus("Search cleared.")}
          onSubmit={(value) => setStatus(value ? `Search requested: ${value}` : "Enter a search term.")}
          aria-describedby="search-notes-help"
        />
        <p id="search-notes-help" className="docs-text-field-help">
          Use the clear button or Escape to empty the field.
        </p>
      </div>
      <p role="status">{status}</p>
    </div>
  );
}
