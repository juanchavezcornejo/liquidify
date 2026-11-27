import { useState } from "react";
import { EmptyState } from "@liquidify/react/empty-state";
import { Button } from "@liquidify/react/button";
import "@liquidify/tokens/variables.css";

export default function App() {
  const [bookmarks, setBookmarks] = useState<string[]>([]);
  return (
    <main data-doc-example>
      {bookmarks.length === 0 ? (
        <EmptyState title="Build a reading list" description="Add a bookmark to keep a useful page close by.">
          <Button aria-label="Add bookmark" variant="borderedProminent"
            onClick={() => setBookmarks(["A guide to accessible interfaces"])}>
            Add bookmark
          </Button>
        </EmptyState>
      ) : (
        <section aria-label="Saved bookmarks">
          <ul>{bookmarks.map((title) => <li key={title}>{title}</li>)}</ul>
          <Button aria-label="Reset bookmarks example" variant="plain" onClick={() => setBookmarks([])}>
            Reset example
          </Button>
        </section>
      )}
    </main>
  );
}
