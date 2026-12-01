import { Heading, Text } from "@liquidify/react";
import "@liquidify/react/styles.css";
import "./examples.css";

export default function App() {
  return (
    <section className="heading-example heading-detail" data-doc-example aria-labelledby="meeting-point">
      <Heading as="h2" variant="section" id="meeting-point">Meeting point</Heading>
      <Text as="p" variant="body" color="inherit">Meet at the west gate at 8 a.m.</Text>
    </section>
  );
}
