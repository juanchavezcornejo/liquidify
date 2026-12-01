import { Heading, Text } from "@liquidify/react";
import "@liquidify/react/styles.css";
import "./examples.css";

export default function App() {
  return (
    <article className="heading-example heading-outline" data-doc-example>
      <Heading as="h1" variant="title">Field guide</Heading>
      <section className="heading-detail">
        <Heading as="h2" variant="section">Wetlands</Heading>
        <Text as="p" variant="body" color="inherit">Look for birds where fresh water meets dense cover.</Text>
        <section className="heading-detail">
          <Heading as="h3" variant="subsection">Reed beds</Heading>
          <Text as="p" variant="body" color="inherit">Listen for reed warblers in the early morning.</Text>
        </section>
      </section>
      <section className="heading-detail">
        <Heading as="h2" variant="section">Coast</Heading>
        <Text as="p" variant="body" color="inherit">Watch the tide pools as the water recedes.</Text>
      </section>
    </article>
  );
}
