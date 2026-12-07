"use client";

import { Code } from "@liquidify/react/code";
import { List } from "@liquidify/react/list";
import { Text } from "@liquidify/react/text";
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
      <label htmlFor={field}><Text variant="inherit" color="inherit">Find a registered glyph</Text></label>
      <TextField id={field} value={query} onChange={setQuery} />
      <Text variant="inherit" color="inherit" role="status">
        {matches.length ? `Showing ${shown.length} of ${matches.length} matches` : "No matching glyphs"}
      </Text>
      {shown.length > 0 && (
        <List>
          <List.Section aria-label="Matching glyphs">
            {shown.map(name => (
              <List.Item key={name} label={<Code>{name}</Code>} leadingIcon={<Icon name={name} size="regular" />} />
            ))}
          </List.Section>
        </List>
      )}
    </div>
  );
}
