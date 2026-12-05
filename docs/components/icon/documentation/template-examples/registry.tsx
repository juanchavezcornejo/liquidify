"use client";

import { useId, useState } from "react";
import { ICON_CANONICAL_NAMES, Icon } from "@liquidify/react/icon";
import { TextField } from "@liquidify/react/text-field";
import "@liquidify/react/styles.css";
import "./examples.css";

export default function BrowseGlyphs() {
  const field = useId();
  const [query, setQuery] = useState("chevron");
  const matches = ICON_CANONICAL_NAMES.filter((name) => name.includes(query.trim().toLowerCase()));
  const shown = matches.slice(0, 8);

  return (
    <div data-doc-example className="icon-example icon-stack">
      <label htmlFor={field}>Find a registered glyph</label>
      <TextField id={field} value={query} onChange={setQuery} />
      <span role="status">
        {matches.length ? `Showing ${shown.length} of ${matches.length} matches` : "No matching glyphs"}
      </span>
      {shown.length > 0 && (
        <ul className="icon-matches" aria-label="Matching glyphs">
          {shown.map((name) => (
            <li className="icon-row" key={name}>
              <Icon name={name} size="regular" />
              <code>{name}</code>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
