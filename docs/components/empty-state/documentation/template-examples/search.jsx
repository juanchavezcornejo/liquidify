import { useState } from "react";
import { EmptyState } from "@liquidify/react/empty-state";
import { Button } from "@liquidify/react/button";
import "@liquidify/tokens/variables.css";

const initialQuery = "https://example.com/" + "a".repeat(120);

export default function App() {
  const [query, setQuery] = useState(initialQuery);
  return (
    <main data-doc-example>
      <h2>Search bookmarks</h2>
      {query ? (
        <EmptyState
          title={`No results for “${query}”`}
          headingAs="h3"
          description={<span>Try fewer words, or clear the search to see every bookmark.</span>}
        >
          <Button aria-label="Clear search" variant="borderedProminent" onClick={() => setQuery("")}>
            Clear search
          </Button>
        </EmptyState>
      ) : (
        <section aria-label="All bookmarks">
          <p>All bookmarks are shown. This example changes local state without making a search request.</p>
          <Button aria-label="Reset search example" variant="plain" onClick={() => setQuery(initialQuery)}>
            Reset example
          </Button>
        </section>
      )}
    </main>
  );
}
