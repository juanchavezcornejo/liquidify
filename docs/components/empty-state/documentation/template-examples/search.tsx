import { useRef, useState } from "react";
import { Button } from "@liquidify/react/button";
import { EmptyState } from "@liquidify/react/empty-state";
import { TextField } from "@liquidify/react/text-field";
import "@liquidify/tokens/variables.css";
import "./preview.css";

const bookmarks = ["A guide to accessible interfaces", "Reading with a screen reader"];
const initialQuery = "https://example.com/library/accessible-navigation-patterns-for-reading-lists";

export default function App() {
  const [query, setQuery] = useState(initialQuery);
  const field = useRef<HTMLInputElement>(null);
  const term = query.trim().toLowerCase();
  const matches = bookmarks.filter((title) => title.toLowerCase().includes(term));

  function changeSearch(nextQuery: string) {
    setQuery(nextQuery);
    field.current?.focus();
  }

  return (
    <main data-doc-example className="bookmark-example">
      <h2 className="bookmark-heading">Search bookmarks</h2>
      <label htmlFor="bookmark-query">Search by title</label>
      <TextField id="bookmark-query" type="search" ref={field} value={query} onChange={setQuery} />
      {matches.length === 0 ? (
        <EmptyState
          title={`No results for “${query}”`}
          headingAs="h3"
          description="Try a shorter title, or clear the search to see both bookmarks."
        >
          <Button aria-label="Clear search" variant="borderedProminent" onClick={() => changeSearch("")}>
            Clear search
          </Button>
        </EmptyState>
      ) : (
        <section aria-label={term ? "Matching bookmarks" : "All bookmarks"}>
          <ul>{matches.map((title) => <li key={title}>{title}</li>)}</ul>
          <Button aria-label="Reset search example" variant="plain" onClick={() => changeSearch(initialQuery)}>
            Reset search example
          </Button>
        </section>
      )}
    </main>
  );
}
