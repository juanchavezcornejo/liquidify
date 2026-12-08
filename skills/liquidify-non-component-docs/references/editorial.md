# Editorial choices

The [Apple HIG](https://developer.apple.com/design/human-interface-guidelines/) is a source of design reasoning. Use its task-oriented openings, specific recommendations and carefully chosen visual comparisons. Write original Liquidify prose and use Liquidify subjects and artwork. A topic can draw on more than one of the following page types.

| Starting point | Reader question | How to develop the article |
| --- | --- | --- |
| [Getting started](https://developer.apple.com/design/human-interface-guidelines/getting-started) · [Design principles](https://developer.apple.com/design/human-interface-guidelines/design-principles) | Where do I begin? | Introduce a reachable result. Offer a small number of next steps by task. For setup, show the prerequisite, command, first successful render, and how to recognize it. |
| [Foundations](https://developer.apple.com/design/human-interface-guidelines/foundations) · [Materials](https://developer.apple.com/design/human-interface-guidelines/materials) | Which treatment suits the content? | Describe the relationship the reader can see, give a default starting point, then vary one condition in a comparison. A scoped example can show how to apply the decision. |
| [Patterns](https://developer.apple.com/design/human-interface-guidelines/patterns) · [Feedback](https://developer.apple.com/design/human-interface-guidelines/feedback) | What should happen as someone completes a task? | Walk through the interaction in order. Show the point where the application needs to provide feedback or offer recovery. For a failed save, identify which inputs remain editable and what retry does. |
| [Inputs](https://developer.apple.com/design/human-interface-guidelines/inputs) · [Focus and selection](https://developer.apple.com/design/human-interface-guidelines/focus-and-selection) | How do I reach, operate, and leave this control? | Describe the starting state, gesture or key, visible feedback, and resulting value. Verify focus and activation in the running web example. |
| [Technologies](https://developer.apple.com/design/human-interface-guidelines/technologies) · [Generative AI](https://developer.apple.com/design/human-interface-guidelines/generative-ai) | What capability does this integration add, and when is it available? | Explain the job and boundary. Give prerequisites, the smallest verified integration, an observable success condition and a recovery path. Verify each Liquidify capability independently. |

## Write from the decision

“Glass keeps some of the content behind a toolbar visible. Start with regular glass. If fine details behind the toolbar compete with its labels, compare a frosted surface in the same position.” This gives a reason to try each treatment and tells the reader where to look. Put configuration details after the choice.

For a procedural article, lead with the expected result. For example, “Render a named Save button on your first screen. Use Tab to reach it and verify that its focus indicator is visible.” Give the actual imports, stylesheet and environment used. In troubleshooting, connect one observed symptom to a check that can distinguish plausible causes.

Use sentence-case headings that people can skim as questions or actions. Keep the reason next to the recommendation. Distinguish design advice, browser behavior and results measured on a particular stack. Carry forward limits on contrast, performance and availability with the conditions that make them meaningful.

## Choose what to show

Ask what the reader can decide after seeing an image. Omit an introductory figure when the opening already answers the question. For anatomy, geometry, relationships or sequences use `$liquidify-docs-image`, retain the editable scene, and render its paired SVG and PNG exports. For actual appearance, focus, or behavior, capture the running UI. In a comparison, hold text, camera, crop, size and backdrop constant, then vary the condition in the caption. Inspect the result in both appearances and at narrow width. Use a live example when trying the choice is more instructive than looking at it.

Alt text describes what is visible. The caption identifies the difference and why it matters. Keep prompts, measurements and capture provenance in the authoring evidence.
