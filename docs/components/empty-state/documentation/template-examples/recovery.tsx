import { Heading } from "@liquidify/react/heading";
import { List } from "@liquidify/react/list";
import { useRef, useState } from "react";
import { EmptyState } from "@liquidify/react/empty-state";
import { Button } from "@liquidify/react/button";
import "@liquidify/tokens/variables.css";
import "./preview.css";

export default function App() {
  const [bookmarks, setBookmarks] = useState<string[]>([]);
  const heading = useRef<HTMLHeadingElement>(null);

  function updateBookmarks(next: string[]) {
    setBookmarks(next);
    heading.current?.focus();
  }

  return (
    <main data-doc-example className="bookmark-example">
      <Heading as="h2" ref={heading} tabIndex={-1}>Reading list</Heading>
      {bookmarks.length === 0 ? (
        <EmptyState
          title="Build a reading list"
          headingAs="h3"
          description="Save “A guide to accessible interfaces” as your first bookmark."
        >
          <Button
            aria-label="Add bookmark"
            variant="borderedProminent"
            onClick={() => updateBookmarks(["A guide to accessible interfaces"])}
          >
            Add bookmark
          </Button>
        </EmptyState>
      ) : (
        <section aria-label="Saved bookmarks">
          <List>
            <List.Section>
              {bookmarks.map((title) => <List.Item key={title} label={title} />)}
            </List.Section>
          </List>
          <Button aria-label="Reset bookmarks example" variant="plain" onClick={() => updateBookmarks([])}>
            Reset bookmarks example
          </Button>
        </section>
      )}
    </main>
  );
}
