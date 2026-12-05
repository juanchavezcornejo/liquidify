import { Text } from "@liquidify/react/text";
import { Icon } from "@liquidify/react/icon";
import { TextField } from "@liquidify/react/text-field";
import "@liquidify/react/styles.css";
import "./styles.css";

export default function Example() {
  return (
    <div data-doc-example className="docs-text-field-example docs-text-field-anatomy">
      <div className="docs-text-field-group">
        <Text as="p" variant="footnote" color="secondary">Before entry</Text>
        <label htmlFor="anatomy-empty"><Text variant="inherit" color="inherit">Search notes</Text></label>
        <TextField id="anatomy-empty" type="search" icon={<Icon name="search" />} placeholder="A title or keyword" clearable clearLabel="Clear empty search" aria-describedby="anatomy-empty-help" />
        <Text as="p" id="anatomy-empty-help" color="secondary">Search by a note’s title or content.</Text>
      </div>
      <div className="docs-text-field-group">
        <Text as="p" variant="footnote" color="secondary">After entry</Text>
        <label htmlFor="anatomy-filled"><Text variant="inherit" color="inherit">Search notes</Text></label>
        <TextField id="anatomy-filled" type="search" icon={<Icon name="search" />} defaultValue="Meeting notes" placeholder="A title or keyword" clearable clearLabel="Clear entered search" aria-describedby="anatomy-filled-help" />
        <Text as="p" id="anatomy-filled-help" color="secondary">Search by a note’s title or content.</Text>
      </div>
    </div>
  );
}
