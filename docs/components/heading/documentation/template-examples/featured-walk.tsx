import { Heading, Link, Text } from "@liquidify/react";
import "@liquidify/react/styles.css";
import "./examples.css";

export default function App() {
  return (
    <article className="heading-example heading-outline" data-doc-example>
      <div className="heading-detail">
        <Heading as="h1" variant="title">Evening walks</Heading>
        <Text as="p" variant="body" color="inherit">
          This week’s route follows the marsh. <Link href="#what-to-bring" variant="inline" tint="indigo" aria-label="See what to bring">See what to bring</Link>.
        </Text>
      </div>
      <div className="heading-detail">
        <Heading as="h2" variant="display">After dusk</Heading>
        <Text as="p" variant="body" color="inherit">Walk with a naturalist as the night herons return.</Text>
      </div>
      <div className="heading-detail">
        <Heading as="h2" variant="section" id="what-to-bring">What to bring</Heading>
        <Text as="p" variant="body" color="inherit">Pack a warm layer and a red-light torch.</Text>
      </div>
    </article>
  );
}
